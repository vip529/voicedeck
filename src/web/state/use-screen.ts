import { useEffect, useState } from 'react'
import type { Size } from '../lib/types.ts'

const measure = (): Size => ({ width: window.innerWidth, height: window.innerHeight })

export const useScreen = (): Size => {
  const [size, setSize] = useState(measure)
  useEffect(() => {
    const update = (): void => setSize(measure())
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])
  return size
}
