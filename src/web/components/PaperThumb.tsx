import { PAPER } from '../layout/constants.ts'
import { PdfPage } from './PdfPage.tsx'

type Props = { url: string; width: number; className?: string }

/** The first page of a file, small. */
export const PaperThumb = ({ url, width, className = '' }: Props) => {
  const scale = width / PAPER.width
  return (
    <div className={`relative shrink-0 overflow-hidden bg-sheet shadow-sheet ${className}`} style={{ width, height: PAPER.height * scale }}>
      <div className="absolute top-0 left-0 origin-top-left" style={{ width: PAPER.width, scale }}><PdfPage url={url} scale={scale} /></div>
    </div>
  )
}
