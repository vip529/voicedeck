import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { viteStaticCopy } from 'vite-plugin-static-copy'
import { VOICE_ASSETS } from './src/shared/constants/api.ts'

const VOICE_FILES = [
  'node_modules/@ricky0123/vad-web/dist/vad.worklet.bundle.min.js',
  'node_modules/@ricky0123/vad-web/dist/silero_vad_v5.onnx',
  'node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs',
  'node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm',
]
const root = import.meta.dirname
const dest = VOICE_ASSETS.replaceAll('/', '')

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, root, '')
  return {
    root: 'src/web',
    envDir: root,
    plugins: [
      react(), tailwindcss(),
      viteStaticCopy({ targets: VOICE_FILES.map((file) => ({ src: `${root}/${file}`, dest, rename: { stripBase: true } })) }),
    ],
    build: { outDir: `${root}/dist`, emptyOutDir: true, chunkSizeWarningLimit: 2_000 },
    server: { proxy: { '/api': env.CONDUCTOR_URL ?? 'http://localhost:8080' } },
  }
})
