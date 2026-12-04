// Cópia fiel de watch/source/Contador.mc em TypeScript, só para testar com sinais simulados.
// Mudou um, mude o outro (os nomes e números são os mesmos).
export class ContadorRelogio {
  static N = 75 // janela de 3 s
  static DT = 0.04 // 25 Hz
  static IGNORAR = 15 // 0,6 s depois do START
  static AL = 0.04 / (0.106 + 0.04) // passa-baixa ~1,5 Hz (rep dura ≥ 0,8 s; digitar e tremer ficam de fora)
  static AM = 0.04 / (3.0 + 0.04)
  static FUGA = 1.0 - 0.04 / 2.0
  static AREF = 0.04 / (0.5 + 0.04)
  static MIN_VEL = 0.25 // m/s: abaixo disso não é repetição (supino lento ≈ 0,35; mão balançando no teclado ≈ 0,1–0,3)
  static MIN_GIRO = 2.0 // m/s²: ~12° de giro do pulso
  static INTERVALO = 400 // ms mínimos entre meias-voltas (rep ≥ 0,8 s)
  static PAUSA_BOTAO = 1500 // ms sem contar depois de UP/DOWN
  static ANULA_BOTAO = 700 // rep contada até esse tempo antes do botão = foi o dedo indo no botão
  static RITMO = 3200 // ms: meia-volta depois de uma pausa maior que isso começa uma sequência nova
  static SEQ_MIN = 4 // meias-voltas seguidas (2 reps) para a sequência valer

  giro = false
  extra = 0
  iniciado = false
  lp = [0, 0, 0]
  media = [0, 0, 0]
  vel = [0, 0, 0]
  ref = [0, 0, 0]
  bufA = new Array<number>(75 * 3).fill(0)
  bufV = new Array<number>(75 * 3).fill(0)
  bufM = new Array<number>(75).fill(0)
  eixos = [[0, 0, 1], [0, 0, 1]]
  lados = [0, 0]
  meias = [0, 0]
  seq = [0, 0] // meias-voltas da sequência atual
  validas = [0, 0] // meias-voltas de sequências que valeram
  intervalo = [0, 0] // ms entre as duas últimas meias-voltas
  ultimas = [-1000, -1000]
  meios = [0, 0]
  lims = [1e9, 1e9]
  cab = 0
  cont = 0
  n = 0
  t = 0
  decidido = false
  travado = false
  quietoDesde = 0
  pausaAte = 0
  ultimaRep = -10000

  constructor() { this.reiniciar() }

  reiniciar() {
    this.iniciado = false
    this.vel = [0, 0, 0]
    for (let c = 0; c < 2; c++) {
      this.eixos[c] = [0, 0, 1]; this.lados[c] = 0; this.meias[c] = 0; this.seq[c] = 0; this.validas[c] = 0; this.intervalo[c] = 0; this.ultimas[c] = -1000; this.meios[c] = 0; this.lims[c] = 1e9
    }
    this.cab = 0; this.cont = 0; this.n = 0; this.t = 0
    this.decidido = false; this.travado = false; this.giro = false; this.extra = 0; this.quietoDesde = 0
    this.pausaAte = 0; this.ultimaRep = -10000
  }

  /** Reps pelo sensor: só valem movimentos em ritmo (2 reps seguidas); um movimento solto não conta. */
  base() {
    const m = this.validas[this.giro ? 1 : 0]
    return this.decidido ? Math.floor((m + 1) / 2) : 0
  }

  reps() {
    const r = this.base() + this.extra
    return r < 0 ? 0 : r
  }

  ajustar(d: number) {
    this.extra += d
    if (this.base() + this.extra < 0) this.extra = -this.base()
  }

  /** Voltando da pausa: o tranco de apertar START não pode virar rep (as reps feitas ficam). */
  ignorar() {
    this.pausaAte = this.t + ContadorRelogio.PAUSA_BOTAO
    this.lados = [0, 0]
  }

  /** UP/DOWN apertado: o dedo no botão mexe o pulso. Desfaz a rep que isso acabou de contar e
   *  fica um tempo sem contar. */
  botao() {
    if (this.t - this.ultimaRep < ContadorRelogio.ANULA_BOTAO && this.reps() > 0) this.extra -= 1
    this.pausaAte = this.t + ContadorRelogio.PAUSA_BOTAO
    this.ultimaRep = -10000
  }

  push(x: number, y: number, z: number): boolean {
    const C = ContadorRelogio
    this.t += 40
    this.n += 1
    if (!this.iniciado) {
      this.iniciado = true
      this.lp = [x, y, z]; this.media = [x, y, z]; this.ref = [x, y, z]
    }
    this.lp[0] += C.AL * (x - this.lp[0])
    this.lp[1] += C.AL * (y - this.lp[1])
    this.lp[2] += C.AL * (z - this.lp[2])
    const k = this.cab * 3
    for (let i = 0; i < 3; i++) {
      this.media[i] += C.AM * (this.lp[i] - this.media[i])
      const a = this.lp[i] - this.media[i]
      this.vel[i] = (this.vel[i] + a * C.DT) * C.FUGA
      this.bufA[k + i] = a
      this.bufV[k + i] = this.vel[i]
    }
    this.bufM[this.cab] = Math.sqrt(this.lp[0] ** 2 + this.lp[1] ** 2 + this.lp[2] ** 2)
    this.cab = (this.cab + 1) % C.N
    if (this.cont < C.N) this.cont += 1

    const dx = this.lp[0] - this.ref[0], dy = this.lp[1] - this.ref[1], dz = this.lp[2] - this.ref[2]
    if (dx * dx + dy * dy + dz * dz > 0.0625) { this.ref = [...this.lp]; this.quietoDesde = this.t }
    else for (let i = 0; i < 3; i++) this.ref[i] += C.AREF * (this.lp[i] - this.ref[i])

    if (this.n < C.IGNORAR) return false
    if (this.n === C.IGNORAR) {
      this.media = [...this.lp]; this.vel = [0, 0, 0]; this.cont = 0; this.cab = 0
      return false
    }
    // depois do botão: o tranco passa, a velocidade zera e os lados recomeçam
    if (this.t < this.pausaAte) {
      if (this.t + 40 >= this.pausaAte) { this.vel = [0, 0, 0]; this.lados = [0, 0] }
      return false
    }

    const antes = this.reps()
    if (this.t - this.quietoDesde < 700) { this.meiaVolta(0); this.meiaVolta(1) }
    if (this.n % 5 === 0) { this.analisar(); this.faixa(0); this.faixa(1) }
    const subiu = this.reps() > antes
    if (subiu) this.ultimaRep = this.t
    return subiu
  }

