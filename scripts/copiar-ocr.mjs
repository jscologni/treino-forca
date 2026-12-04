// Copia o leitor de texto (Tesseract) e o português para public/ocr, para o app servir tudo
// do próprio site (sem CDN de terceiros e funcionando offline depois da 1ª vez).
// Roda sozinho antes do dev e do build (predev/prebuild). A pasta fica fora do git.
import { copyFileSync, existsSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..')
const nm = join(raiz, 'node_modules')
const destino = join(raiz, 'public', 'ocr')
mkdirSync(destino, { recursive: true })

const arquivos = [
  ['tesseract.js/dist/worker.min.js', 'worker.min.js'],
  // só as variantes LSTM (o app usa oem 1); o worker escolhe a melhor que o celular suporta
  ['tesseract.js-core/tesseract-core-lstm.wasm.js', 'tesseract-core-lstm.wasm.js'],
  ['tesseract.js-core/tesseract-core-simd-lstm.wasm.js', 'tesseract-core-simd-lstm.wasm.js'],
  ['tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js', 'tesseract-core-relaxedsimd-lstm.wasm.js'],
  // português "best_int": mais preciso e menor (1,4 MB) que o padrão
  ['@tesseract.js-data/por/4.0.0_best_int/por.traineddata.gz', 'por.traineddata.gz'],
]
for (const [de, para] of arquivos) {
  const origem = join(nm, de)
  if (!existsSync(origem)) throw new Error(`Falta ${de}: rode npm install`)
  copyFileSync(origem, join(destino, para))
}
console.log(`leitor de prints copiado para public/ocr (${arquivos.length} arquivos)`)
