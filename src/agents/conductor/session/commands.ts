import type { PackageSettings } from '../../../shared/constants/packages.ts'
import { type ChangeSet, ChangeSetSchema, type Question } from '../../../shared/contracts/change.ts'
import type { Activity, Language, SessionState, View } from '../../../shared/contracts/session.ts'
import type { TaskInput, TaskKind, TaskOutput } from '../../../shared/contracts/task.ts'
import { TASKS } from '../../../shared/contracts/task.ts'
import { type Move, MOVES, planAnswer, planChange } from '../../../shared/graph/changes.ts'
import { questionsNow } from '../../../shared/graph/facts.ts'
import type { Llm } from '../../../platform/llm/index.ts'
import { readJson } from '../../../platform/store/json.ts'
import { loadGraph, loadWorkspace } from '../../../platform/store/state.ts'
import { historyPath } from '../../../shared/utils/files.ts'
import type { FileStore } from '../../../platform/store/types.ts'
import type { TaskClient } from '../../../platform/tasks/client.ts'
import { createId } from '../../../platform/tasks/names.ts'
import { COPY, type Copy } from '../copy/index.ts'
import type { Command } from '../prompts/command.ts'
import { describeProgress, ExplanationSchema, explainSystem } from '../prompts/explain.ts'
import type { Channel, Draft } from './channel.ts'
import type { Voice } from './voice.ts'
import {
  countChanges, countEmpty, countFilled, describeKept, describeQuestion, describeSharePlan, fieldsByHand, findField, formTitle,
} from './phrases.ts'

const RATES = { slower: 0.8, normal: 1 } as const

const ACTIVITY: Record<TaskKind, Activity> = {
  complete: 'reading', reread: 'reading', planShare: 'planning',
  apply: 'writing', undo: 'writing', redo: 'writing', finalise: 'writing', share: 'checking',
}

const MOVES_ON: readonly Command['action'][] = ['overview', 'showField', 'showForm', 'explain']

/** These belong to the question whether to clear everything. Anything else replaces it. */
const KEEPS_ASKING: readonly Command['action'][] = ['startOver', 'confirm', 'cancel', 'playback']

const PACKAGE: View = { mode: 'package' }

type Context = { language: Language; copy: Copy }
type Reply = readonly Draft[]
export type CommandHandlers = { [A in Command['action']]: (command: Extract<Command, { action: A }>, context: Context) => Promise<Reply> }

type Hooks = { onUnsaved: () => void; clear: () => Promise<void> }

type Tools = { channel: Channel; store: FileStore; tasks: TaskClient; llm: Llm; voice: Voice; settings: Pick<PackageSettings, 'about' | 'speaker'> }

