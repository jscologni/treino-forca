// Lê o texto dos prints no próprio celular (Tesseract, em português), sem internet e sem chave.
// Os arquivos do leitor ficam no próprio site (public/ocr, copiados por scripts/copiar-ocr.mjs);
// o celular baixa uma vez (~6 MB) e depois funciona offline.

export type ProgressoOcr = { etapa: 'baixando-leitor' | 'lendo-celular'; exercicios: number }

/**
 * Prepara o print para o OCR: cinza, maior (texto pequeno lê mal) e, se o app for escuro,
 * invertido (o Tesseract lê muito melhor texto escuro em fundo claro).
 */
async function preparar(arq: Blob): Promise<HTMLCanvasElement> {
  const bmp = await createImageBitmap(arq)
  const k = Math.min(2, Math.max(1, 1600 / bmp.width), 6000 / bmp.height)
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * k)
  c.height = Math.round(bmp.height * k)
  const g = c.getContext('2d', { willReadFrequently: true })!
  g.imageSmoothingQuality = 'high'
  g.drawImage(bmp, 0, 0, c.width, c.height)
  bmp.close()
  const img = g.getImageData(0, 0, c.width, c.height)
  const d = img.data
  let soma = 0
  for (let i = 0; i < d.length; i += 4) {
    const y = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]
    d[i] = y
    soma += y
  }
  const escuro = soma / (d.length / 4) < 120
  for (let i = 0; i < d.length; i += 4) {
    let y = escuro ? 255 - d[i] : d[i]
    y = Math.max(0, Math.min(255, (y - 128) * 1.5 + 128)) // mais contraste
    d[i] = d[i + 1] = d[i + 2] = y
  }
  g.putImageData(img, 0, 0)
  return c
}

/** Texto de todos os prints, na ordem. `progresso.exercicios` = % lido. */
export async function lerTextoDosPrints(arquivos: Blob[], o: { cancelar?: AbortSignal; progresso?: (p: ProgressoOcr) => void } = {}): Promise<string> {
  const avisa = o.progresso ?? (() => {})
  avisa({ etapa: 'baixando-leitor', exercicios: 0 })
  const { createWorker, OEM } = await import('tesseract.js')
  const base = new URL(`${import.meta.env.BASE_URL}ocr/`, location.href).href
  let atual = 0
  const worker = await createWorker('por', OEM.LSTM_ONLY, {
    workerPath: `${base}worker.min.js`,
    corePath: base,
    langPath: base.replace(/\/$/, ''), // o Tesseract junta com "/por.traineddata.gz"
    gzip: true,
    workerBlobURL: false,
    logger: (m: { status: string; progress: number }) => {
      if (m.status === 'recognizing text') avisa({ etapa: 'lendo-celular', exercicios: Math.round(((atual + m.progress) / arquivos.length) * 100) })
    },
  })
  const parar = () => { void worker.terminate() }
  o.cancelar?.addEventListener('abort', parar)
  try {
    const textos: string[] = []
    for (atual = 0; atual < arquivos.length; atual++) {
      if (o.cancelar?.aborted) throw new DOMException('cancelado', 'AbortError')
      avisa({ etapa: 'lendo-celular', exercicios: Math.round((atual / arquivos.length) * 100) })
      const r = await worker.recognize(await preparar(arquivos[atual]))
      textos.push(r.data.text)
    }
    return textos.join('\n')
  } finally {
    o.cancelar?.removeEventListener('abort', parar)
    if (!o.cancelar?.aborted) await worker.terminate()
  }
}
