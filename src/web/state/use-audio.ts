import { useCallback, useRef, useState } from 'react'

type Audio = { context: AudioContext; stream: MediaStream | null }

const MICROPHONE: MediaStreamConstraints = { audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }

/** One press unlocks both the speaker and the microphone, which browsers never allow without it. */
export const useAudio = () => {
  const [audio, setAudio] = useState<Audio | null>(null)
  /** One for the whole visit, because the speaker can be connected to it only once. */
  const context = useRef<AudioContext | null>(null)
  const analyser = useRef<AnalyserNode | null>(null)

  const listen = useCallback(async (output: AudioContext): Promise<MediaStream> => {
    const stream = await navigator.mediaDevices.getUserMedia(MICROPHONE)
    analyser.current = output.createAnalyser()
    output.createMediaStreamSource(stream).connect(analyser.current)
    return stream
  }, [])

  const unlock = useCallback(async (withMicrophone: boolean): Promise<void> => {
    context.current ??= new AudioContext()
    const output = context.current
    await output.resume()
    setAudio({ context: output, stream: withMicrophone ? await listen(output).catch(() => null) : null })
  }, [listen])

  /** For someone who began by typing, or who did not allow the microphone at first. */
  const addMicrophone = useCallback(async (): Promise<void> => {
    if (audio) setAudio({ ...audio, stream: await listen(audio.context) })
  }, [audio, listen])

  /** Lets go of the microphone, so that the browser no longer shows it in use. */
  const end = useCallback((): void => {
    audio?.stream?.getTracks().forEach((track) => track.stop())
    setAudio(null)
  }, [audio])

  return { audio, analyser, unlock, addMicrophone, end }
}
