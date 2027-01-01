/** Sets of ready papers, each a folder in `examples/`. Add one there and here, with its name in the copy. */
export const EXAMPLE_IDS = ['us-tax', 'flat-move', 'mountain-trek', 'new-job'] as const
export type ExampleId = (typeof EXAMPLE_IDS)[number]

export const isExampleId = (value: string): value is ExampleId => EXAMPLE_IDS.some((id) => id === value)
