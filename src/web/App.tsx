import { useMemo } from 'react'
import { Desk } from './components/Desk.tsx'
import { StartScreen } from './components/StartScreen.tsx'
import { UI } from './copy/en.ts'
import { createClient } from './lib/api.ts'
import { ClientContext } from './state/client.ts'
import { useAudio } from './state/use-audio.ts'
import { useOpenPackage } from './state/use-open-package.ts'

/** Sound is unlocked once, and stays that way while someone goes back and forth. */
export const App = () => {
  const { open, show } = useOpenPackage()
  const sound = useAudio()
  const client = useMemo(() => (open ? createClient(open) : null), [open])
  if (!client || !open) return <StartScreen onOpen={show} />
  return <ClientContext value={client}><Desk key={open} suggestions={UI.suggestions[open]} sound={sound} onLeave={() => show(null)} /></ClientContext>
}
