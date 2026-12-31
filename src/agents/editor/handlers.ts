import { EXTENSIONS, FILES, FOLDERS } from '../../shared/constants/paths.ts'
import { MEDIA_TYPES } from '../../shared/constants/media.ts'
import { type ChangeSet, ChangeSetSchema } from '../../shared/contracts/change.ts'
import type { Form, Graph, Workspace } from '../../shared/contracts/document.ts'
import type { PrivacyReport } from '../../shared/contracts/share.ts'
import { applyChanges, invert, valueOf } from '../../shared/graph/changes.ts'
import { fillPdf } from '../../platform/pdf/write.ts'
import { inspectRedaction, redactPdf } from '../../platform/pdf/redact.ts'
import { readJson, writeJson } from '../../platform/store/json.ts'
import { loadGraph, loadWorkspace } from '../../platform/store/state.ts'
import type { FileStore } from '../../platform/store/types.ts'
import { createId } from '../../platform/tasks/names.ts'
import type { Handlers, Report } from '../../platform/tasks/worker.ts'

const historyPath = (id: string): string => `${FOLDERS.history}/${id}${EXTENSIONS.json}`
const completedPath = (form: Form): string => `${FOLDERS.completed}/${form.id}${EXTENSIONS.pdf}`

const slug = (text: string): string => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')

/** Knows nothing about language. It does exactly what an approved change set says, and nothing else. */
export const createEditor = (store: FileStore): Handlers<'editor'> => {
  const fill = async (form: Form, graph: Graph, workspace: Workspace): Promise<Uint8Array> => {
    const blank = await store.read(form.path)
    if (!blank) throw new Error(`${form.path} is missing.`)
    const fields = graph.fields.filter((field) => field.formId === form.id)
    return fillPdf(blank, new Map(fields.map((field) => [field.pdfName, valueOf(workspace, field.id).value])))
  }

  const writeForms = async (changeSet: ChangeSet, graph: Graph, workspace: Workspace, report: Report): Promise<void> => {
    const touched = new Set(changeSet.changes.map(({ fieldId }) => graph.fields.find((field) => field.id === fieldId)?.formId))
    await Promise.all(graph.forms.filter((form) => touched.has(form.id)).map(async (form) => {
      await store.write(completedPath(form), await fill(form, graph, workspace), MEDIA_TYPES.pdf)
      report({ kind: 'formWritten', id: form.id })
    }))
  }

  const commit = async (changeSet: ChangeSet, graph: Graph, next: Workspace, report: Report) => {
    await writeForms(changeSet, graph, next, report)
    await writeJson(store, FILES.workspace, next)
    return { workspace: next, changeSet }
  }

  const loadBoth = () => Promise.all([loadGraph(store), loadWorkspace(store)])

  const loadHistory = async (id: string): Promise<ChangeSet> => {
    const changeSet = await readJson(store, historyPath(id), ChangeSetSchema)
    if (!changeSet) throw new Error(`Change ${id} is missing from the history.`)
    return changeSet
  }

  return {
    apply: async (changeSet, report) => {
      const [graph, workspace] = await loadBoth()
      if (workspace.undo.includes(changeSet.id)) return { workspace, changeSet }
      await writeJson(store, historyPath(changeSet.id), changeSet)
      const applied = applyChanges(workspace, changeSet)
      const drafts = Object.fromEntries(graph.forms.map((form) => [form.id, workspace.status[form.id] === 'final' ? 'final' as const : 'draft' as const]))
      return commit(changeSet, graph, { ...applied, status: drafts, undo: [...workspace.undo, changeSet.id], redo: [] }, report)
    },
    undo: async (_input, report) => {
      const [graph, workspace] = await loadBoth()
      const id = workspace.undo.at(-1)
      if (!id) return { workspace, changeSet: null }
      const reverse = invert(await loadHistory(id))
      const next = { ...applyChanges(workspace, reverse), undo: workspace.undo.slice(0, -1), redo: [...workspace.redo, id] }
      return commit(reverse, graph, next, report)
    },
    redo: async (_input, report) => {
      const [graph, workspace] = await loadBoth()
      const id = workspace.redo.at(-1)
      if (!id) return { workspace, changeSet: null }
      const again: ChangeSet = { ...(await loadHistory(id)), reason: 'redo' }
      const next = { ...applyChanges(workspace, again), undo: [...workspace.undo, id], redo: workspace.redo.slice(0, -1) }
      return commit(again, graph, next, report)
    },
    finalise: async ({ formId, final }) => {
      const workspace = await loadWorkspace(store)
      const next: Workspace = {
        ...workspace, revision: workspace.revision + 1, status: { ...workspace.status, [formId]: final ? 'final' : 'draft' },
      }
      await writeJson(store, FILES.workspace, next)
      return { workspace: next, changeSet: null }
    },
    share: async ({ recipient, formIds, hiddenFieldIds }) => {
      const [graph, workspace] = await loadBoth()
      const forms = graph.forms.filter((form) => formIds.includes(form.id))
      const copies = await Promise.all(forms.map(async (form) => {
        const fields = graph.fields.filter((field) => field.formId === form.id)
        const hidden = fields.filter((field) => hiddenFieldIds.includes(field.id))
        const shown = new Set(fields.filter((field) => !hiddenFieldIds.includes(field.id)).map((field) => valueOf(workspace, field.id).value))
        // The same value may be allowed elsewhere on the page; there, only its hidden box must be empty.
        const secrets = hidden.map((field) => valueOf(workspace, field.id).value)
          .filter((value) => value !== '' && ![...shown].some((visible) => visible.includes(value)))
        const before = await store.read(completedPath(form))
        const bytes = redactPdf(await fill(form, graph, workspace), hidden)
        const after = await store.read(completedPath(form))
        const originalKept = before !== null && after !== null && Buffer.from(before).equals(after)
        return { form, bytes, check: inspectRedaction(bytes, hidden, secrets), originalKept }
      }))
      const every = (test: (copy: (typeof copies)[number]) => boolean): boolean => copies.length > 0 && copies.every(test)
      const checks: PrivacyReport['checks'] = {
        textRemoved: every(({ check }) => check.textRemoved),
        fieldsRemoved: every(({ check }) => check.fieldsRemoved),
        metadataRemoved: every(({ check }) => check.metadataRemoved),
        originalKept: every(({ originalKept }) => originalKept),
      }
      const passed = Object.values(checks).every(Boolean)
      const id = createId()
      const folder = `${FOLDERS.shared}/${slug(recipient)}-${id}`
      // Nothing leaves this Sprite unless every check passed.
      const saved = passed
        ? await Promise.all(copies.map(({ form, bytes }) => store.write(`${folder}/${form.id}${EXTENSIONS.pdf}`, bytes, MEDIA_TYPES.pdf)))
        : []
      const report: PrivacyReport = { recipient, passed, hidden: hiddenFieldIds.length, checks, paths: saved.map((file) => file.path) }
      await writeJson(store, `${FOLDERS.verification}/${id}${EXTENSIONS.json}`, report)
      return report
    },
  }
}
