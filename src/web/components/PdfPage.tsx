import { memo, useEffect, useRef } from 'react'
import { PAPER } from '../layout/constants.ts'
import { loadPage } from '../lib/pdf.ts'

type Props = { url: string; scale: number }

/** Redraws after a move has settled, so that paper stays sharp without redrawing on every frame. */
const SETTLE_MS = 420

export const PdfPage = memo(({ url, scale }: Props) => {
  const canvas = useRef<HTMLCanvasElement>(null)
  const drawn = useRef<string | null>(null)

  useEffect(() => {
    let cancelled = false
    const draw = async (): Promise<void> => {
      const page = await loadPage(url)
      const target = canvas.current
      if (cancelled || !target) return
      const viewport = page.getViewport({ scale: scale * window.devicePixelRatio })
      const buffer = document.createElement('canvas')
      buffer.width = Math.round(viewport.width)
      buffer.height = Math.round(viewport.height)
      await page.render({ canvas: buffer, viewport }).promise
      if (cancelled) return
      target.width = buffer.width
      target.height = buffer.height
      target.getContext('2d')?.drawImage(buffer, 0, 0)
      drawn.current = url
    }
    const timer = window.setTimeout(() => {
      draw().catch((error: unknown) => console.warn(`${url} was not drawn:`, error))
    }, drawn.current === url ? SETTLE_MS : 0)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [scale, url])

  return <canvas ref={canvas} aria-hidden="true" className="absolute inset-0" style={{ width: PAPER.width, height: PAPER.height }} />
})
