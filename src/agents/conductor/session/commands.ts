import type { ChangeSet, Question } from '../../../shared/contracts/change.ts'
import type { Activity, Language, SessionState, View } from '../../../shared/contracts/session.ts'
import type { TaskInput, TaskKind, TaskOutput } from '../../../shared/contracts/task.ts'
import { TASKS } from '../../../shared/contracts/task.ts'
import { applyChanges, invert } from '../../../shared/graph/changes.ts'
import { openQuestions } from '../../../shared/graph/facts.ts'
import type { Llm } from '../../../platform/llm/index.ts'
import { loadGraph } from '../../../platform/store/state.ts'
import type { FileStore } from '../../../platform/store/types.ts'
import type { TaskClient } from '../../../platform/tasks/client.ts'
import { COPY, type Copy } from '../copy/index.ts'
import type { Command } from '../prompts/command.ts'
import { describeProgress, ExplanationSchema, explainSystem } from '../prompts/explain.ts'
import type { Channel, Draft } from './channel.ts'
import {
  countChanges, countFilled, describeKept, describeQuestion, describeSharePlan, fieldsByHand, findField, formTitle,
} from './phrases.ts'

const RATES = { slower: 0.8, normal: 1 } as const

const ACTIVITY: Record<TaskKind, Activity> = {
  complete: 'reading', reread: 'reading', resolve: 'matching', answer: 'matching', planShare: 'planning',
  apply: 'writing', undo: 'writing', redo: 'writing', finalise: 'writing', share: 'checking',
}

const PACKAGE: View = { mode: 'package' }

type Context = { language: Language; copy: Copy }
type Reply = readonly Draft[]
export type CommandHandlers = { [A in Command['action']]: (command: Extract<Command, { action: A }>, context: Context) => Promise<Reply> }

