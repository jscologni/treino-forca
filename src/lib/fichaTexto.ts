// Transforma o TEXTO lido dos prints (OCR no próprio celular, sem IA) numa ficha de treino.
// Pensado para listas de app de academia, como:
//   Treino a
//   4x supino articulado máquina
//   8-10 rep | 10 kg
// e variações comuns ("Supino reto 3x10-12", "3 séries · 12 reps", "descanso 60s").
// O OCR erra letras; por isso cada palavra é corrigida pela mais parecida da base de exercícios.
import { buscarExercicioPorNome, normalizar, type Equip, type Exercicio, type Grupo } from './exercicios.ts'
import type { ItemImportado } from './store.ts'

export type FichaLida = { nome: string; itens: ItemImportado[] }

// ---------- correção de palavras pelo vocabulário da base ----------

function distancia(a: string, b: string, teto: number): number {
  if (Math.abs(a.length - b.length) > teto) return teto + 1
  let ant = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    let menor = i
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(ant[j] + 1, cur[j - 1] + 1, ant[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      if (cur[j] < menor) menor = cur[j]
    }
    if (menor > teto) return teto + 1
    ant = cur
  }
  return ant[b.length]
}

export function vocabulario(lista: Exercicio[]): string[] {
  const v = new Set<string>()
  for (const x of lista) for (const n of [x.nome, ...(x.apelidos ?? [])]) for (const w of normalizar(n).split(' ')) if (w.length >= 3) v.add(w)
  for (const w of ['maquina', 'halteres', 'halter', 'barra', 'polia', 'cabo', 'corda', 'articulado', 'articulada', 'unilateral', 'sentado', 'pe', 'livre']) v.add(w)
  return [...v]
}

/** Troca cada palavra pela mais parecida do vocabulário (1 letra errada em palavra curta, 2 nas longas). */
export function corrigirTexto(texto: string, voc: string[]): string {
  const conj = new Set(voc)
  return normalizar(texto).split(' ').map((w) => {
    if (w.length < 4 || conj.has(w) || /\d/.test(w)) return w
    const teto = w.length <= 6 ? 1 : 2
    let melhor = w, nota = teto + 1
    for (const y of voc) {
      const d = distancia(w, y, teto)
      if (d < nota) { nota = d; melhor = y; if (d === 1 && teto === 1) break }
    }
    return melhor
  }).join(' ')
}

// ---------- palpites quando o exercício não está na base ----------

const EQUIP_DICA: Array<[RegExp, Equip]> = [
  [/\b(maquina|articulad[oa]|smith|hack|leg|cadeira|mesa|peck|voador)\b/, 'Máquina'],
  [/\b(polia|cabo|corda|cross|crossover|pulley|puxador)\b/, 'Polia'],
  [/\b(halter|halteres|haltere)\b/, 'Halteres'],
  [/\b(barra)\b/, 'Barra'],
  [/\b(prancha|flexao|abdominal|barra fixa|paralela)\b/, 'Peso corporal'],
]
const GRUPO_DICA: Array<[RegExp, Grupo]> = [
  [/\b(triceps|frances|testa|mergulho)\b/, 'Tríceps'],
  [/\b(rosca|biceps)\b/, 'Bíceps'],
  [/\b(supino|crucifixo|peck|voador|peitoral|flexao)\b/, 'Peito'],
  [/\b(puxada|remada|pulldown|serrote|dorsal|barra fixa|pullover)\b/, 'Costas'],
  [/\b(desenvolvimento|lateral|frontal|ombro|encolhimento|arnold)\b/, 'Ombros'],
  [/\b(gluteo|pelvica|abdutora|coice|quatro apoios)\b/, 'Glúteos'],
  [/\b(abdominal|prancha|abdomen|infra|obliquo)\b/, 'Abdômen'],
  [/\b(punho|antebraco)\b/, 'Antebraço'],
  [/\b(agachamento|leg|extensora|flexora|afundo|stiff|panturrilha|cadeira|hack|passada|terra|adutora|bulgaro)\b/, 'Pernas'],
]
const palpite = <T,>(regras: Array<[RegExp, T]>, txt: string, padrao: T): T => regras.find(([r]) => r.test(txt))?.[1] ?? padrao

// ---------- leitura das linhas ----------

/** Dígitos que o OCR confunde com letras (só onde se espera número). */
const digito = (s: string) => s.replace(/[Oo]/g, '0').replace(/[Il|]/g, '1').replace(/S/g, '5')

/** "8-10", "8 a 10", "810" (traço sumiu) → [8, 10]. */
function faixa(txt: string): [number, number] | null {
  let m = txt.match(/(\d{1,2})\s*(?:-|–|—|~|\/|\ba\b|até)\s*(\d{1,2})/i)
  if (m) return [Number(m[1]), Number(m[2])]
  m = txt.match(/\b(\d{3,4})\s*(?=r)/i) // "810 rep": o traço não foi lido
  if (m) {
    const s = m[1]
    const corte = s.length === 3 ? 1 : 2
    const a = Number(s.slice(0, corte)), b = Number(s.slice(corte))
    if (a >= 1 && b >= a && b <= 30) return [a, b]
  }
  m = txt.match(/\b(\d{1,2})\s*(?=r|$)/i)
  return m ? [Number(m[1]), Number(m[1])] : null
}

