import { useCallback, useEffect, useState } from 'react'
import type { PackageId } from '../../shared/constants/packages.ts'
import type { PackageSummary } from '../../shared/contracts/session.ts'
import { loadPackages } from '../lib/api.ts'

/** What lies in Box right now. It looks again whenever someone comes back to the page. */
export const usePackages = (): { packages: ReadonlyMap<PackageId, PackageSummary> | null; refresh: () => Promise<void> } => {
  const [packages, setPackages] = useState<ReadonlyMap<PackageId, PackageSummary> | null>(null)

  const refresh = useCallback(async (): Promise<void> => {
    setPackages(new Map((await loadPackages()).map((summary) => [summary.id, summary])))
  }, [])

  useEffect(() => {
    const look = (): void => { refresh().catch((error: unknown) => console.warn('The papers could not be listed:', error)) }
    look()
    window.addEventListener('focus', look)
    return () => window.removeEventListener('focus', look)
  }, [refresh])

  return { packages, refresh }
}
