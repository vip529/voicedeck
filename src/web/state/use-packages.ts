import { useCallback, useEffect, useState } from 'react'
import type { PackageId } from '../../shared/constants/packages.ts'
import type { PackageSummary } from '../../shared/contracts/session.ts'
import { loadWelcome } from '../lib/api.ts'

type Desk = { isVisitor: boolean; packages: ReadonlyMap<PackageId, PackageSummary> }

/** What lies in Box right now. It looks again whenever someone comes back to the page. */
export const usePackages = (): { desk: Desk | null; refresh: () => Promise<void> } => {
  const [desk, setDesk] = useState<Desk | null>(null)

  const refresh = useCallback(async (): Promise<void> => {
    const { isVisitor, packages } = await loadWelcome()
    setDesk({ isVisitor, packages: new Map(packages.map((summary) => [summary.id, summary])) })
  }, [])

  useEffect(() => {
    const look = (): void => { refresh().catch((error: unknown) => console.warn('The papers could not be listed:', error)) }
    look()
    window.addEventListener('focus', look)
    return () => window.removeEventListener('focus', look)
  }, [refresh])

  return { desk, refresh }
}