export const createCommands = (channel: Channel, store: FileStore, tasks: TaskClient, llm: Llm) => {
  const { state, graph, update } = channel
  const history = new Map<string, ChangeSet>()

  const setActivity = (patch: Partial<SessionState['activity']>): void => update({ activity: { ...state().activity, ...patch } })

  const run = async <K extends TaskKind>(kind: K, input: TaskInput<K>): Promise<TaskOutput<K>> => {
    const { agent } = TASKS[kind]
    setActivity({ [agent]: ACTIVITY[kind] })
    try {
      return await tasks.run(kind, input, (progress) => {
        const { read } = state()
        if (progress.kind === 'sourceRead') update({ read: { ...read, sources: [...read.sources, progress.id] } })
        if (progress.kind === 'formRead') update({ read: { ...read, forms: [...read.forms, progress.id] } })
      })
    } finally {
      setActivity({ [agent]: 'idle' })
    }
  }

  const focus = (fieldId: string | undefined): View | null => {
    const field = findField(graph(), fieldId)
    return field ? { mode: 'focus', formId: field.formId, fieldId: field.id } : null
  }

  const refreshQuestions = (): Question[] => {
    const questions = openQuestions(graph(), state().workspace)
    update({ questionsLeft: questions.length })
    return questions
  }

  /** Shows the outcome at once, because it is already decided. If the Editor fails, the old values come back. */
  const write = async (expected: ChangeSet | undefined, job: () => Promise<TaskOutput<'apply'>>): Promise<ChangeSet | null> => {
    const before = state().workspace
    if (expected) update({ workspace: applyChanges(before, expected) })
    try {
      const { workspace, changeSet } = await job()
      update({ workspace })
      refreshQuestions()
      return changeSet
    } catch (error) {
      update({ workspace: before })
      throw error
    }
  }

  const apply = async (changeSet: ChangeSet): Promise<void> => {
    history.set(changeSet.id, changeSet)
    update({ preview: null })
    await write(changeSet, () => run('apply', changeSet))
  }

  const ask = ({ language }: Context, question: Question | undefined): Reply => {
    update({ question: question ?? null })
    return question ? [{ text: describeQuestion(language, graph(), question), view: focus(question.fieldIds[0]) }] : []
  }

  const returnToQuestion = (context: Context): Reply => {
    const { question } = state()
    const open = refreshQuestions().find((item) => item.id === question?.id)
    return question && open ? [{ text: context.copy.backTo }, ...ask(context, open)] : ask(context, undefined)
  }

  const answer = async (value: string, context: Context): Promise<Reply> => {
    const { question } = state()
    if (!question) return [{ text: context.copy.nothingPending }]
    const { changeSet } = await run('answer', { factId: question.factId, value })
    await apply(changeSet)
    const next = refreshQuestions()[0]
    const done = context.copy.answered(changeSet.changes.length)
    return next
      ? [{ text: done }, ...ask(context, next)]
      : [...ask(context, undefined), { text: done, view: PACKAGE }, { text: context.copy.allAnswered(fieldsByHand(graph()).length) }]
  }

  const showPreview = (changeSet: ChangeSet, opening: string, { copy }: Context): Reply => {
    update({ preview: changeSet, share: null, report: null, view: PACKAGE })
    return [{ text: opening, view: PACKAGE }, ...describeKept(copy, changeSet.kept).map((text) => ({ text })), { text: copy.shallI }]
  }

  const step = async (kind: 'undo' | 'redo', { copy }: Context): Promise<Reply> => {
    update({ preview: null, view: PACKAGE })
    const last = history.get(state().workspace[kind].at(-1) ?? '')
    const changeSet = await write(last && kind === 'undo' ? invert(last) : last, () => run(kind, {}))
    if (!changeSet) return [{ text: kind === 'undo' ? copy.nothingToUndo : copy.nothingToRedo }]
    const count = changeSet.changes.length
    return [{ text: kind === 'undo' ? copy.undone(count) : copy.redone(count), view: PACKAGE }]
  }

  const handlers: CommandHandlers = {
    complete: async (_command, context) => {
      update({ read: { sources: [], forms: [] }, view: PACKAGE, preview: null, question: null })
      channel.say(context.language, [{ text: context.copy.reading, view: PACKAGE }])
      const { changeSet, questions } = await run('complete', {})
      channel.setGraph(await loadGraph(store))
      if (changeSet.changes.length > 0) await apply(changeSet)
      const { workspace } = state()
      const filled = countFilled(graph(), workspace)
      const summary = context.copy.completed(filled, graph().fields.length, fieldsByHand(graph()).length, questions.length)
      return [{ text: summary, view: PACKAGE }, ...ask(context, refreshQuestions()[0])]
    },
    change: async ({ request }, context) => {
      const { changeSet } = await run('resolve', request)
      const { copy } = context
      if (changeSet.changes.length === 0) return [{ text: copy.alreadySo }, ...describeKept(copy, changeSet.kept).map((text) => ({ text }))]
      return showPreview(changeSet, copy.preview(countChanges(graph(), changeSet)), context)
    },
    answer: ({ value }, context) => answer(value, context),
    confirm: async (_command, context) => {
      const { preview, share, question } = state()
      const { copy } = context
      if (preview) {
        await apply(preview)
        return [{ text: copy.done, view: PACKAGE }, ...returnToQuestion(context)]
      }
      if (share) {
        const report = await run('share', share)
        update({ share: null, report })
        return [{ text: report.passed ? copy.shareReady(report.recipient) : copy.shareBlocked }]
      }
      if (question?.suggestion) return answer(question.suggestion, context)
      return [{ text: copy.nothingPending }]
    },
    cancel: async (_command, { copy }) => {
      const { preview, share } = state()
      update({ preview: null, share: null, ...(preview || share ? {} : { question: null }) })
      return [{ text: preview || share ? copy.cancelled : copy.leftAlone, view: PACKAGE }]
    },
    undo: (_command, context) => step('undo', context),
    redo: (_command, context) => step('redo', context),
    overview: async (_command, { copy }) => [{ text: copy.overview, view: PACKAGE }],
    showField: async ({ fieldId }, { copy }) => {
      const field = findField(graph(), fieldId)
      return [{ text: field ? copy.showing(field.label) : copy.notHeard, view: focus(fieldId) }]
    },
    showForm: async ({ formId }, { copy }) => {
      const title = formTitle(graph(), formId)
      return title ? [{ text: copy.showing(title), view: { mode: 'focus', formId, fieldId: null } }] : [{ text: copy.notHeard }]
    },
    showEvidence: async ({ factId }, { copy }) => {
      const sources = graph().facts.find((fact) => fact.id === factId)?.candidates.flatMap(({ evidence }) => evidence.map((item) => item.documentId)) ?? []
      return sources.length > 0 ? [{ text: copy.evidence(new Set(sources).size), view: { mode: 'compare', factId } }] : [{ text: copy.notHeard }]
    },
    remaining: async (_command, { copy }) => {
      const byHand = fieldsByHand(graph())
      const forms = new Set(byHand.map((field) => field.formId)).size
      return [{ text: copy.remaining(refreshQuestions().length, byHand.length, forms), view: PACKAGE }]
    },
    explain: async ({ language, wish }) => {
      const { steps } = await llm.ask({
        system: explainSystem(language), prompt: describeProgress(wish, graph(), state().workspace), schema: ExplanationSchema, effort: 'smart',
      })
      return steps.map(({ text, fieldId }) => ({ text, view: focus(fieldId ?? undefined) }))
    },
    share: async ({ recipient, needs, formIds }, { copy }) => {
      const known = graph().forms.map((form) => form.id)
      const asked = formIds.filter((id) => known.includes(id))
      const plan = await run('planShare', { recipient, needs, formIds: asked.length > 0 ? asked : known })
      const [first, ...others] = plan.formIds
      const view: View = first && others.length === 0 ? { mode: 'focus', formId: first, fieldId: null } : PACKAGE
      update({ share: plan, preview: null, report: null })
      return [{ text: describeSharePlan(copy, graph(), plan), view }]
    },
    playback: async ({ what }, { copy }) => {
      if (what === 'repeat') return channel.latest()
      update({ rate: RATES[what] })
      return [{ text: copy.rate }]
    },
    finalise: async ({ formId, final }, { copy }) => {
      const { workspace } = await run('finalise', { formId, final })
      update({ workspace })
      const title = formTitle(graph(), formId)
      return [{ text: final ? copy.finalised(title) : copy.reopened(title), view: { mode: 'focus', formId, fieldId: null } }]
    },
    clarify: async ({ say }) => [{ text: say }],
  }

  /** Called when a document in Box was replaced or added. */
  const reread = async (path: string, name: string, context: Context): Promise<Reply> => {
    const { changeSet } = await run('reread', { path })
    channel.setGraph(await loadGraph(store))
    refreshQuestions()
    if (changeSet.changes.length === 0) return []
    const title = graph().sources.find((source) => source.path === path)?.title ?? name
    return showPreview(changeSet, context.copy.arrived(title.toLowerCase(), countChanges(graph(), changeSet)), context)
  }

  const perform = (command: Command, language: Language): Promise<Reply> => {
    const handler = handlers[command.action] as (command: Command, context: Context) => Promise<Reply>
    return handler(command, { language, copy: COPY[language] })
  }

  return { perform, reread, setActivity }
}
