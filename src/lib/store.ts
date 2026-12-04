// Estado do app, guardado no próprio celular (localStorage). Sem servidor, sem login.
import { useSyncExternalStore } from 'react'
import { avisar } from './janela.ts'
import { EXERCICIOS, novoExercicio, type Equip, type Exercicio, type Grupo } from './exercicios.ts'
import { FC_PASSO, fechar, sugerir, ultimaVez, type FC, type Item, type Perfil, type Serie, type Sessao } from './calc.ts'

export type ItemRotina = { ex: string; series: number; repMin: number; repMax: number; descanso: number }
export type Rotina = { id: string; nome: string; itens: ItemRotina[]; obs?: string } // obs: observações do treino (aparecem no topo ao treinar)
/** proxima: rotina escolhida à mão como próximo treino (some depois do próximo treino de rotina). */
export type Estado = { v: 1; perfil: Perfil; proxima?: string | null; rotinas: Rotina[]; sessoes: Sessao[]; atual: Sessao | null; meus: Exercicio[]; notas: Record<string, string>; videos: Record<string, string> }

const CHAVE = 'treino-forca'
const it = (ex: string, series = 3, repMin = 8, repMax = 12, descanso = 90): ItemRotina => ({ ex, series, repMin, repMax, descanso })
const INICIAL: Estado = {
  v: 1,
  perfil: { peso: 80, altura: 175, idade: 30, sexo: 'M', descanso: 90, metaAno: 150 },
  meus: [],
  notas: {},
  videos: {},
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
    if (s?.v === 1) return { ...INICIAL, ...s, perfil: { ...INICIAL.perfil, ...s.perfil } } // campos novos do perfil ganham o padrão
  } catch { /* corrompido: começa do zero, mas não apaga — o backup ainda pode estar lá */ }
  return INICIAL
}

let avisouCheio = false
export function mudar(f: (e: Estado) => Estado) {
  estado = f(estado)
  try { localStorage.setItem(CHAVE, JSON.stringify(estado)); avisouCheio = false } catch {
    if (!avisouCheio) { avisouCheio = true; avisar('A memória do navegador está cheia. Exporte um backup em Ajustes e apague treinos antigos.', { titulo: 'Não deu para salvar', tom: 'erro' }) }
  }
  ouvintes.forEach((o) => o())
}
export const ler = () => estado

