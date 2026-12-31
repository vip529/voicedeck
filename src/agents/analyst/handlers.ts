import { EXTENSIONS, FILES, FOLDERS } from '../../shared/constants/paths.ts'
import { MANUAL_ATTRIBUTES } from '../../shared/constants/domain.ts'
import type { Graph } from '../../shared/contracts/document.ts'
import { planAnswer, planChange, planCompletion, valueOf } from '../../shared/graph/changes.ts'
import { findingsOf, mergeFindings, openQuestions } from '../../shared/graph/facts.ts'
import type { Llm } from '../../platform/llm/index.ts'
import { writeJson } from '../../platform/store/json.ts'
import { loadGraph, loadWorkspace } from '../../platform/store/state.ts'
import type { FileStore, StoredFile } from '../../platform/store/types.ts'
import { createId } from '../../platform/tasks/names.ts'
import type { Handlers, Report } from '../../platform/tasks/worker.ts'
import { describeShare, PLAN_SHARE, ShareReadingSchema } from './prompts/plan-share.ts'
import { readForm } from './read/form.ts'
import { readSource } from './read/source.ts'

export const createAnalyst = (store: FileStore, llm: Llm): Handlers<'analyst'> => {
  const load = async (file: StoredFile): Promise<Uint8Array> => {
    const bytes = await store.read(file.path)
    if (!bytes) throw new Error(`${file.path} is missing.`)
    return bytes
  }
  const listPdfs = async (folder: string): Promise<StoredFile[]> =>
    (await store.list(folder)).filter((file) => file.name.endsWith(EXTENSIONS.pdf))

  /** Reads only what is new. Everything already understood is kept in Box and reused. */
  const refresh = async (report: Report): Promise<Graph> => {
    const [known, sourceFiles, formFiles] = await Promise.all([loadGraph(store), listPdfs(FOLDERS.documents), listPdfs(FOLDERS.forms)])
    const sources = await Promise.all(sourceFiles.map(async (file) => {
      const old = known.sources.find((source) => source.path === file.path && source.sha === file.sha)
      const read = old
        ? { source: old, findings: findingsOf(known.facts).filter(({ evidence }) => evidence.documentId === old.id) }
        : await readSource(llm, file, await load(file))
      report({ kind: 'sourceRead', id: read.source.id })
      return read
    }))
    const forms = await Promise.all(formFiles.map(async (file) => {
      const old = known.forms.find((form) => form.path === file.path && form.sha === file.sha)
      const read = old
        ? { form: old, fields: known.fields.filter((field) => field.formId === old.id) }
        : await readForm(llm, file, await load(file))
      report({ kind: 'formRead', id: read.form.id })
      return read
    }))
    const graph: Graph = {
      sources: sources.map(({ source }) => source),
      forms: forms.map(({ form }) => form),
      facts: mergeFindings(sources.flatMap(({ findings }) => findings)),
      fields: forms.flatMap(({ fields }) => fields),
    }
    await writeJson(store, FILES.graph, graph)
    return graph
  }

  const loadBoth = () => Promise.all([loadGraph(store), loadWorkspace(store)])

  return {
    complete: async (_input, report) => {
      const [graph, workspace] = await Promise.all([refresh(report), loadWorkspace(store)])
      return { changeSet: planCompletion(createId(), graph, workspace), questions: openQuestions(graph, workspace) }
    },
    resolve: async (request) => {
      const [graph, workspace] = await loadBoth()
      return { changeSet: planChange(createId(), graph, workspace, request), questions: [] }
    },
    answer: async ({ factId, value }) => {
      const [graph, workspace] = await loadBoth()
      return { changeSet: planAnswer(createId(), graph, workspace, factId, value), questions: [] }
    },
    reread: async ({ path }, report) => {
      const [before, workspace] = await loadBoth()
      const graph = await refresh(report)
      const documentId = graph.sources.find((source) => source.path === path)?.id
      const known = new Map(before.facts.map((fact) => [fact.id, fact]))
      const news = graph.facts.flatMap((fact) => fact.candidates
        .filter(({ value, evidence }) => evidence.some((item) => item.documentId === documentId)
          && !known.get(fact.id)?.candidates.some((old) => old.value === value))
        .map(({ value }) => ({ fact, value })))
      const plans = news.map(({ fact: { entity, attribute, variant }, value }) => planChange(createId(), graph, workspace, {
        target: { entity, attribute, variant }, value, exceptPurposes: [], exceptEntities: [], exceptForms: [], onlyForms: [], everyVariant: false,
      }))
      return {
        changeSet: {
          id: createId(), reason: 'source', value: news[0]?.value ?? null,
          changes: plans.flatMap((plan) => plan.changes), kept: plans.flatMap((plan) => plan.kept), facts: plans.flatMap((plan) => plan.facts),
        },
        questions: [],
      }
    },
    planShare: async ({ recipient, needs, formIds }) => {
      const [graph, workspace] = await loadBoth()
      const boxes = graph.fields
        .filter((field) => formIds.includes(field.formId))
        .map((field) => ({ ...field, ...valueOf(workspace, field.id) }))
        .filter((box) => box.value !== '' && !MANUAL_ATTRIBUTES.includes(box.attribute))
      const { keep } = await llm.ask({
        system: PLAN_SHARE, schema: ShareReadingSchema, effort: 'smart', prompt: describeShare(recipient, needs, boxes),
      })
      return { recipient, formIds, hiddenFieldIds: boxes.map((box) => box.id).filter((id) => !keep.includes(id)) }
    },
  }
}