export const createCommands = ({ channel, store, tasks, llm, voice, settings: { about, speaker } }: Tools, { onUnsaved, clear }: Hooks) => {
  const { state, graph, update } = channel
  const history = new Map<string, ChangeSet>()
  /** Questions the person did not want to answer now. They come back when asked for. */
  const skipped = new Set<string>()
  /** Questions that were asked again after something else. Once is enough. */
  const repeated = new Set<string>()
  /** How many times in a row a sentence was not understood. */
  let misheard = 0
  let saving = Promise.resolve()
  let unsaved = 0
  /** Goes up when everything is cleared, so that changes from before are no longer saved. */
  let round = 0

  const setActivity = (patch: Partial<SessionState['activity']>): void => update({ activity: { ...state().activity, ...patch } })

  const perform = async <K extends TaskKind>(kind: K, input: TaskInput<K>): Promise<TaskOutput<K>> => {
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

  /** The other agents read Box, so everything on screen has to be there before they start. */
  const run = async <K extends TaskKind>(kind: K, input: TaskInput<K>): Promise<TaskOutput<K>> => {
    await saving
    return perform(kind, input)
  }

  const focus = (fieldId: string | undefined): View | null => {
    const field = findField(graph(), fieldId)
    return field ? { mode: 'focus', formId: field.formId, fieldId: field.id } : null
  }

  const refreshQuestions = (): Question[] => {
    const questions = questionsNow(graph(), state().workspace)
    update({ questionsLeft: questions.length })
    return questions
  }

  /**
   * Shows the outcome at once, because it is already decided, and lets the Editor save it meanwhile.
   * If saving fails, the screen goes back to what is really in Box.
   */
  const move = (kind: Move, first: ChangeSet, ...others: readonly ChangeSet[]): void => {
    const changeSets = [first, ...others]
    changeSets.forEach((changeSet) => history.set(changeSet.id, changeSet))
    update({ workspace: changeSets.reduce(MOVES[kind], state().workspace), preview: null })
    refreshQuestions()
    unsaved += 1
    const mine = saving
    const startedIn = round
    saving = mine.then(async () => {
      if (startedIn !== round) {
        unsaved -= 1
        return
      }
      const saved = await (kind === 'apply' ? perform(kind, first) : perform(kind, { steps: changeSets.length })).then(({ workspace }) => workspace).catch(async (error: unknown) => {
        console.error('A change was not saved:', error)
        onUnsaved()
        return loadWorkspace(store)
      })
      unsaved -= 1
      if (unsaved > 0 || startedIn !== round) return
      update({ workspace: saved })
      refreshQuestions()
    })
  }

  /** True before the first fill, and again once everything was undone. */
  const isBlank = (): boolean => state().workspace.undo.length === 0

  const nextQuestion = (): Question | undefined => refreshQuestions().find(({ id }) => !skipped.has(id))

  const ask = ({ language }: Context, question: Question | undefined): Reply => {
    update({ question: question ?? null })
    return question ? [{ text: describeQuestion(language, graph(), question), view: focus(question.fieldIds[0]) }] : []
  }

  const returnToQuestion = (context: Context): Reply => {
    const { question } = state()
    const open = refreshQuestions().find((item) => item.id === question?.id)
    if (!open) return ask(context, undefined)
    if (repeated.has(open.id)) {
      skipped.add(open.id)
      return ask(context, undefined)
    }
    repeated.add(open.id)
    return [{ text: context.copy.backTo }, ...ask(context, open)]
  }

  const answer = (value: string, context: Context): Reply => {
    const { question } = state()
    if (!question) return [{ text: context.copy.nothingPending }]
    const changeSet = planAnswer(createId(), graph(), state().workspace, question.factId, value)
    move('apply', changeSet)
    const next = nextQuestion()
    // A value that was only heard is said back, so that a mistake is noticed.
    const done = question.suggestion === value ? context.copy.answered(changeSet.changes.length) : context.copy.wrote(value, changeSet.changes.length)
    return next
      ? [{ text: done }, ...ask(context, next)]
      : [...ask(context, undefined), { text: done, view: PACKAGE }, { text: context.copy.allAnswered(state().questionsLeft, fieldsByHand(graph()).length) }]
  }

  const showPreview = (changeSet: ChangeSet, opening: string, { copy, language }: Context): Reply => {
    const count = changeSet.changes.length
    voice.prepare(language, [copy.changed(count), copy.undone(count), copy.redone(count)])
    update({ preview: changeSet, share: null, report: null, view: PACKAGE })
    return [{ text: opening, view: PACKAGE }, ...describeKept(copy, changeSet.kept).map((text) => ({ text })), { text: copy.shallI }]
  }

  const recall = async (id: string): Promise<ChangeSet> => {
    const changeSet = history.get(id) ?? await readJson(store, historyPath(id), ChangeSetSchema)
    if (!changeSet) throw new Error(`Change ${id} is missing from the history.`)
    return changeSet
  }

  const step = async (kind: 'undo' | 'redo', everything: boolean, context: Context): Promise<Reply> => {
    const { copy } = context
    update({ preview: null, share: null, view: PACKAGE })
    const ids = state().workspace[kind].toReversed()
    const [latest, ...others] = await Promise.all((everything ? ids : ids.slice(0, 1)).map(recall))
    if (!latest) return [{ text: kind === 'undo' ? copy.nothingToUndo : copy.nothingToRedo }]
    move(kind, latest, ...others)
    if (isBlank()) return [...ask(context, undefined), { text: copy.allUndone, view: PACKAGE }]
    const count = new Set([latest, ...others].flatMap(({ changes }) => changes.filter(({ from, to }) => from.value !== to.value).map(({ fieldId }) => fieldId))).size
    return [{ text: kind === 'undo' ? copy.undone(count) : copy.redone(count), view: PACKAGE }, ...returnToQuestion(context)]
  }

  /** The change that is being written to Box has to finish first, so this may take a few seconds. */
  const startOver = async ({ language, copy }: Context): Promise<Reply> => {
    update({ startingOver: false })
    channel.say(language, [{ text: copy.clearing, view: PACKAGE }])
    await clear()
    return [{ text: copy.startedOver, view: PACKAGE }]
  }

  const handlers: CommandHandlers = {
    complete: async (_command, context) => {
      update({ read: { sources: [], forms: [] }, view: PACKAGE, preview: null, question: null })
      channel.say(context.language, [{ text: context.copy.reading, view: PACKAGE }])
      skipped.clear()
      repeated.clear()
      const { changeSet, questions } = await run('complete', {})
      channel.setGraph(await loadGraph(store))
      if (changeSet.changes.length > 0) move('apply', changeSet)
      const { workspace } = state()
      const summary = context.copy.completed({
        filled: countFilled(graph(), workspace), total: graph().fields.length, byHand: fieldsByHand(graph()).length,
        empty: countEmpty(graph(), workspace), leftOut: graph().forms.reduce((sum, form) => sum + form.leftOut, 0), questions: questions.length,
      })
      return [{ text: summary, view: PACKAGE }, ...ask(context, refreshQuestions()[0])]
    },
    change: async ({ request }, context) => {
      const changeSet = planChange(createId(), graph(), state().workspace, request)
      const { copy } = context
      if (changeSet.changes.length === 0) return [{ text: copy.alreadySo }, ...describeKept(copy, changeSet.kept).map((text) => ({ text }))]
      return showPreview(changeSet, copy.preview(countChanges(graph(), changeSet)), context)
    },
    answer: async ({ value }, context) => answer(value, context),
    confirm: async (_command, context) => {
      const { preview, share, question, startingOver } = state()
      const { copy } = context
      if (startingOver) return startOver(context)
      if (preview) {
        move('apply', preview)
        return [{ text: copy.changed(preview.changes.length), view: PACKAGE }, ...returnToQuestion(context)]
      }
      if (share) {
        const report = await run('share', share)
        update({ share: null, report })
        return [{ text: report.passed ? copy.shareReady(report.recipient) : copy.shareBlocked }, ...returnToQuestion(context)]
      }
      if (question?.suggestion) return answer(question.suggestion, context)
      return [{ text: copy.nothingPending }]
    },
    cancel: async (_command, context) => {
      const { preview, share, question, startingOver } = state()
      const { copy } = context
      if (startingOver) {
        update({ startingOver: false })
        return [{ text: copy.leftAlone }, ...returnToQuestion(context)]
      }
      if (preview || share || !question) {
        update({ preview: null, share: null })
        return [{ text: preview || share ? copy.cancelled : copy.leftAlone, view: PACKAGE }]
      }
      skipped.add(question.id)
      const next = nextQuestion()
      return next ? [{ text: copy.skipped }, ...ask(context, next)] : [...ask(context, undefined), { text: copy.leftAlone, view: PACKAGE }]
    },
    undo: ({ everything }, context) => step('undo', everything, context),
    redo: ({ everything }, context) => step('redo', everything, context),
    startOver: async (_command, context) => {
      const { copy } = context
      // Saying it twice is as good as a yes.
      if (state().startingOver) return startOver(context)
      if (isBlank()) return [{ text: copy.alreadyBlank, view: PACKAGE }]
      update({ startingOver: true, preview: null, share: null })
      return [{ text: copy.shallIClear, view: PACKAGE }]
    },
    overview: async (_command, { copy }) => [{ text: copy.overview, view: PACKAGE }],
    showField: async ({ fieldId }, { copy }) => {
      const field = findField(graph(), fieldId)
      if (!field) return [{ text: copy.notHeard }]
      const text = field.attribute === 'signature' ? copy.signature(field.entity === 'other' || field.entity === speaker ? null : copy.entity[field.entity]) : copy.showing(field.label)
      return [{ text, view: focus(fieldId) }]
    },
    showForm: async ({ formId }, { copy }) => {
      const title = formTitle(graph(), formId)
      return title ? [{ text: copy.showing(title), view: { mode: 'focus', formId, fieldId: null } }] : [{ text: copy.notHeard }]
    },
    showEvidence: async ({ factId }, { copy }) => {
      const sources = graph().facts.find((fact) => fact.id === factId)?.candidates.flatMap(({ evidence }) => evidence.map((item) => item.documentId)) ?? []
      return sources.length > 0 ? [{ text: copy.evidence(new Set(sources).size), view: { mode: 'compare', factId } }] : [{ text: copy.notHeard }]
    },
    remaining: async (_command, context) => {
      if (isBlank()) return [{ text: context.copy.alreadyBlank, view: PACKAGE }]
      skipped.clear()
      repeated.clear()
      const byHand = fieldsByHand(graph())
      const forms = new Set(byHand.map((field) => field.formId)).size
      const questions = refreshQuestions()
      return [{ text: context.copy.remaining(questions.length, byHand.length, forms), view: PACKAGE }, ...ask(context, questions[0])]
    },
    explain: async ({ language, wish }) => {
      const { steps } = await llm.ask({
        system: explainSystem(language, about), prompt: describeProgress(wish, graph(), state().workspace), schema: ExplanationSchema, effort: 'smart',
      })
      return steps.map(({ text, fieldId }) => ({ text, view: focus(fieldId ?? undefined) }))
    },
    share: async ({ recipient, needs, formIds }, { copy }) => {
      const known = graph().forms.map((form) => form.id)
      const asked = formIds.filter((id) => known.includes(id))
      const plan = await run('planShare', { recipient, needs, formIds: asked.length > 0 ? asked : known })
      const [first, ...others] = plan.formIds
      if (!first) return [{ text: copy.shareNothing(recipient) }]
      const view: View = others.length === 0 ? { mode: 'focus', formId: first, fieldId: null } : PACKAGE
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
    clarify: async ({ say }, { copy }) => [{ text: misheard > 1 ? (state().question ? copy.typeIt : copy.youCanSay) : say }],
  }

  /** Called when documents in Box were replaced or added. */
  const reread = async (paths: string[], context: Context): Promise<Reply> => {
    const { changeSet } = await run('reread', { paths })
    channel.setGraph(await loadGraph(store))
    refreshQuestions()
    if (changeSet.changes.length === 0) return []
    const titles = graph().sources.filter(({ path }) => paths.includes(path)).map(({ title }) => title.toLowerCase())
    return showPreview(changeSet, context.copy.arrived(titles, countChanges(graph(), changeSet)), context)
  }

  const obey = (command: Command, language: Language): Promise<Reply> => {
    misheard = command.action === 'clarify' ? misheard + 1 : 0
    if (!KEEPS_ASKING.includes(command.action)) update({ startingOver: false })
    // Once the screen has moved on, a "yes" must not answer a question that is no longer in sight.
    if (MOVES_ON.includes(command.action)) update({ question: null })
    const handler = handlers[command.action] as (command: Command, context: Context) => Promise<Reply>
    return handler(command, { language, copy: COPY[language] })
  }

  /** Forgets every plan and every skipped question. Only the change that is being written right now is waited for. */
  const restart = async (): Promise<void> => {
    round += 1
    await saving
    history.clear()
    skipped.clear()
    repeated.clear()
  }

  /** The PDFs in Box are behind the screen for a moment. */
  const saved = (): Promise<void> => saving

  return { saved, isClarifying: () => misheard > 0, obey, reread, restart, refreshQuestions, setActivity }
}
