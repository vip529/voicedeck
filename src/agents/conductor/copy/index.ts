import type { Language } from '../../../shared/contracts/session.ts'
import { en } from './en.ts'
import { hi } from './hi.ts'
import type { Copy } from './types.ts'

export type { Copy } from './types.ts'
export const COPY: Record<Language, Copy> = { en, hi }
