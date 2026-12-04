// Estado do app, guardado no próprio celular (localStorage). Sem servidor, sem login.
import { useSyncExternalStore } from 'react'
import { EXERCICIOS, type Exercicio } from './exercicios.ts'
import { FC_PASSO, fechar, sugerir, ultimaVez, type Item, type Perfil, type Serie, type Sessao } from './calc.ts'

export type ItemRotina = { ex: string; series: number; repMin: number; repMax: number; descanso: number }
export type Rotina = { id: string; nome: string; itens: ItemRotina[] }
export type Estado = { v: 1; perfil: Perfil; rotinas: Rotina[]; sessoes: Sessao[]; atual: Sessao | null; meus: Exercicio[]; notas: Record<string, string> }

const CHAVE = 'treino-forca'
const it = (ex: string, series = 3, repMin = 8, repMax = 12, descanso = 90): ItemRotina => ({ ex, series, repMin, repMax, descanso })
const INICIAL: Estado = {
  v: 1,
  perfil: { peso: 80, idade: 30, sexo: 'M', descanso: 90 },
  meus: [],
  notas: {},
  sessoes: [],
  atual: null,
  rotinas: [
    { id: 'a', nome: 'A · Peito, ombro e tríceps', itens: [it('supino-reto', 4, 6, 10, 150), it('supino-inclinado-h'), it('desenvolvimento-h'), it('elevacao-lateral', 3, 12, 15, 60), it('triceps-corda', 3, 10, 15, 60)] },
    { id: 'b', nome: 'B · Costas e bíceps', itens: [it('puxada-frente'), it('remada-curvada', 4, 6, 10, 120), it('remada-baixa'), it('face-pull', 3, 12, 15, 60), it('rosca-direta'), it('rosca-martelo', 3, 10, 12, 60)] },
    { id: 'c', nome: 'C · Pernas', itens: [it('agachamento', 4, 6, 10, 180), it('leg-press', 3, 10, 15, 120), it('stiff'), it('mesa-flexora', 3, 10, 15, 60), it('extensora', 3, 10, 15, 60), it('panturrilha-pe', 4, 10, 15, 60)] },
  ],
}

let estado: Estado = carregar()
const ouvintes = new Set<() => void>()

function carregar(): Estado {
  try {
    const s = JSON.parse(localStorage.getItem(CHAVE) ?? 'null')
    if (s?.v === 1) return { ...INICIAL, ...s }
  } catch { /* corrompido: começa do zero, mas não apaga — o backup ainda pode estar lá */ }
  return INICIAL
}

export function mudar(f: (e: Estado) => Estado) {
  estado = f(estado)
  try { localStorage.setItem(CHAVE, JSON.stringify(estado)) } catch { alert('Não deu para salvar: memória do navegador cheia. Exporte um backup em Ajustes.') }
  ouvintes.forEach((o) => o())
}
export const ler = () => estado
export const useEstado = () => useSyncExternalStore((o) => (ouvintes.add(o), () => ouvintes.delete(o)), ler)

export const todosExercicios = (e: Estado) => [...EXERCICIOS, ...e.meus]
export const exercicio = (e: Estado, id: string): Exercicio =>
  todosExercicios(e).find((x) => x.id === id) ?? { id, nome: id, grupo: 'Peito', equip: 'Máquina', passo: 2.5, cat: 65534 }

/** Item de treino já com a carga e as reps sugeridas a partir da última vez. */
export function montarItem(e: Estado, r: ItemRotina): Item {
  const ult = ultimaVez(e.sessoes, r.ex)
  const { series } = sugerir(ult, r.series, r.repMin, r.repMax, exercicio(e, r.ex).passo)
  return { ex: r.ex, repMin: r.repMin, repMax: r.repMax, descanso: r.descanso, series }
}

// ---------- ações do treino em andamento ----------
const comAtual = (f: (s: Sessao) => Sessao) => mudar((e) => (e.atual ? { ...e, atual: f(e.atual) } : e))
const trocaItem = (i: number, f: (x: Item) => Item) => comAtual((s) => ({ ...s, itens: s.itens.map((x, j) => (j === i ? f(x) : x)) }))

