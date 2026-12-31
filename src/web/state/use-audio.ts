import { useCallback, useRef, useState } from 'react'

type Audio = { context: AudioContext; stream: MediaStream | null }

const MICROPHONE: MediaStreamConstraints = { audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }

/** One press unlocks both the speaker and the microphone, which browsers never allow without it. */
export const useAudio = () => {
  const [audio, setAudio] = useState<Audio | null>(null)
  const analyser = useRef<AnalyserNode | null>(null)

  const listen = useCallback(async (context: AudioContext): Promise<MediaStream> => {
    const stream = await navigator.mediaDevices.getUserMedia(MICROPHONE)
    analyser.current = context.createAnalyser()
    context.createMediaStreamSource(stream).connect(analyser.current)
    return stream
  }, [])

  const unlock = useCallback(async (withMicrophone: boolean): Promise<void> => {
    const context = new AudioContext()
    setAudio({ context, stream: withMicrophone ? await listen(context).catch(() => null) : null })
  }, [listen])

  /** For someone who began by typing, or who did not allow the microphone at first. */
  const addMicrophone = useCallback(async (): Promise<void> => {
    if (audio) setAudio({ ...audio, stream: await listen(audio.context) })
  }, [audio, listen])

  return { audio, analyser, unlock, addMicrophone }
}
