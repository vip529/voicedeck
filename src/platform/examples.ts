import { EXAMPLE_IDS, type ExampleId } from '../shared/constants/examples.ts'
import { FILE_KINDS, type FileKind, FOLDER_OF } from '../shared/constants/uploads.ts'
import type { Config } from './config.ts'
import { createDiskStore } from './store/disk.ts'
import type { StoredFile } from './store/types.ts'

export type Paper = { kind: FileKind; name: string; bytes: Uint8Array }

/** Ready papers of invented people. They come with the code, so they need no Box. */
export const createExamples = ({ EXAMPLES_ROOT }: Pick<Config, 'EXAMPLES_ROOT'>) => {
  const store = createDiskStore(EXAMPLES_ROOT)
  const filesOf = async (id: ExampleId): Promise<(StoredFile & { kind: FileKind })[]> =>
    (await Promise.all(FILE_KINDS.map(async (kind) => (await store.list(`${id}/${FOLDER_OF[kind]}`)).map((file) => ({ ...file, kind }))))).flat()
  return {
    load: async (id: ExampleId): Promise<Paper[]> => Promise.all((await filesOf(id)).map(async ({ kind, name, path }) => {
      const bytes = await store.read(path)
      if (!bytes) throw new Error(`${path} is missing.`)
      return { kind, name, bytes }
    })),
    /** What tells these papers from someone's own, whatever they are called. */
    shas: async (): Promise<ReadonlySet<string>> => new Set((await Promise.all(EXAMPLE_IDS.map(filesOf))).flat().map(({ sha }) => sha)),
  }
}

export type Examples = ReturnType<typeof createExamples>
