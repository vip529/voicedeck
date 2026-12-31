import type { Graph } from '../../shared/contracts/document.ts'
import type { Library, View } from '../../shared/contracts/session.ts'
import type { Pose } from '../layout/poses.ts'
import { evidenceFor } from '../layout/poses.ts'
import { documentUrl, formUrl } from '../lib/api.ts'
import type { Box } from '../lib/boxes.ts'
import { Evidence } from './Evidence.tsx'
import { FieldBox } from './FieldBox.tsx'
import { Sheet } from './Sheet.tsx'

type Props = {
  library: Library
  graph: Graph
  boxes: readonly Box[]
  view: View
  poses: ReadonlyMap<string, Pose>
  scrolled: boolean
  onView: (view: View) => void
}

/** All the paper there is. It is never swapped out, only moved. */
export const Stage = ({ library, graph, boxes, view, poses, scrolled, onView }: Props) => {
  const evidence = view.mode === 'compare' ? evidenceFor(graph.facts.find((fact) => fact.id === view.factId)?.candidates ?? []) : []
  return (
    <>
      {library.forms.map((form) => {
        const pose = poses.get(form.path)
        const open = view.mode === 'focus' && view.formId === form.id
        const own = boxes.filter((box) => box.field.formId === form.id)
        return pose && (
          <Sheet
            key={form.path} url={formUrl(form.id, form.sha)} label={graph.forms.find(({ id }) => id === form.id)?.title ?? form.id}
            pose={pose} raised={open} byHand={scrolled && open} onOpen={open ? null : () => onView({ mode: 'focus', formId: form.id, fieldId: null })}
          >
            {own.map((box, order) => (
              <FieldBox
                key={box.field.id} box={box} order={order} focused={open && view.fieldId === box.field.id}
                onSelect={open ? () => onView({ mode: 'focus', formId: form.id, fieldId: box.field.id }) : null}
              />
            ))}
          </Sheet>
        )
      })}
      {library.documents.map((file) => {
        const pose = poses.get(file.path)
        return pose && (
          <Sheet key={file.path} url={documentUrl(file.id, file.sha)} label={graph.sources.find(({ id }) => id === file.id)?.title ?? file.id} pose={pose} raised={false} byHand={scrolled && pose.travel !== undefined} onOpen={null}>
            {evidence.map((item, index) => item.documentId === file.id && <Evidence key={item.value} rect={item.rect} newest={index === 0} />)}
          </Sheet>
        )
      })}
    </>
  )
}
