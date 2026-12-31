import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy, type PDFPageProxy } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

GlobalWorkerOptions.workerSrc = workerUrl

const files = new Map<string, Promise<PDFDocumentProxy>>()
const pages = new Map<string, Promise<PDFPageProxy[]>>()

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

export const loadPages = (url: string): Promise<PDFPageProxy[]> => {
  const known = pages.get(url) ?? loadFile(url).then((document) =>
    Promise.all(Array.from({ length: document.numPages }, (_, index) => document.getPage(index + 1))))
  pages.set(url, known)
  return known
}
