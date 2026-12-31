const HEADER_BYTES = 44
const SAMPLE_BYTES = 2
const MAX_SAMPLE = 0x7fff

/** Wraps mono samples in the smallest valid WAV file. */
export const toWav = (samples: Float32Array, sampleRate: number): ArrayBuffer => {
  const size = samples.length * SAMPLE_BYTES
  const view = new DataView(new ArrayBuffer(HEADER_BYTES + size))
  const text = (offset: number, value: string): void => [...value].forEach((letter, index) => view.setUint8(offset + index, letter.charCodeAt(0)))
  text(0, 'RIFF')
  view.setUint32(4, HEADER_BYTES - 8 + size, true)
  text(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * SAMPLE_BYTES, true)
  view.setUint16(32, SAMPLE_BYTES, true)
  view.setUint16(34, SAMPLE_BYTES * 8, true)
  text(36, 'data')
  view.setUint32(40, size, true)
  samples.forEach((sample, index) => view.setInt16(HEADER_BYTES + index * SAMPLE_BYTES, Math.max(-1, Math.min(1, sample)) * MAX_SAMPLE, true))
  return view.buffer
}