  proj(buf: number[], k: number, e: number[]) { return buf[k * 3] * e[0] + buf[k * 3 + 1] * e[1] + buf[k * 3 + 2] * e[2] }

  faixa(c: number) {
    if (this.cont < 2) return
    const buf = c === 1 ? this.bufA : this.bufV
    const e = this.eixos[c]
    let lo = 1e9, hi = -1e9
    for (let k = 0; k < this.cont; k++) { const v = this.proj(buf, k, e); if (v < lo) lo = v; if (v > hi) hi = v }
    this.meios[c] = c === 1 ? (hi + lo) / 2 : 0
    const lim = 0.35 * (c === 1 ? (hi - lo) / 2 : Math.max(hi, -lo))
    const minimo = c === 1 ? ContadorRelogio.MIN_GIRO : ContadorRelogio.MIN_VEL
    this.lims[c] = lim < minimo ? minimo : lim
  }

  meiaVolta(c: number) {
    if (this.cont < 1) return
    const N = ContadorRelogio.N
    const p = this.proj(c === 1 ? this.bufA : this.bufV, (this.cab + N - 1) % N, this.eixos[c]) - this.meios[c]
    const lim = this.lims[c]
    const novo = p > lim ? 1 : p < -lim ? -1 : 0
    if (novo !== 0 && novo !== this.lados[c] && this.t - this.ultimas[c] > ContadorRelogio.INTERVALO) {
      // pausa longa desde a última: começa uma sequência nova (movimento solto antes não conta)
      // ou o intervalo fugiu do ritmo (rep tem ida e volta parecidas; digitar e gesticular não)
      const dt = this.t - this.ultimas[c]
      const r = this.intervalo[c] > 0 ? dt / this.intervalo[c] : 1
      this.seq[c] = dt > ContadorRelogio.RITMO || r < 0.4 || r > 2.5 ? 1 : this.seq[c] + 1
      this.intervalo[c] = dt
      if (this.seq[c] === ContadorRelogio.SEQ_MIN) this.validas[c] += ContadorRelogio.SEQ_MIN
      else if (this.seq[c] > ContadorRelogio.SEQ_MIN) this.validas[c] += 1
      this.meias[c] += 1; this.lados[c] = novo; this.ultimas[c] = this.t
    }
  }

  analisar() {
    if (this.cont < 15) return
    const eA = this.principal(this.bufA, this.eixos[1])
    let mm = 0, m2 = 0, pa = 0
    for (let k = 0; k < this.cont; k++) { mm += this.bufM[k]; m2 += this.bufM[k] ** 2; const v = this.proj(this.bufA, k, eA); pa += v * v }
    const var_ = m2 / this.cont - (mm / this.cont) ** 2
    const dpMag = Math.sqrt(var_ > 0 ? var_ : 0)
    const dpA = Math.sqrt(pa / this.cont)
    if (dpA > 0.3 && !this.travado) { this.giro = dpMag < 0.4 * dpA; this.decidido = true }
    if (this.decidido && this.validas[this.giro ? 1 : 0] >= 4) this.travado = true
    this.eixos[1] = this.alinhar(eA, this.eixos[1])
    this.eixos[0] = this.alinhar(this.principal(this.bufV, this.eixos[0]), this.eixos[0])
  }

  alinhar(e: number[], antes: number[]) { return e[0] * antes[0] + e[1] * antes[1] + e[2] * antes[2] < 0 ? [-e[0], -e[1], -e[2]] : e }

  principal(buf: number[], ini: number[]) {
    const c = [0, 0, 0, 0, 0, 0]
    for (let k = 0; k < this.cont; k++) {
      const x = buf[k * 3], y = buf[k * 3 + 1], z = buf[k * 3 + 2]
      c[0] += x * x; c[1] += x * y; c[2] += x * z; c[3] += y * y; c[4] += y * z; c[5] += z * z
    }
    let e = [...ini]
    for (let it = 0; it < 10; it++) {
      const n0 = c[0] * e[0] + c[1] * e[1] + c[2] * e[2]
      const n1 = c[1] * e[0] + c[3] * e[1] + c[4] * e[2]
      const n2 = c[2] * e[0] + c[4] * e[1] + c[5] * e[2]
      const m = Math.sqrt(n0 * n0 + n1 * n1 + n2 * n2)
      if (m < 1e-12) return ini
      e = [n0 / m, n1 / m, n2 / m]
    }
    return e
  }
}
