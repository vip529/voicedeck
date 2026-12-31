import { useCallback, useRef, useState } from 'react'

type Audio = { context: AudioContext; stream: MediaStream | null }

const MICROPHONE: MediaStreamConstraints = { audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }

/** One press unlocks both the speaker and the microphone, which browsers never allow without it. */
export const useAudio = () => {
  const [audio, setAudio] = useState<Audio | null>(null)
  const analyser = useRef<AnalyserNode | null>(null)

  const unlock = useCallback(async (withMicrophone: boolean): Promise<void> => {
    const context = new AudioContext()
    const stream = withMicrophone ? await navigator.mediaDevices.getUserMedia(MICROPHONE).catch(() => null) : null
    if (stream) {
      analyser.current = context.createAnalyser()
      context.createMediaStreamSource(stream).connect(analyser.current)
    }
    setAudio({ context, stream })
  }, [])

  return { audio, analyser, unlock }
}
