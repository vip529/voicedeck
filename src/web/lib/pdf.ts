import { getDocument, GlobalWorkerOptions, type PDFPageProxy } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

GlobalWorkerOptions.workerSrc = workerUrl

const pages = new Map<string, Promise<PDFPageProxy>>()

/** The samples are one page long, and so are the forms this is built for. */
const FIRST_PAGE = 1

export const loadPage = (url: string): Promise<PDFPageProxy> => {
  const known = pages.get(url) ?? getDocument({ url }).promise.then((document) => document.getPage(FIRST_PAGE))
  pages.set(url, known)
  return known
}
