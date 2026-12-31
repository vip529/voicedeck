import { useCallback, useState } from 'react'
import type { FileKind } from '../../shared/constants/uploads.ts'
import type { Client } from '../lib/api.ts'
import { UI } from '../copy/en.ts'

export type Problem = { name: string; reason: string }

/** Adds files one after another, and keeps the reason for each one that could not be used. */
export const useUploads = (client: Client, kind: FileKind, refresh: () => Promise<void>) => {
  const [waiting, setWaiting] = useState(0)
  const [problems, setProblems] = useState<Problem[]>([])

  const add = useCallback(async (files: readonly File[]): Promise<void> => {
    setProblems([])
    setWaiting(files.length)
    for (const file of files) {
      const reason = await client.add(kind, file).then((refusal) => refusal && UI.refusals[refusal]).catch(() => UI.refusals.failed)
      if (reason) setProblems((now) => [...now, { name: file.name, reason }])
      setWaiting((now) => now - 1)
      await refresh().catch(() => undefined)
    }
  }, [client, kind, refresh])

  return { add, waiting, problems }
}
