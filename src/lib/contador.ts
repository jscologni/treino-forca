// Contador de repetições pelo acelerômetro (celular na placa de pesos, no bolso ou na perna).
//
// Ideia (a mesma do app do relógio, em watch/source/Contador.mc):
// 1. suaviza o sinal (passa-baixa ~3 Hz) e tira a média lenta;
// 2. descobre o tipo de movimento:
//    - GIRO (celular no bolso: a coxa gira no agachamento): a força total fica igual e só muda
//      a direção da gravidade → usa a própria aceleração, que já se comporta como posição;
//    - SOBE-E-DESCE (celular na placa de pesos): a direção fica igual e muda a força
//      → integra (≈ velocidade), senão o tranco do começo e do fim viram rep a mais;
// 3. acha o eixo em que o sinal mais varia (componente principal dos últimos 3 s), então
//    tanto faz como o celular está apoiado;
// 4. conta "meias-voltas" com histerese (precisa cruzar +limiar e −limiar alternando);
//    cada repetição tem duas (ida e volta) e a rep já conta na primeira metade.
// Antes de contar espera o celular ficar parado (você acabou de apoiar o aparelho) e,
// depois da última rep, para sozinho quando tudo fica quieto (pegar o celular não conta).

export type Fase = 'apoiar' | 'contando' | 'fim'
export type Evento = 'pronto' | 'rep' | 'fim' | null
type Amostra = { t: number; a: number[]; v: number[]; m: number }
/** Um contador de meias-voltas para um tipo de sinal. Os dois rodam juntos; vale o do modo detectado. */
type Canal = { campo: 'a' | 'v'; min: number; eixo: number[]; lado: number; meias: number; ultima: number; meio: number; lim: number }

const dot = (u: number[], v: number[]) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2]

export class Contador {
  fase: Fase = 'apoiar'
  giro = false
  private decidido = false // só mostra reps depois de saber se é giro ou sobe-e-desce
  private travado = false // depois de ~2 reps o modo não muda mais (senão a contagem pula de canal)
  extra = 0
  limiarMin: number
  esperaFim: number
  private lp = [0, 0, 0]
  private vel = [0, 0, 0]
  private media: number[] | null = null
  private buf: Amostra[] = []
  private canais: Canal[]
  private t = -1
  private quietoDesde = 0
  private ref: number[] | null = null
  private n = 0

  constructor(limiarMin = 0.05, esperaFim = 3500) {
    this.limiarMin = limiarMin
    this.esperaFim = esperaFim
    this.canais = [this.canal('v', limiarMin), this.canal('a', 0.5)]
  }
  private canal = (campo: 'a' | 'v', min: number): Canal => ({ campo, min, eixo: [0, 0, 1], lado: 0, meias: 0, ultima: -1, meio: 0, lim: Infinity })
  private get ativo() { return this.canais[this.giro ? 1 : 0] }
  get meias() { return this.ativo.meias }
  private get base() { return this.decidido ? Math.ceil(this.meias / 2) : 0 }
  get reps() { return Math.max(0, this.base + this.extra) }

  /** Uma amostra: tempo em ms e aceleração com gravidade em m/s². */
  push(t: number, x: number, y: number, z: number): Evento {
    const dt = this.t < 0 ? 0.016 : Math.min(0.2, Math.max(0.001, (t - this.t) / 1000))
    this.t = t
    if (!this.media) { this.media = [x, y, z]; this.lp = [x, y, z] }
    const al = dt / (0.053 + dt), am = dt / (3 + dt), fuga = 1 - dt / 2
    const raw = [x, y, z], a = [0, 0, 0]
    for (let i = 0; i < 3; i++) {
      this.lp[i] += al * (raw[i] - this.lp[i])
      this.media[i] += am * (this.lp[i] - this.media[i])
      a[i] = this.lp[i] - this.media[i]
      this.vel[i] = (this.vel[i] + a[i] * dt) * fuga
    }
    this.buf.push({ t, a, v: [...this.vel], m: Math.hypot(this.lp[0], this.lp[1], this.lp[2]) })
    while (this.buf[0].t < t - 3000) this.buf.shift()
    this.n++

    // parado = o sinal suavizado não saiu de perto de onde assentou
    // (a referência acompanha devagar, para o chiado do sensor não parecer movimento)
    if (!this.ref || Math.hypot(this.lp[0] - this.ref[0], this.lp[1] - this.ref[1], this.lp[2] - this.ref[2]) > 0.25) { this.ref = [...this.lp]; this.quietoDesde = t }
    else for (let i = 0; i < 3; i++) this.ref[i] += (dt / (0.5 + dt)) * (this.lp[i] - this.ref[i])
    const quieto = t - this.quietoDesde

    if (this.fase === 'apoiar') {
      if (quieto < 1200) return null
      this.fase = 'contando'
      this.media = [...this.lp]
      this.vel = [0, 0, 0]
      this.buf = []
      this.canais = [this.canal('v', this.limiarMin), this.canal('a', 0.5)]
      this.decidido = false
      this.travado = false
      return 'pronto'
    }
    if (this.fase === 'fim') return null

    const antes = this.reps
    if (quieto < 700) for (const c of this.canais) this.meiaVolta(c, t) // parado não conta (só a média se ajustando)
    if (this.n % 5 === 0) { this.analisar(); for (const c of this.canais) this.faixa(c) }
    if (this.reps > antes) return 'rep'
    if (this.decidido && this.meias > 0 && quieto > this.esperaFim) {
      this.fase = 'fim'
      return 'fim'
    }
    return null
  }

