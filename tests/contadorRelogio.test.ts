// Contador do RELÓGIO (cópia em tests/contadorRelogio.ts) com sinais simulados de pulso a 25 Hz.
import assert from 'node:assert/strict'
import { ContadorRelogio } from './contadorRelogio.ts'

const G = 9.81
let semente = 11
const sorte = () => { semente = (semente * 16807) % 2147483647; return semente / 2147483647 }
const ruido = (n = 0.1) => (sorte() - 0.5) * 2 * n
type Sinal = [number, (t: number) => number[]]

/** Roda as partes a 25 Hz. `botoes`: instantes (s) em que UP é apertado (+1). */
function rodar(partes: Sinal[], botoes: number[] = []) {
  const c = new ContadorRelogio()
  let t0 = 0
  const fila = [...botoes].sort((a, b) => a - b)
  for (const [seg, f] of partes) {
    for (let i = 0; i < seg * 25; i++) {
      const tt = t0 + i / 25
      while (fila.length && fila[0] <= tt) { fila.shift(); c.ajustar(1); c.botao() }
      const [x, y, z] = f(i / 25)
      c.push(x + ruido(), y + ruido(), z + ruido())
    }
    t0 += seg
  }
  return c.reps()
}

const parado = (): Sinal => [1.5, () => [0.5, 0.3, G]]
// giro do antebraço/braço (rosca, elevação lateral, tríceps): a gravidade gira no relógio
const giro = (reps: number, T: number, amp: number, eixo: 'x' | 'y' = 'x'): Sinal => [reps * T, (t) => {
  const th = (amp * (1 - Math.cos((2 * Math.PI * t) / T))) / 2
  return eixo === 'x' ? [G * Math.sin(th), 0.3, G * Math.cos(th)] : [0.3, G * Math.sin(th), G * Math.cos(th)]
}]
// empurrar/puxar (supino, desenvolvimento, remada): o pulso sobe e desce quase sem girar
const sobe = (reps: number, T: number, d: number, inclina = 0.05): Sinal => [reps * T, (t) => {
  const w = (2 * Math.PI) / T
  const th = inclina * Math.sin(w * t)
  return [G * Math.sin(th), 0.2, G * Math.cos(th) + (d / 2) * w * w * Math.cos(w * t)]
}]
// digitando: trancos curtos dos dedos, mão indo de um lado ao outro do teclado, pequenas inclinações
function digitar(seg: number): Sinal {
  const trancos: { t: number; e: number; a: number }[] = []
  for (let t = 0; t < seg; t += 0.1 + sorte() * 0.2) trancos.push({ t, e: Math.floor(sorte() * 3), a: (sorte() - 0.5) * 5 })
  return [seg, (t) => {
    const v = [0.5 + 0.6 * Math.sin(0.7 * t) * Math.sin(2.3 * t), 0.3 + 0.4 * Math.sin(1.1 * t), G]
    v[0] += 0.8 * Math.sin(2 * Math.PI * 0.6 * t) // mão vai e volta no teclado (~3 cm)
    for (const k of trancos) if (t >= k.t && t < k.t + 0.08) v[k.e] += k.a
    return v
  }]
}
// mexer no celular, ajeitar a manga, apoiar a mão no banco: movimentos soltos, sem ritmo
const gestos = (): Sinal => [6, (t) => {
  const th = t > 1 && t < 1.7 ? 0.5 * Math.sin(((t - 1) / 0.7) * Math.PI) : t > 3.5 && t < 4.1 ? -0.4 * Math.sin(((t - 3.5) / 0.6) * Math.PI) : 0
  return [G * Math.sin(th) + 0.4, 0.3, G * Math.cos(th)]
}]

const exercicios: [string, number, Sinal][] = [
  ['rosca direta 10×2,5s', 10, giro(10, 2.5, 2.2)],
  ['rosca lenta 8×4s', 8, giro(8, 4, 2.0)],
  ['elevação lateral 12×3s', 12, giro(12, 3, 1.3, 'y')],
  ['tríceps corda 12×2s', 12, giro(12, 2, 1.0)],
  ['supino 10×2,5s', 10, sobe(10, 2.5, 0.45)],
  ['desenvolvimento lento 8×3,5s', 8, sobe(8, 3.5, 0.4)],
  ['remada 10×2,5s', 10, sobe(10, 2.5, 0.4, 0.3)],
  ['rosca com 1s parado em cima 8×2,5s', 8, [8 * 3.5, (t) => {
    const u = t % 3.5, fase = u < 1.25 ? u : u < 2.25 ? 1.25 : u - 1
    const th = (2.2 * (1 - Math.cos((2 * Math.PI * fase) / 2.5))) / 2
    return [G * Math.sin(th), 0.3, G * Math.cos(th)]
  }]],
  ['rosca rápida 12×1,6s', 12, giro(12, 1.6, 2.0)],
]
// antes e depois da série o pulso fica parado na posição de começo do exercício
const pose = (s: Sinal): Sinal => { const v = s[1](0); return [1.5, () => [v[0], v[1], Math.sqrt(G * G - v[0] * v[0] - v[1] * v[1])]] } // só a gravidade
for (const [nome, n, s] of exercicios) {
  const r = rodar([pose(s), s, pose(s)])
  assert.ok(Math.abs(r - n) <= 1, `${nome}: contou ${r}`)
  console.log(`  ${nome}: ${r}`)
}

// o que NÃO pode contar
{
  // 12 jeitos diferentes de digitar por 30 s (o contador antigo contava ~10 em cada)
  const contas: number[] = []
  for (let k = 1; k <= 12; k++) { semente = k * 7919; contas.push(rodar([digitar(30)])) }
  const soma = contas.reduce((a, b) => a + b, 0)
  assert.ok(soma <= 12 && Math.max(...contas) <= 3, `digitando: ${contas.join(',')}`)
  console.log(`  digitando 30 s (12 vezes): ${contas.join(',')}`)
}
assert.equal(rodar([parado(), gestos(), parado()]), 0, 'gestos soltos')
// UP/DOWN: o dedo no botão mexe o pulso, mas só vale o +1 do botão
assert.equal(rodar([parado(), digitar(3), [2, () => [0.5, 0.3, G]]], [3.2]), 1, 'UP parado')
{
  const tranco: Sinal = [1.2, (t) => (t < 0.15 ? [0.5 + 4, 0.3, G + 2] : t < 0.5 ? [G * Math.sin(0.15), 0.3, G * Math.cos(0.15)] : [0.5, 0.3, G])]
  const r = rodar([parado(), giro(10, 2.5, 2.2), parado(), tranco, parado()], [1.5 + 25 + 1.5 + 0.1])
  assert.equal(r, 11, `rosca 10 + UP: contou ${r}`)
}
console.log('contador do relógio ok')
