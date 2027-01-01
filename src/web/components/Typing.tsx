import { CornerDownLeft } from 'lucide-react'
import { useState } from 'react'
import { UI } from '../copy/en.ts'

/** Typing works at any time, also when there is no microphone. */
export const Typing = ({ onTell }: { onTell: (sentence: string) => void }) => {
  const [text, setText] = useState('')
  const sentence = text.trim()
  return (
    <form
      className="flex h-10 min-w-0 flex-1 max-sm:basis-3/5 items-center rounded-full bg-desk pr-1 pl-4 ring-active focus-within:ring-2"
      onSubmit={(event) => {
        event.preventDefault()
        if (sentence === '') return
        onTell(sentence)
        setText('')
      }}
    >
      <input
        value={text} onChange={(event) => setText(event.target.value)} placeholder={UI.dock.placeholder} aria-label={UI.dock.type} enterKeyHint="send"
        className="min-w-0 flex-1 bg-transparent text-body outline-none placeholder:text-quiet"
      />
      <button
        type="submit" aria-label={UI.dock.send} title={UI.dock.send} disabled={sentence === ''}
        className="grid size-8 shrink-0 place-items-center rounded-full bg-active text-on-active transition-opacity disabled:opacity-0"
      >
        <CornerDownLeft aria-hidden="true" className="size-4" />
      </button>
    </form>
  )
}
