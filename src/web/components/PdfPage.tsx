import type { PDFPageProxy } from 'pdfjs-dist'
import { memo, useEffect, useRef, useState } from 'react'
import { PAPER } from '../layout/constants.ts'
import { loadPages } from '../lib/pdf.ts'

/** `all` lays every page under the one before. Otherwise only the first one is drawn. */
type Props = { url: string; scale: number; all?: boolean }

/** Redraws after a move has settled, so that paper stays sharp without redrawing on every frame. */
const SETTLE_MS = 420

const Page = ({ page, scale }: { page: PDFPageProxy; scale: number }) => {
  const canvas = useRef<HTMLCanvasElement>(null)
  const drawn = useRef<PDFPageProxy | null>(null)
  const size = page.getViewport({ scale: 1 })
  const fit = PAPER.width / size.width

  useEffect(() => {
    let cancelled = false
    const draw = async (): Promise<void> => {
      const viewport = page.getViewport({ scale: fit * scale * window.devicePixelRatio })
      const buffer = document.createElement('canvas')
      buffer.width = Math.round(viewport.width)
      buffer.height = Math.round(viewport.height)
      await page.render({ canvas: buffer, viewport }).promise
      const target = canvas.current
      if (cancelled || !target) return
      target.width = buffer.width
      target.height = buffer.height
      target.getContext('2d')?.drawImage(buffer, 0, 0)
      drawn.current = page
    }
    const timer = window.setTimeout(() => {
      draw().catch((error: unknown) => console.warn('A page was not drawn:', error))
    }, drawn.current === page ? SETTLE_MS : 0)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [fit, page, scale])

  return <canvas ref={canvas} className="block" style={{ width: PAPER.width, height: size.height * fit }} />
}

export const PdfPage = memo(({ url, scale, all = false }: Props) => {
  const [loaded, setLoaded] = useState<{ url: string; pages: PDFPageProxy[] } | null>(null)

  useEffect(() => {
    let cancelled = false
    loadPages(url)
      .then((pages) => { if (!cancelled) setLoaded({ url, pages }) })
      .catch((error: unknown) => console.warn(`${url} was not opened:`, error))
    return () => { cancelled = true }
  }, [url])

  const pages = loaded?.pages ?? []
  return (
    <div aria-hidden="true" className="absolute inset-x-0 top-0">
      {(all ? pages : pages.slice(0, 1)).map((page) => <Page key={page.pageNumber} page={page} scale={scale} />)}
    </div>
  )
})
