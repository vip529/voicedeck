import { useEffect, useRef } from 'react'

type Props = { text: string; language: string; quiet: boolean; long: boolean; speaking: boolean; progress: () => number }

/** Words darken as they are spoken. The position is estimated from how far the sound has played. */
export const Caption = ({ text, language, quiet, long, speaking, progress }: Props) => {
  const words = text.split(' ')
  const holder = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    const spans = [...(holder.current?.children ?? [])]
    const ends = words.reduce<number[]>((all, word) => [...all, (all.at(-1) ?? 0) + word.length + 1], [])
    const total = ends.at(-1) ?? 1
    const paint = (done: number): void => spans.forEach((span, index) => {
      span.classList.toggle('opacity-35', (index === 0 ? 0 : ends[index - 1] ?? 0) / total > done)
    })
    if (!speaking) {
      paint(1)
      return
    }
    let frame = 0
    const tick = (): void => {
      paint(progress())
      frame = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(frame)
  }, [progress, speaking, text])

  return (
    <p ref={holder} lang={language} aria-live="polite" className={`max-w-[54rem] text-center font-medium tracking-[-0.005em] text-balance ${long ? 'text-body sm:text-lead' : 'text-lead md:text-speech'} ${quiet ? 'text-quiet' : ''}`}>
      {words.map((word, index) => <span key={`${index}-${word}`} className="transition-opacity duration-150">{word} </span>)}
    </p>
  )
}