export const acoes = {
  comecar(r: Rotina | null) {
    mudar((e) => ({
      ...e,
      atual: { id: Date.now().toString(36), nome: r?.nome ?? 'Treino livre', inicio: Date.now(), itens: r ? r.itens.map((x) => montarItem(e, x)) : [], fc: null },
    }))
  },
  serie(i: number, j: number, p: Partial<Serie>) {
    trocaItem(i, (x) => ({ ...x, series: x.series.map((s, k) => (k === j ? { ...s, ...p } : s)) }))
  },
  /** Marca/desmarca a série. Ao marcar, as próximas séries vazias herdam carga e reps. */
  marcar(i: number, j: number) {
    trocaItem(i, (x) => {
      const s = x.series[j]
      const feita = s.feita ? undefined : Date.now()
      return { ...x, series: x.series.map((o, k) => (k === j ? { ...o, feita } : k > j && feita && !o.feita && o.kg === 0 ? { ...o, kg: s.kg } : o)) }
    })
  },
  maisSerie(i: number) {
    trocaItem(i, (x) => { const u = x.series.at(-1); return { ...x, series: [...x.series, { kg: u?.kg ?? 0, reps: u?.reps ?? x.repMin }] } })
  },
  mudarItem(i: number, p: Partial<Pick<Item, "descanso" | "repMin" | "repMax">>) { trocaItem(i, (x) => ({ ...x, ...p })) },
  tirarSerie(i: number, j: number) { trocaItem(i, (x) => ({ ...x, series: x.series.filter((_, k) => k !== j) })) },
  aquecimento(i: number) { trocaItem(i, (x) => ({ ...x, series: [{ kg: Math.round((x.series[0]?.kg ?? 0) * 0.5 / 2.5) * 2.5, reps: 10, aquec: true }, ...x.series] })) },
  addExercicio(ex: string) {
    const e = ler()
    const r: ItemRotina = { ex, series: 3, repMin: 8, repMax: 12, descanso: e.perfil.descanso }
    comAtual((s) => ({ ...s, itens: [...s.itens, montarItem(e, r)] }))
  },
  trocarExercicio(i: number, ex: string) {
    const e = ler(), x = e.atual!.itens[i]
    trocaItem(i, () => montarItem(e, { ex, series: x.series.length, repMin: x.repMin, repMax: x.repMax, descanso: x.descanso }))
  },
  tirarExercicio(i: number) { comAtual((s) => ({ ...s, itens: s.itens.filter((_, j) => j !== i) })) },
  mover(i: number, d: -1 | 1) {
    comAtual((s) => {
      const itens = [...s.itens], j = i + d
      if (j < 0 || j >= itens.length) return s
      ;[itens[i], itens[j]] = [itens[j], itens[i]]
      return { ...s, itens }
    })
  },
  fc(bpm: number, agora = Date.now()) {
    comAtual((s) => {
      const fc = s.fc ?? { t0: agora, bpm: [] }
      const idx = Math.floor((agora - fc.t0) / FC_PASSO)
      const b = [...fc.bpm]
      while (b.length < idx) b.push(0)
      b[idx] = bpm
      return { ...s, fc: { ...fc, bpm: b } }
    })
  },
  terminar(): Sessao | null {
    const e = ler()
    if (!e.atual) return null
    const s = fechar(e.atual, e.perfil)
    mudar((x) => ({ ...x, atual: null, sessoes: s.itens.length ? [...x.sessoes, s] : x.sessoes }))
    return s.itens.length ? s : null
  },
  /** Anotação fixa do exercício (ex.: "banco no furo 4"). Vale para todos os treinos. */
  nota(ex: string, txt: string) { mudar((e) => ({ ...e, notas: { ...e.notas, [ex]: txt.trim() } })) },
  descartar() { mudar((e) => ({ ...e, atual: null })) },
  apagarSessao(id: string) { mudar((e) => ({ ...e, sessoes: e.sessoes.filter((s) => s.id !== id) })) },
  /** Salva o treino em andamento como rotina nova. */
  virarRotina(nome: string) {
    const s = ler().atual
    if (!s) return
    const itens = s.itens.map((x) => ({ ex: x.ex, series: x.series.filter((y) => !y.aquec).length || 3, repMin: x.repMin, repMax: x.repMax, descanso: x.descanso }))
    mudar((e) => ({ ...e, rotinas: [...e.rotinas, { id: Date.now().toString(36), nome, itens }] }))
  },
}

export function exportar() {
  const blob = new Blob([JSON.stringify(ler())], { type: 'application/json' })
  baixar(blob, `treino-backup-${new Date().toISOString().slice(0, 10)}.json`)
}
export function importar(texto: string) {
  const s = JSON.parse(texto)
  if (s?.v !== 1 || !Array.isArray(s.sessoes)) throw new Error('Arquivo não é um backup deste app')
  mudar(() => ({ ...INICIAL, ...s }))
}
export function baixar(blob: Blob, nome: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = nome
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