// FC do treino em andamento: chega a cada 5 s, então fica numa chave pequena à parte
// (gravar o estado inteiro, com todo o histórico, a cada 5 s pesa e redesenha o app todo).
const CHAVE_FC = CHAVE + '-fc'
let fcViva: { id: string; fc: FC } | null = (() => { try { return JSON.parse(localStorage.getItem(CHAVE_FC) ?? 'null') } catch { return null } })()
/** FC gravada no treino em andamento. */
export function fcAtual(): FC | null {
  const s = estado.atual
  if (!s) return null
  return fcViva?.id === s.id ? fcViva.fc : s.fc
}
function limparFC() { fcViva = null; try { localStorage.removeItem(CHAVE_FC) } catch { /* nada */ } }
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
      atual: { id: Date.now().toString(36), nome: r?.nome ?? 'Treino livre', rotinaId: r?.id, inicio: Date.now(), itens: r ? r.itens.map((x) => montarItem(e, x)) : [], fc: null },
    }))
    limparFC()
  },
  serie(i: number, j: number, p: Partial<Serie>) {
    trocaItem(i, (x) => ({ ...x, series: x.series.map((s, k) => (k === j ? { ...s, ...p } : s)) }))
  },
  /** Marca/desmarca a série. Ao marcar, as próximas séries ainda sem carga herdam a carga (as reps sugeridas ficam). */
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
  mudarItem(i: number, p: Partial<Pick<Item, "descanso" | "repMin" | "repMax">>) { trocaItem(i, (x) => faixaReps<Item>({ ...x, ...p }, p)) },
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
    const s = estado.atual
    if (!s) return
    const fc = fcAtual() ?? { t0: agora, bpm: [] }
    const idx = Math.floor((agora - fc.t0) / FC_PASSO)
    if (idx < 0) return // relógio do celular voltou no tempo
    const b = [...fc.bpm]
    while (b.length < idx) b.push(0)
    b[idx] = bpm
    fcViva = { id: s.id, fc: { ...fc, bpm: b } }
    try { localStorage.setItem(CHAVE_FC, JSON.stringify(fcViva)) } catch { /* sem espaço: segue só na memória */ }
  },
  /** Sobe (-1) ou desce (+1) a rotina na lista; a ordem dos cards é a ordem do "Próximo". */
  moverRotina(id: string, d: -1 | 1) {
    mudar((e) => {
      const rotinas = [...e.rotinas], i = rotinas.findIndex((r) => r.id === id), j = i + d
      if (i < 0 || j < 0 || j >= rotinas.length) return e
      ;[rotinas[i], rotinas[j]] = [rotinas[j], rotinas[i]]
      return { ...e, rotinas }
    })
  },
  /** Escolhe à mão o próximo treino (null = volta a seguir a ordem dos cards). */
  escolherProxima(id: string | null) { mudar((e) => ({ ...e, proxima: id })) },
  terminar(): Sessao | null {
    const e = ler()
    if (!e.atual) return null
    const s = fechar({ ...e.atual, fc: fcAtual() }, e.perfil)
    // treino de rotina feito: a escolha manual do próximo já foi usada, volta a seguir a ordem
    mudar((x) => ({ ...x, atual: null, sessoes: s.itens.length ? [...x.sessoes, s] : x.sessoes, proxima: s.itens.length && s.rotinaId ? null : x.proxima }))
    limparFC()
    return s.itens.length ? s : null
  },
  /** Anotação fixa do exercício (ex.: "banco no furo 4"). Vale para todos os treinos. */
  nota(ex: string, txt: string) { mudar((e) => ({ ...e, notas: { ...e.notas, [ex]: txt.trim() } })) },
  /** Vídeo de execução próprio do exercício; vazio volta para a busca automática do YouTube. */
  video(ex: string, url: string) {
    const u = url.trim()
    mudar((e) => {
      const videos = { ...(e.videos ?? {}) }
      if (u) videos[ex] = u
      else delete videos[ex]
      return { ...e, videos }
    })
  },
  /**
   * Salva uma ficha importada (print da academia): cria em "meus" só os exercícios que não
   * casaram com a base, guarda as notas do professor e cria a rotina ou substitui a escolhida.
   */
  importarRotina(nome: string, itens: ItemImportado[], substituir: string | null): Rotina {
    const e = ler()
    const novos: Exercicio[] = []
    const notas: Record<string, string> = {}
    const lista: ItemRotina[] = itens.map((x) => {
      let ex = x.exId
      if (!ex) {
        const n = novoExercicio(x.nomeOriginal.trim() || 'Exercício', x.grupo, x.equip)
        novos.push(n)
        ex = n.id
      }
      if (x.nota?.trim()) notas[ex] = x.nota.trim()
      return { ex, series: x.series, repMin: x.repMin, repMax: x.repMax, descanso: x.descanso }
    })
    const r: Rotina = { id: substituir ?? Date.now().toString(36), nome: nome.trim() || 'Ficha importada', itens: lista }
    const existe = !!substituir && e.rotinas.some((x) => x.id === substituir)
    mudar((s) => ({
      ...s,
      meus: [...s.meus, ...novos],
      notas: { ...s.notas, ...notas },
      rotinas: existe ? s.rotinas.map((x) => (x.id === r.id ? r : x)) : [...s.rotinas, r],
    }))
    return r
  },
  descartar() { mudar((e) => ({ ...e, atual: null })); limparFC() },
  /** Registra um treino feito num dia que passou (Histórico › tocar no dia): conta para a meta e o
   *  calendário, sem séries. Começa às 18h (ou, se for hoje e ainda não deu 18h, termina agora). */
  registrarFeito(dia: Date, nome: string, rotinaId: string | undefined, minutos: number): Sessao {
    const e = ler()
    const dur = Math.max(5, minutos) * 60000
    let inicio = new Date(dia.getFullYear(), dia.getMonth(), dia.getDate(), 18).getTime()
    if (inicio + dur > Date.now()) inicio = Math.max(new Date(dia.getFullYear(), dia.getMonth(), dia.getDate()).getTime(), Date.now() - dur)
    const s: Sessao = { id: Date.now().toString(36), nome: nome.trim() || 'Treino', rotinaId, inicio, fim: inicio + dur, itens: [], fc: null, kcal: Math.round((5 * e.perfil.peso * dur) / 3600000), manual: true }
    mudar((x) => ({ ...x, sessoes: [...x.sessoes, s].sort((a, b) => a.inicio - b.inicio) }))
    return s
  },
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
/** Exercício lido de um print, já revisado. exId null = vira exercício novo em "meus". */
export type ItemImportado = { exId: string | null; nomeOriginal: string; grupo: Grupo; equip: Equip; series: number; repMin: number; repMax: number; descanso: number; nota?: string }

/** Link do vídeo de execução: o salvo pelo usuário ou uma busca no YouTube. */
export function urlVideo(ex: Exercicio, videos?: Record<string, string>): string {
  const salvo = videos?.[ex.id]
  if (salvo && /^https?:\/\//i.test(salvo)) return salvo // só abre link web (nada de javascript: etc.)
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`execução correta ${ex.nome} musculação`)}`
}

/** Mantém repMin ≤ repMax: o campo que acabou de mudar manda, o outro acompanha. */
export function faixaReps<T extends { repMin: number; repMax: number }>(x: T, mudou: Partial<T>): T {
  if (x.repMin <= x.repMax) return x
  return 'repMin' in mudou ? { ...x, repMax: x.repMin } : { ...x, repMin: x.repMax }
}

export function importar(texto: string) {
  const s = JSON.parse(texto)
  const ok = s?.v === 1 && Array.isArray(s.sessoes) && Array.isArray(s.rotinas) && s.perfil && typeof s.perfil.peso === 'number' && typeof s.perfil.idade === 'number'
  if (!ok) throw new Error('Arquivo não é um backup deste app')
  mudar(() => ({ ...INICIAL, ...s, perfil: { ...INICIAL.perfil, ...s.perfil } }))
  limparFC()
}
export function baixar(blob: Blob, nome: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = nome
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
