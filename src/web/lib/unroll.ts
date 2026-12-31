import type { Graph, PageSize, Rect } from '../../shared/contracts/document.ts'
import { PAPER } from '../layout/constants.ts'

/** Every page is shown at the width of the paper, one under the other, like a scroll. */
const heightOf = ({ width, height }: PageSize): number => (height / width) * PAPER.width

export const scrollHeight = (pages: readonly PageSize[]): number => pages.reduce((sum, page) => sum + heightOf(page), 0)

const place = (rect: Rect, page: number, pages: readonly PageSize[]): Rect => {
  const scale = PAPER.width / (pages[page]?.width ?? PAPER.width)
  return { x: rect.x * scale, y: rect.y * scale + scrollHeight(pages.slice(0, page)), width: rect.width * scale, height: rect.height * scale }
}

/** Turns "page 3, near the top" into one place on the scroll, so that nothing else has to think about pages. */
export const unroll = (graph: Graph): Graph => {
  const forms = new Map(graph.forms.map(({ id, pages }) => [id, pages]))
  const sources = new Map(graph.sources.map(({ id, pages }) => [id, pages]))
  return {
    ...graph,
    fields: graph.fields.map((field) => ({ ...field, rect: place(field.rect, field.page, forms.get(field.formId) ?? []) })),
    facts: graph.facts.map((fact) => ({
      ...fact,
      candidates: fact.candidates.map((candidate) => ({
        ...candidate, evidence: candidate.evidence.map((item) => ({ ...item, rect: place(item.rect, item.page, sources.get(item.documentId) ?? []) })),
      })),
    })),
  }
}
