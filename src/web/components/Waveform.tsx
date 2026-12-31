import { type RefObject, useEffect, useRef } from 'react'

type Props = { analyser: RefObject<AnalyserNode | null>; live: boolean; color: string }

const SIZE = { width: 104, height: 28 } as const
const BARS = 21
const BAR = 2
const REST = 0.09
const EASING = 0.3
/** Speech has little energy in the upper half of the spectrum. */
const USED_SPECTRUM = 0.45

export const Waveform = ({ analyser, live, color }: Props) => {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const target = canvas.current
    const context = target?.getContext('2d')
    if (!target || !context) return
    const ratio = window.devicePixelRatio
    target.width = SIZE.width * ratio
    target.height = SIZE.height * ratio
    context.scale(ratio, ratio)
    context.fillStyle = getComputedStyle(target).color
    const heights = new Array<number>(BARS).fill(REST)
    let frame = 0
    const draw = (): void => {
      const node = live ? analyser.current : null
      const spectrum = new Uint8Array(node?.frequencyBinCount ?? 0)
      node?.getByteFrequencyData(spectrum)
      context.clearRect(0, 0, SIZE.width, SIZE.height)
      heights.forEach((height, index) => {
        const middle = Math.abs(index - (BARS - 1) / 2) / ((BARS - 1) / 2)
        const level = (spectrum[Math.floor(middle * spectrum.length * USED_SPECTRUM)] ?? 0) / 255
        const next = height + (Math.max(REST, level) - height) * EASING
        heights[index] = next
        const tall = next * SIZE.height
        context.beginPath()
        context.roundRect(index * ((SIZE.width - BAR) / (BARS - 1)), (SIZE.height - tall) / 2, BAR, tall, BAR / 2)
        context.fill()
      })
      frame = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(frame)
  }, [analyser, live, color])

  return <canvas ref={canvas} aria-hidden="true" className={`${color} transition-colors`} style={SIZE} />
}
