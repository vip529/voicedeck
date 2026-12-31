import { createContext, useContext } from 'react'
import type { Client } from '../lib/api.ts'

/** The package that everything on the desk belongs to. */
export const ClientContext = createContext<Client | null>(null)

export const useClient = (): Client => {
  const client = useContext(ClientContext)
  if (!client) throw new Error('This part of the page needs a package.')
  return client
}
