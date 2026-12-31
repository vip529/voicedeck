import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { FILE_KINDS } from '../src/shared/constants/uploads.ts'
import { PAPER_SET_IDS, PAPER_SETS, renderPapers } from './support/papers/index.ts'

/** Writes every test set to a folder, so that a person can add the PDFs on the start screen. */
const target = process.argv[2]
if (!target) throw new Error('Name the folder to write to')

for (const id of PAPER_SET_IDS) {
  const papers = await renderPapers(PAPER_SETS[id])
  for (const kind of FILE_KINDS) {
    const folder = join(target, id, kind)
    await mkdir(folder, { recursive: true })
    await Promise.all(papers[kind].map(([name, bytes]) => writeFile(join(folder, name), bytes)))
  }
}
