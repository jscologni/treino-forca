// Figurinha da meta do ano (ex.: 5/15) em PNG SEM fundo, para colar na foto do treino e postar.
// Desenhada em canvas com as cores do app; contorno escuro em tudo para aparecer em qualquer foto.

export type EstiloFigurinha = 'blocos' | 'anel' | 'selo'

const VOLT = '#d7ff3a'
const BRANCO = '#ffffff'
const CONTORNO = '#111214'
const FONTE = '"Barlow Condensed", "Arial Narrow", sans-serif'

async function fontes() {
  try { await Promise.all([document.fonts.load(`800 100px ${FONTE}`), document.fonts.load(`700 100px ${FONTE}`)]) } catch { /* usa a reserva */ }
}

/** Texto com contorno (o contorno vai por baixo do preenchimento). */
function texto(g: CanvasRenderingContext2D, t: string, x: number, y: number, tam: number, cor: string, peso = 800, contorno = tam * 0.09) {
  g.font = `${peso} ${tam}px ${FONTE}`
  g.lineJoin = 'round'
  g.lineWidth = contorno
  g.strokeStyle = CONTORNO
  g.strokeText(t, x, y)
  g.fillStyle = cor
  g.fillText(t, x, y)
}

/** "5" em volt + "/15" em branco, centrados juntos em x. */
function placar(g: CanvasRenderingContext2D, feitos: number, meta: number, cx: number, y: number, tam: number) {
  const a = String(feitos), b = `/${meta}`
  g.font = `800 ${tam}px ${FONTE}`
  const wa = g.measureText(a).width
  g.font = `800 ${tam * 0.62}px ${FONTE}`
  const wb = g.measureText(b).width
  const x0 = cx - (wa + wb) / 2
  g.textAlign = 'left'
  texto(g, a, x0, y, tam, VOLT)
  texto(g, b, x0 + wa, y, tam * 0.62, BRANCO)
  g.textAlign = 'center'
}

function blocos(g: CanvasRenderingContext2D, feitos: number, meta: number) {
  const W = 1000
  g.canvas.width = W
  g.canvas.height = 600
  g.textAlign = 'center'
  g.textBaseline = 'alphabetic'
  g.save()
  g.transform(1, 0, -0.16, 1, 50, 0) // inclinado, jeito esportivo
  texto(g, `META ${new Date().getFullYear()}`, W / 2, 110, 84, BRANCO, 700)
  placar(g, feitos, meta, W / 2, 380, 300)
  // sequência: um bloco por treino da meta (com meta grande, vira uma barra)
  const x0 = 90, larg = W - 180, y = 440, alt = 56
  if (meta <= 40) {
    const vao = meta > 20 ? 6 : 10
    const w = (larg - vao * (meta - 1)) / meta
    for (let i = 0; i < meta; i++) {
      const x = x0 + i * (w + vao)
      g.lineWidth = 8
      g.strokeStyle = CONTORNO
      g.strokeRect(x, y, w, alt)
      g.fillStyle = i < feitos ? VOLT : 'rgba(255,255,255,.38)'
      g.fillRect(x, y, w, alt)
    }
  } else {
    g.lineWidth = 8
    g.strokeStyle = CONTORNO
    g.strokeRect(x0, y, larg, alt)
    g.fillStyle = 'rgba(255,255,255,.38)'
    g.fillRect(x0, y, larg, alt)
    g.fillStyle = VOLT
    g.fillRect(x0, y, larg * Math.min(1, feitos / meta), alt)
  }
  g.restore()
}

function anel(g: CanvasRenderingContext2D, feitos: number, meta: number) {
  const S = 820, c = S / 2, r = 330
  g.canvas.width = S
  g.canvas.height = S
  g.textAlign = 'center'
  const fr = Math.min(1, feitos / meta)
  g.lineCap = 'round'
  g.beginPath(); g.arc(c, c, r, 0, Math.PI * 2)
  g.lineWidth = 74; g.strokeStyle = CONTORNO; g.stroke()
  g.lineWidth = 58; g.strokeStyle = 'rgba(255,255,255,.38)'; g.stroke()
  if (fr > 0) {
    g.beginPath(); g.arc(c, c, r, -Math.PI / 2, -Math.PI / 2 + fr * Math.PI * 2)
    g.lineWidth = 58; g.strokeStyle = VOLT; g.stroke()
  }
  texto(g, 'META', c, 250, 76, BRANCO, 700)
  placar(g, feitos, meta, c, 500, 270)
  texto(g, String(new Date().getFullYear()), c, 600, 76, BRANCO, 700)
}

function selo(g: CanvasRenderingContext2D, feitos: number, meta: number) {
  const W = 1000
  g.canvas.width = W
  g.canvas.height = 420
  g.textAlign = 'center'
  g.save()
  g.transform(1, 0, -0.16, 1, 40, 0)
  placar(g, feitos, meta, W / 2, 250, 260)
  const falta = meta - feitos
  texto(g, falta > 0 ? `TREINOS · FALTAM ${falta}` : 'META BATIDA', W / 2, 360, 92, VOLT, 800)
  g.restore()
}

/** Desenha a figurinha e devolve o PNG (fundo transparente). */
export async function gerarFigurinha(estilo: EstiloFigurinha, feitos: number, meta: number): Promise<Blob> {
  await fontes()
  const c = document.createElement('canvas')
  const g = c.getContext('2d')!
  if (estilo === 'anel') anel(g, feitos, meta)
  else if (estilo === 'selo') selo(g, feitos, meta)
  else blocos(g, feitos, meta)
  return await new Promise<Blob>((ok, falha) => c.toBlob((b) => (b ? ok(b) : falha(new Error('Não deu para gerar a imagem.'))), 'image/png'))
}