/** Descanso em segundos: "60s", "60 seg", "1'30", "1:30", "2 min". */
function descanso(txt: string): number | null {
  let m = txt.match(/(\d{1,2})\s*['’´:]\s*(\d{2})\b/)
  if (m && /desc|interv|pausa|'|’|´/i.test(txt)) return Number(m[1]) * 60 + Number(m[2])
  m = txt.match(/(\d{2,3})\s*(?:s|seg|segundos)\b/i)
  if (m) return Number(m[1])
  m = txt.match(/(\d)\s*min/i)
  return m ? Number(m[1]) * 60 : null
}

const temLetras = (s: string) => (s.match(/\p{L}/gu) ?? []).length >= 3
/** Linha de detalhes da série (reps, carga, descanso). */
const ehDetalhe = (s: string) => /\brep|\bkg\b|\|\s*\d|s[ée]ries?|\bdesc|interv/i.test(s) || (/^\s*\d/.test(s) && !temLetras(s.replace(/\b(rep\w*|kg|x|s|seg|min)\b/gi, '')))
const ehTitulo = (s: string) => /^(treino|ficha|rotina|dia|divis[aã]o)\b[\s\p{L}\d–—-]{0,30}$/iu.test(s)

/** Tira lixo do começo (pedaço de foto do exercício, bolinha, barra) e espaços repetidos. */
const limpar = (s: string) => s.replace(/[“”"©®™•·●▪]/g, ' ').replace(/^[^\p{L}\p{N}]+/u, '').replace(/\s+/g, ' ').trim()
const capitalizar = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

type Rascunho = { nome: string; series: number; reps: [number, number] | null; descanso: number | null; kg?: string }

/** Lê o texto de todos os prints (na ordem) e monta a ficha. Lança erro se não achar nada. */
export function interpretarFicha(texto: string, lista: Exercicio[], descansoPadrao: number): FichaLida {
  const linhas = texto.split(/\r?\n/).map(limpar).filter((l) => l.length >= 2)
  const rasc: Rascunho[] = []
  let titulo = ''
  let atual: Rascunho | null = null
  let anterior = '' // última linha de texto solto (pode ser o nome, se a próxima for detalhe)
  const novo = (nome: string, series = 3): Rascunho => {
    // "Ax supino…": o 4 virou letra; o "?x" no começo ainda é o número de séries
    const pre = nome.match(/^(\S{1,2})\s?[xX×]\s+(.*)$/)
    if (pre) { nome = pre[2]; const n = Number(digito(pre[1]).replace(/[Aa]/g, '4').replace(/b/g, '6').replace(/Z/g, '2')); if (n >= 1 && n <= 10) series = n }
    const r: Rascunho = { nome: limpar(nome), series, reps: null, descanso: null }
    rasc.push(r); anterior = ''
    return r
  }
  const detalhar = (r: Rascunho, l: string) => {
    const semKg = l.replace(/\d+(?:[.,]\d+)?\s*kg/gi, ' ')
    if (!r.reps && /rep|\d\s*[-–a]\s*\d|^\s*\d/i.test(semKg)) r.reps = faixa(semKg.replace(/(\d{1,2})\s*s[ée]ries?/i, ' ').replace(/\d+\s*(s|seg|min)\b/gi, ' '))
    const s = semKg.match(/(\d{1,2})\s*(?:s[ée]ries?|x\b)/i)
    if (s) r.series = Number(s[1])
    r.descanso = r.descanso ?? descanso(l)
  }

  for (const l of linhas) {
    // o último título antes do 1º exercício (atrás da janela pode aparecer o card de outro treino)
    if (!rasc.length && ehTitulo(l)) { titulo = capitalizar(l); continue }
    // "Supino reto 3x10-12" / "Supino reto 4 x 12"
    let m = l.match(/^(.*\p{L}.*?)\s+([0-9OoIlS]{1,2})\s?[xX×]\s?(\d{1,2}(?:\s*[-–a\/]\s*\d{1,2})?)\b(.*)$/u)
    if (m && temLetras(m[1])) {
      const r = novo(m[1], Number(digito(m[2])))
      r.reps = faixa(m[3])
      r.descanso = descanso(m[4])
      atual = r
      continue
    }
    // "4x supino articulado máquina" (o "4x" pode vir depois de lixo da foto)
    m = l.match(/(?:^|\s)([0-9OoIlS]{1,2})\s?[xX×]\s+(\p{L}.{2,})$/u)
    if (m && temLetras(m[2]) && !ehDetalhe(m[2])) { atual = novo(m[2], Number(digito(m[1]))); continue }
    if (ehDetalhe(l)) {
      if ((!atual || atual.reps) && anterior) atual = novo(anterior) // nome numa linha, detalhes na outra
      if (atual) detalhar(atual, l)
      continue
    }
    if (temLetras(l)) anterior = l
  }

  const voc = vocabulario(lista)
  const itens: ItemImportado[] = []
  const vistos = new Set<string>()
  for (const r of rasc) {
    const series = r.series >= 1 && r.series <= 10 ? r.series : 3
    let [repMin, repMax] = r.reps ?? [8, 12]
    if (repMin < 1 || repMax > 100) [repMin, repMax] = [8, 12]
    if (repMin > repMax) [repMin, repMax] = [repMax, repMin]
    const corrigido = corrigirTexto(r.nome, voc)
    if (!temLetras(corrigido)) continue
    // o mesmo exercício nos dois prints (a rolagem repete a borda): fica um só
    const chave = `${corrigido}|${series}|${repMin}-${repMax}`
    if (vistos.has(chave)) continue
    vistos.add(chave)
    const ex = buscarExercicioPorNome(lista, corrigido)
    itens.push({
      exId: ex?.id ?? null,
      nomeOriginal: capitalizar(r.nome),
      grupo: ex?.grupo ?? palpite(GRUPO_DICA, corrigido, 'Peito'),
      equip: ex?.equip ?? palpite(EQUIP_DICA, corrigido, 'Máquina'),
      series, repMin, repMax,
      descanso: r.descanso != null && r.descanso <= 600 ? r.descanso : descansoPadrao,
    })
  }
  return { nome: titulo.slice(0, 60) || 'Ficha importada', itens }
}
