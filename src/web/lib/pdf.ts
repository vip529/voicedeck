import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy, type PDFPageProxy } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

GlobalWorkerOptions.workerSrc = workerUrl

const files = new Map<string, Promise<PDFDocumentProxy>>()
const pages = new Map<string, Promise<PDFPageProxy>>()

/** The samples are one page long, and so are the forms this is built for. */
const FIRST_PAGE = 1

const loadFile = (url: string): Promise<PDFDocumentProxy> => {
  const known = files.get(url) ?? getDocument({ url }).promise
  files.set(url, known)
  return known
}

/** The title the PDF gives itself, or nothing. */
export const loadTitle = async (url: string): Promise<string> => {
  const { info } = await (await loadFile(url)).getMetadata()
  return 'Title' in info && typeof info.Title === 'string' ? info.Title : ''
}

export const loadPage = (url: string): Promise<PDFPageProxy> => {
  const known = pages.get(url) ?? loadFile(url).then((document) => document.getPage(FIRST_PAGE))
  pages.set(url, known)
  return known
}
