// Contas puras (sem tela): progressão, 1RM, calorias, tempo das séries. Testadas em tests/calc.test.ts.

export type Serie = { kg: number; reps: number; feita?: number; aquec?: boolean; ini?: number; fcMed?: number; fcMax?: number }
export type Item = { ex: string; repMin: number; repMax: number; descanso: number; series: Serie[] }
export type FC = { t0: number; bpm: number[] } // uma leitura a cada FC_PASSO ms; 0 = sem leitura
export type Sessao = { id: string; nome: string; rotinaId?: string; inicio: number; fim?: number; itens: Item[]; fc: FC | null; kcal?: number; fcMed?: number; fcMax?: number }
/** idade/sexo ficaram só para as calorias de treinos antigos com FC (fora dos Ajustes). metaAno 0 = sem meta. */
export type Perfil = { peso: number; altura: number; idade: number; sexo: 'M' | 'F'; descanso: number; metaAno: number }

export const FC_PASSO = 5000

/** 1RM estimado (Epley). Acima de 15 reps a estimativa fica ruim, então não conta. */
export const RM1_MAX = 15
export const rm1 = (kg: number, reps: number) => (reps < 1 || reps > RM1_MAX || kg <= 0 ? 0 : reps === 1 ? kg : kg * (1 + reps / 30))

export const validas = (it: Item) => it.series.filter((s) => s.feita && !s.aquec)
export const volume = (it: Item) => validas(it).reduce((t, s) => t + s.kg * s.reps, 0)

// ---------- rotinas: última vez e próxima sugerida ----------
type RotinaRef = { id: string; nome: string }

/** A sessão é desta rotina? Pelo id (sobrevive a renomear); treinos antigos, sem id, pelo nome. */
export const daRotina = (s: Sessao, r: RotinaRef) => s.rotinaId === r.id || (!s.rotinaId && s.nome === r.nome)

/** Última sessão da rotina (a de início mais recente), ou null. */
export function ultimaDaRotina(sessoes: Sessao[], r: RotinaRef): Sessao | null {
  let u: Sessao | null = null
  for (const s of sessoes) if (daRotina(s, r) && (!u || s.inicio > u.inicio)) u = s
  return u
}

/** Id da rotina que faz mais tempo que não é feita (nunca feita = 0). Empate: a primeira na ordem
 *  circular logo depois da rotina feita mais recentemente (fez A, B e C nunca: B). Sem nenhum treino: a 1ª. */
export function proximaRotina(rotinas: RotinaRef[], sessoes: Sessao[]): string | null {
  if (!rotinas.length) return null
  const ult = rotinas.map((r) => ultimaDaRotina(sessoes, r)?.inicio ?? 0)
  const menor = Math.min(...ult)
  let recente = -1
  ult.forEach((t, i) => { if (t > 0 && (recente < 0 || t > ult[recente])) recente = i })
  for (let k = 1; k <= rotinas.length; k++) {
    const i = (recente + k) % rotinas.length
    if (ult[i] === menor) return rotinas[i].id
  }
  return rotinas[0].id
}

/** Séries válidas da última vez que o exercício foi feito (sessões em ordem cronológica). */
export function ultimaVez(sessoes: Sessao[], ex: string): Serie[] | null {
  for (let i = sessoes.length - 1; i >= 0; i--) {
    const it = sessoes[i].itens.find((x) => x.ex === ex && validas(x).length)
    if (it) return validas(it)
  }
  return null
}

/**
 * Dupla progressão: se na última vez TODAS as séries chegaram no topo da faixa (repMax),
 * sobe a carga e volta para repMin. Senão, repete a carga e tenta as mesmas reps.
 */
export function sugerir(ult: Serie[] | null, n: number, repMin: number, repMax: number, passo: number): { series: Serie[]; subiu: boolean } {
  if (!ult?.length) return { series: Array.from({ length: n }, () => ({ kg: 0, reps: repMin })), subiu: false }
  const top = Math.max(...ult.map((s) => s.kg))
  const doTopo = ult.filter((s) => s.kg === top)
  const subiu = top > 0 && ult.length >= n && doTopo.length >= n && doTopo.every((s) => s.reps >= repMax)
  const series = Array.from({ length: n }, (_, i) =>
    subiu ? { kg: arred(top + passo), reps: repMin } : { kg: top, reps: Math.max(repMin, Math.min(repMax, doTopo[i]?.reps ?? doTopo.at(-1)!.reps)) })
  return { series, subiu }
}
const arred = (x: number) => Math.round(x * 4) / 4

/**
 * Início estimado de cada série feita. Sem botão de "comecei": usamos ~3 s por repetição + 5 s
 * de preparação, sem passar do momento em que a série anterior (ou o treino) terminou.
 */
export function iniciosDasSeries(s: Sessao): Map<Serie, number> {
  const feitas = s.itens.flatMap((it) => it.series.filter((x) => x.feita)).sort((a, b) => a.feita! - b.feita!)
  const m = new Map<Serie, number>()
  let antes = s.inicio
  for (const x of feitas) {
    m.set(x, Math.max(antes, x.feita! - (x.reps * 3 + 5) * 1000))
    antes = x.feita!
  }
  return m
}

/** Meta de treinos do ano: conta de 1º de janeiro (fuso do celular) até agora; recomeça todo ano.
 *  `esperado` = quantos já deveriam estar feitos para chegar à meta num ritmo constante. */
