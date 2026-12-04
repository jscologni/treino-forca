// Sinais sintéticos: placa de pesos (translação vertical) e coxa no bolso (rotação).
import assert from 'node:assert/strict'
import { Contador } from '../src/lib/contador.ts'

const G = 9.81
let semente = 7
let NIVEL = 0.08
const ruido = (n = NIVEL) => { semente = (semente * 16807) % 2147483647; return ((semente / 2147483647) - 0.5) * 2 * n }

/** Roda `seg` segundos a 50 Hz com aceleração dada por f(t) e devolve o contador. */
function rodar(partes: [number, (t: number) => number[]][], hz = 50, c = new Contador()) {
  let t0 = 0
  const eventos: string[] = []
  for (const [seg, f] of partes) {
    for (let i = 0; i < seg * hz; i++) {
      const t = t0 + (i * 1000) / hz
      const [x, y, z] = f(t / 1000 - t0 / 1000)
      const ev = c.push(t, x + ruido(), y + ruido(), z + ruido())
      if (ev) eventos.push(ev)
    }
    t0 += seg * 1000
  }
  return { c, eventos }
}

const parado = (g = [0, 0, G]) => () => g
const sacudir = () => [ruido(6), ruido(6), G + ruido(6)] // pegando/apoiando o celular

// placa de pesos: sobe 40 cm e desce, cada rep em T segundos (deitado na placa, z = vertical)
function placa(reps: number, T: number, desloc = 0.4) {
  const w = (2 * Math.PI) / T
  return [reps * T, (t: number) => [0.05 * Math.sin(t), 0.03 * Math.cos(0.7 * t), G + (desloc / 2) * w * w * Math.cos(w * t)]] as [number, (t: number) => number[]]
}
// coxa no bolso: no agachamento a coxa gira de vertical (0°) a ~horizontal (80°)
function coxa(reps: number, T: number) {
  return [reps * T, (t: number) => { const th = 1.4 * (1 - Math.cos((2 * Math.PI * t) / T)) / 2; return [G * Math.sin(th), 0.3, G * Math.cos(th)] }] as [number, (t: number) => number[]]
}

// extensora com pausa de 1 s lá em cima (pico de contração) em cada rep
function comPausa(reps: number, T: number, pausa: number) {
  const w = (2 * Math.PI) / T, ciclo = T + pausa
  return [reps * ciclo, (t: number) => {
    const u = t % ciclo, sobe = u < T / 2 ? u : u < T / 2 + pausa ? -1 : u - pausa
    return [0, 0, G + (sobe < 0 ? 0 : 0.2 * w * w * Math.cos(w * sobe))]
  }] as [number, (t: number) => number[]]
}

const casos = [['extensora 12×2,5s', placa(12, 2.5)], ['leg press 10×3s', placa(10, 3, 0.5)], ['panturrilha 15×1,5s', placa(15, 1.5, 0.08)],
  ['extensora c/ pausa 8×2s', comPausa(8, 2, 1)], ['agachamento bolso 8×3s', coxa(8, 3)], ['afundo bolso 10×2s', coxa(10, 2)]] as const
for (const [hz, nivel] of [[50, 0.08], [25, 0.08], [100, 0.12], [60, 0.04]]) {
  NIVEL = nivel
  for (const [nome, rep] of casos) {
    const n = Number(nome.match(/(\d+)×/)![1])
    const { c, eventos } = rodar([[2, sacudir], [2, parado()], rep, [5, parado()], [2, sacudir]], hz)
    const tag = `${nome} @${hz}Hz ruído ${nivel}`
    assert.equal(c.reps, n, `${tag}: contou ${c.reps}`)
    assert.equal(eventos[0], 'pronto', tag)
    assert.equal(eventos.filter((e) => e === 'rep').length, n, `${tag}: bipes`)
    assert.equal(eventos.at(-1), 'fim', tag)
  }
  console.log(`  ${hz} Hz, ruído ${nivel}: ${casos.length} exercícios ✓`)
}

// mexer no celular antes dele ficar parado não conta nada
assert.equal(rodar([[4, sacudir]]).c.reps, 0)
console.log('contador ok')
