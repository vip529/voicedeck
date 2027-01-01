import type { ExampleId } from '../../shared/constants/examples.ts'
import type { PackageId } from '../../shared/constants/packages.ts'

/** This sample has a desk of its own. The others are put on the person's desk. */
export const SCHOOL = 'school' satisfies PackageId
export type SampleId = ExampleId | typeof SCHOOL
