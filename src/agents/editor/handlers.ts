import { EXTENSIONS, FILES, FOLDERS } from '../../shared/constants/paths.ts'
import { MEDIA_TYPES } from '../../shared/constants/media.ts'
import { type ChangeSet, ChangeSetSchema } from '../../shared/contracts/change.ts'
import type { Form, Graph, Workspace } from '../../shared/contracts/document.ts'
import type { PrivacyReport } from '../../shared/contracts/share.ts'
import { invert, MOVES, valueOf } from '../../shared/graph/changes.ts'
import { historyPath } from '../../shared/utils/files.ts'
import { fillPdf } from '../../platform/pdf/write.ts'
import { inspectRedaction, redactPdf } from '../../platform/pdf/redact.ts'
import { readJson, writeJson } from '../../platform/store/json.ts'
import { loadGraph, loadWorkspace } from '../../platform/store/state.ts'
import type { FileStore } from '../../platform/store/types.ts'
import { createId } from '../../platform/tasks/names.ts'
import type { Handlers, Report } from '../../platform/tasks/worker.ts'

const completedPath = (form: Form): string => `${FOLDERS.completed}/${form.id}${EXTENSIONS.pdf}`

const slug = (text: string): string => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')

/** Knows nothing about language. It does exactly what an approved change set says, and nothing else. */
export const createEditor = (store: FileStore): Handlers<'editor'> => {
  /** A form that was taken away meanwhile needs no writing. */
  const fill = async (form: Form, graph: Graph, workspace: Workspace): Promise<Uint8Array | null> => {
    const blank = await store.read(form.path)
    if (!blank) return null
    const fields = graph.fields.filter((field) => field.formId === form.id)
    return fillPdf(blank, new Map(fields.map((field) => [field.pdfName, valueOf(workspace, field.id).value])))
  }

  const writeForms = async (changeSet: ChangeSet, graph: Graph, workspace: Workspace, report: Report): Promise<void> => {
    const touched = new Set(changeSet.changes.map(({ fieldId }) => graph.fields.find((field) => field.id === fieldId)?.formId))
    await Promise.all(graph.forms.filter((form) => touched.has(form.id)).map(async (form) => {
      const bytes = await fill(form, graph, workspace)
      if (!bytes) return
      await store.write(completedPath(form), bytes, MEDIA_TYPES.pdf)
      report({ kind: 'formWritten', id: form.id })
    }))
  }

  /** The workspace is written last. Until then a repeated task simply does the same work again. */
  const commit = async (changeSet: ChangeSet, graph: Graph, next: Workspace, report: Report, first: Promise<void> = Promise.resolve()) => {
    await Promise.all([first, writeForms(changeSet, graph, next, report)])
    await writeJson(store, FILES.workspace, next)
    return { workspace: next, changeSet }
  }

  const loadBoth = () => Promise.all([loadGraph(store), loadWorkspace(store)])

  const loadHistory = async (id: string): Promise<ChangeSet> => {
    const changeSet = await readJson(store, historyPath(id), ChangeSetSchema)
    if (!changeSet) throw new Error(`Change ${id} is missing from the history.`)
    return changeSet
  }

  /** Several steps are written once, at the end. */
  const step = async (move: 'undo' | 'redo', steps: number, report: Report) => {
    const [graph, workspace] = await loadBoth()
    const known = await Promise.all(workspace[move].slice(-steps).reverse().map(loadHistory))
    const [latest] = known
    if (!latest) return { workspace, changeSet: null }
    const changes = known.flatMap((changeSet) => (move === 'undo' ? invert(changeSet) : changeSet).changes)
    return commit({ ...latest, reason: move, changes }, graph, known.reduce(MOVES[move], workspace), report)
  }

  return {
    apply: async (changeSet, report) => {
      const [graph, workspace] = await loadBoth()
      if (workspace.undo.includes(changeSet.id)) return { workspace, changeSet }
      return commit(changeSet, graph, MOVES.apply(workspace, changeSet), report, writeJson(store, historyPath(changeSet.id), changeSet))
    },
    undo: ({ steps }, report) => step('undo', steps, report),
    redo: ({ steps }, report) => step('redo', steps, report),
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
        const filled = await fill(form, graph, workspace)
        if (!filled) throw new Error(`${form.path} is missing.`)
        const bytes = redactPdf(filled, hidden)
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
