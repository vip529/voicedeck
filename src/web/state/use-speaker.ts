import { useCallback, useEffect, useRef, useState } from 'react'
import type { SpokenLine } from '../../shared/contracts/session.ts'
import { useClient } from './client.ts'

type Options = { lines: SpokenLine[]; rate: number; enabled: boolean; context: AudioContext | null; onLine: (line: SpokenLine) => void }

/** Used only when a sentence has no sound, so that its caption can still be read. */
const READING_MS_PER_LETTER = 55
const PAUSE_BETWEEN_MS = 160

/** Plays sentences one after another. The caption and the camera follow the sentence that is heard. */
export const useSpeaker = ({ lines, rate, enabled, context, onLine }: Options) => {
  const { speechUrl } = useClient()
  const [line, setLine] = useState<SpokenLine | null>(null)
  const [speaking, setSpeaking] = useState(false)
  const [paused, setPaused] = useState(false)
  const [audio] = useState(() => new Audio())
  const analyser = useRef<AnalyserNode | null>(null)
  const announce = useRef(onLine)
  const speed = useRef(rate)
  const silence = useRef<{ from: number; length: number } | null>(null)

  useEffect(() => { announce.current = onLine }, [onLine])
  useEffect(() => {
    speed.current = rate
    audio.playbackRate = rate
  }, [audio, rate])

  useEffect(() => {
    if (!context || analyser.current) return
    const node = context.createAnalyser()
    context.createMediaElementSource(audio).connect(node)
    node.connect(context.destination)
    analyser.current = node
  }, [audio, context])

  useEffect(() => {
    if (!enabled || lines.length === 0) return
    let timer = 0
    let stopped = false

    const play = (index: number): void => {
      const next = lines[index]
      if (stopped) return
      if (!next) {
        setSpeaking(false)
        return
      }
      const proceed = (): void => { timer = window.setTimeout(() => play(index + 1), PAUSE_BETWEEN_MS) }
      let silent = false
      const readInstead = (): void => {
        if (silent || stopped) return
        silent = true
        const length = next.text.length * READING_MS_PER_LETTER
        silence.current = { from: performance.now(), length }
        timer = window.setTimeout(proceed, length)
      }
      silence.current = null
      setLine(next)
      setSpeaking(true)
      setPaused(false)
      announce.current(next)
      audio.onended = proceed
      audio.onerror = readInstead
      audio.src = speechUrl(next.id)
      audio.playbackRate = speed.current
      audio.play().catch(readInstead)
    }
    play(0)
    return () => {
      stopped = true
      window.clearTimeout(timer)
      audio.onended = null
      audio.onerror = null
      audio.pause()
      setSpeaking(false)
    }
  }, [audio, enabled, lines, speechUrl])

  const togglePause = useCallback((): void => {
    if (audio.paused) void audio.play()
    else audio.pause()
    setPaused(audio.paused)
  }, [audio])

  const progress = useCallback((): number => {
    if (silence.current) return (performance.now() - silence.current.from) / silence.current.length
    return audio.duration > 0 ? audio.currentTime / audio.duration : 0
  }, [audio])

  return { line, speaking, paused, togglePause, progress, analyser }
}
