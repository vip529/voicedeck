import { useCallback, useSyncExternalStore } from 'react'
import { isPackageId, type PackageId } from '../../shared/constants/packages.ts'

const MARK = '#'

const read = (): PackageId | null => {
  const id = window.location.hash.slice(MARK.length)
  return isPackageId(id) ? id : null
}

const listen = (onChange: () => void): (() => void) => {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

/** The open package is part of the address, so the browser's own back button leads to the start screen. */
export const useOpenPackage = (): { open: PackageId | null; show: (id: PackageId | null) => void } => {
  const open = useSyncExternalStore(listen, read)
  const show = useCallback((id: PackageId | null): void => { window.location.hash = id ?? '' }, [])
  return { open, show }
}