export function metaDoAno(sessoes: Sessao[], meta: number, agora = new Date()) {
  const ano = agora.getFullYear()
  const ini = new Date(ano, 0, 1).getTime(), fim = new Date(ano + 1, 0, 1).getTime()
  const feitos = sessoes.filter((s) => s.inicio >= ini && s.inicio < fim).length
  const esperado = Math.floor((meta * (agora.getTime() - ini)) / (fim - ini))
  const semanas = Math.max(1, (fim - agora.getTime()) / (7 * 86400000))
  const faltam = Math.max(0, meta - feitos)
  return { ano, feitos, meta, esperado, diferenca: feitos - esperado, faltam, porSemana: faltam / semanas, fracao: meta > 0 ? Math.min(1, feitos / meta) : 0 }
}

/** Leituras de FC (bpm > 0) entre dois instantes. */
export function fcEntre(fc: FC | null, de: number, ate: number): number[] {
  if (!fc) return []
  const a = Math.max(0, Math.floor((de - fc.t0) / FC_PASSO)), b = Math.min(fc.bpm.length - 1, Math.ceil((ate - fc.t0) / FC_PASSO))
  if (b < a) return [] // intervalo todo antes (ou depois) da FC conectar
  return fc.bpm.slice(a, b + 1).filter((x) => x > 0)
}
const media = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : undefined)

/** kcal por minuto pela FC (Keytel et al., 2005). */
export function kcalMin(bpm: number, p: Perfil) {
  const v = p.sexo === 'M'
    ? -55.0969 + 0.6309 * bpm + 0.1988 * p.peso + 0.2017 * p.idade
    : -20.4022 + 0.4472 * bpm - 0.1263 * p.peso + 0.074 * p.idade
  return Math.max(0, v / 4.184)
}

/** Calorias: pela FC quando tem leitura; nos buracos, MET 5 (musculação vigorosa). */
export function calorias(s: Sessao, p: Perfil, fim = s.fim ?? Date.now()): number {
  const passos = Math.max(0, Math.round((fim - s.inicio) / FC_PASSO))
  const met = (5 * p.peso) / 60 / (60000 / FC_PASSO) // kcal por passo
  let t = 0
  for (let i = 0; i < passos; i++) {
    const idx = s.fc ? Math.floor((s.inicio + i * FC_PASSO - s.fc.t0) / FC_PASSO) : -1
    const b = s.fc && idx >= 0 ? s.fc.bpm[idx] ?? 0 : 0
    t += b > 0 ? (kcalMin(b, p) * FC_PASSO) / 60000 : met
  }
  return Math.round(t)
}

/** Fecha o treino: marca início estimado e FC de cada série, calorias e FC do treino. */
export function fechar(s: Sessao, p: Perfil, fim = Date.now()): Sessao {
  const ini = iniciosDasSeries(s)
  const itens = s.itens
    .map((it) => ({
      ...it,
      series: it.series.filter((x) => x.feita).map((x) => {
        const i = ini.get(x)!
        const fc = fcEntre(s.fc, i, x.feita! + 15000) // a FC sobe até uns 15 s depois da série
        return { ...x, ini: i, fcMed: media(fc), fcMax: fc.length ? Math.max(...fc) : undefined }
      }),
    }))
    .filter((it) => it.series.length)
  const todas = fcEntre(s.fc, s.inicio, fim)
  return { ...s, itens, fim, kcal: calorias(s, p, fim), fcMed: media(todas), fcMax: todas.length ? Math.max(...todas) : undefined }
}

export type Recorde = { ex: string; tipo: '1RM' | 'Carga' | 'Volume'; valor: number; antes: number }

/** Recordes batidos em `s` em relação às sessões anteriores. */
export function recordes(antes: Sessao[], s: Sessao): Recorde[] {
  const out: Recorde[] = []
  for (const it of s.itens) {
    const v = validas(it)
    if (!v.length) continue
    const velhos = antes.flatMap((x) => x.itens.filter((y) => y.ex === it.ex))
    if (!velhos.some((y) => validas(y).length)) continue // primeira vez não é recorde
    const vs = velhos.flatMap(validas)
    const cmp = (tipo: Recorde['tipo'], agora: number, max: number) => agora > max && out.push({ ex: it.ex, tipo, valor: agora, antes: max })
    cmp('1RM', Math.max(...v.map((x) => rm1(x.kg, x.reps))), Math.max(0, ...vs.map((x) => rm1(x.kg, x.reps))))
    cmp('Carga', Math.max(...v.map((x) => x.kg)), Math.max(0, ...vs.map((x) => x.kg)))
    cmp('Volume', volume(it), Math.max(0, ...velhos.map(volume)))
  }
  // 1RM e carga costumam vir juntos; mostra só o mais forte por exercício + volume
  return out.filter((r, _, a) => !(r.tipo === 'Carga' && a.some((o) => o.ex === r.ex && o.tipo === '1RM')))
}

/** Anilhas de cada lado da barra (maiores primeiro). Sobra = o que não fecha com as anilhas comuns. */
export function anilhas(total: number, barra = 20, discos = [25, 20, 15, 10, 5, 2.5, 1.25]) {
  let lado = Math.max(0, (total - barra) / 2)
  const out: number[] = []
  for (const d of discos) while (lado >= d - 1e-9) { out.push(d); lado -= d }
  return { out, sobra: Math.round(lado * 2 * 100) / 100 }
}

export const kg = (x: number) => x.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
export const duracao = (ms: number) => {
  const m = Math.round(ms / 60000)
  return m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}` : `${m} min`
}