  /** Ajuste manual (±1 rep). */
  ajustar(d: number) { this.extra = Math.max(-this.base, this.extra + d) }

  /** Meio e limiar do canal pela janela de 3 s (recalculado a cada 5 amostras). */
  private faixa(c: Canal) {
    if (this.buf.length < 2) return
    let lo = Infinity, hi = -Infinity
    for (const s of this.buf) { const v = dot(s[c.campo], c.eixo); lo = Math.min(lo, v); hi = Math.max(hi, v) }
    // velocidade já gira em torno de zero; no giro, a média lenta demora a assentar e o
    // limiar fica em volta do meio da janela
    c.meio = c.campo === 'a' ? (hi + lo) / 2 : 0
    c.lim = Math.max(c.min, 0.35 * (c.campo === 'a' ? (hi - lo) / 2 : Math.max(hi, -lo)))
  }

  private meiaVolta(c: Canal, t: number) {
    if (!this.buf.length) return
    const p = dot(this.buf.at(-1)![c.campo], c.eixo) - c.meio
    const novo = p > c.lim ? 1 : p < -c.lim ? -1 : 0
    if (novo !== 0 && novo !== c.lado && t - c.ultima > 300) { c.meias++; c.lado = novo; c.ultima = t }
  }

  private analisar() {
    if (this.buf.length < 15) return
    // giro x sobe-e-desce: quanto a força total varia perto de quanto o sinal varia
    const eA = this.principal((s) => s.a, this.canais[1].eixo)
    let mm = 0, m2 = 0, pa = 0
    for (const s of this.buf) { mm += s.m; m2 += s.m * s.m; pa += dot(s.a, eA) ** 2 }
    const k = this.buf.length
    const dpMag = Math.sqrt(Math.max(0, m2 / k - (mm / k) ** 2)), dpA = Math.sqrt(pa / k)
    if (dpA > 0.3 && !this.travado) { this.giro = dpMag < 0.4 * dpA; this.decidido = true }
    if (this.decidido && this.meias >= 4) this.travado = true
    for (const c of this.canais) {
      let e = c.campo === 'a' ? eA : this.principal((x) => x.v, c.eixo)
      if (dot(e, c.eixo) < 0) e = e.map((x) => -x)
      c.eixo = e
    }
  }

  /** Direção de maior variação (iteração de potência na covariância 3×3). */
  private principal(f: (s: Amostra) => number[], ini: number[]) {
    const c = [0, 0, 0, 0, 0, 0] // xx xy xz yy yz zz
    for (const s of this.buf) { const v = f(s); c[0] += v[0] * v[0]; c[1] += v[0] * v[1]; c[2] += v[0] * v[2]; c[3] += v[1] * v[1]; c[4] += v[1] * v[2]; c[5] += v[2] * v[2] }
    let e = [...ini]
    for (let i = 0; i < 10; i++) {
      const n = [c[0] * e[0] + c[1] * e[1] + c[2] * e[2], c[1] * e[0] + c[3] * e[1] + c[4] * e[2], c[2] * e[0] + c[4] * e[1] + c[5] * e[2]]
      const m = Math.hypot(n[0], n[1], n[2])
      if (m < 1e-12) return ini
      e = n.map((x) => x / m)
    }
    return e
  }
}
