import { useEffect, useRef, useState } from 'react'
import type { MicVAD } from '@ricky0123/vad-web'
import { VOICE_ASSETS } from '../../shared/constants/api.ts'
import { toWav } from '../lib/wav.ts'
import { useClient } from './client.ts'

const SAMPLE_RATE = 16_000
/** Long enough to survive a breath in the middle of a phone number. */
const LISTENING = { redemptionMs: 900, preSpeechPadMs: 400, minSpeechMs: 250, positiveSpeechThreshold: 0.5, negativeSpeechThreshold: 0.35 } as const

type Options = { stream: MediaStream | null; open: boolean; onProblem: (error: unknown) => void }

/** Notices by itself when someone starts and stops talking. Nothing is recorded or sent in between. */
export const useMicrophone = ({ stream, open, onProblem }: Options): { hearing: boolean } => {
  const { sendAudio } = useClient()
  const [detector, setDetector] = useState<MicVAD | null>(null)
  const [hearing, setHearing] = useState(false)
  const report = useRef(onProblem)
  useEffect(() => { report.current = onProblem }, [onProblem])

  useEffect(() => {
    if (!stream) return
    let created: MicVAD | null = null
    let cancelled = false
    const start = async (): Promise<void> => {
      const { MicVAD: Detector } = await import('@ricky0123/vad-web')
      created = await Detector.new({
        ...LISTENING,
        model: 'v5', baseAssetPath: VOICE_ASSETS, onnxWASMBasePath: VOICE_ASSETS, startOnLoad: false,
        getStream: async () => stream, pauseStream: async () => undefined, resumeStream: async () => stream,
        onSpeechStart: () => setHearing(true),
        onVADMisfire: () => setHearing(false),
        onSpeechEnd: (samples) => {
          setHearing(false)
          sendAudio(toWav(samples, SAMPLE_RATE)).catch(report.current)
        },
      })
      if (cancelled) await created.destroy()
      else setDetector(created)
    }
    start().catch(report.current)
    return () => {
      cancelled = true
      void created?.destroy()
      setDetector(null)
    }
  }, [sendAudio, stream])

  useEffect(() => {
    if (!detector) return
    if (open) void detector.start()
    else void detector.pause().then(() => setHearing(false))
  }, [detector, open])

  return { hearing }
}
