// Importa a ficha de treino a partir de prints do app da academia, usando a API do Gemini
// (plano gratuito). Sem servidor: o celular manda as imagens direto para o Google com a chave
// do próprio usuário, que fica numa chave separada do localStorage (o backup não leva ela).
import { buscarExercicioPorNome, EQUIPS, GRUPOS, type Equip, type Exercicio, type Grupo } from './exercicios.ts'
import type { ItemImportado } from './store.ts'

const BASE_API = 'https://generativelanguage.googleapis.com/v1beta/'
/** Apelido que o Google mantém apontando para o Flash atual. Se ele sumir (404), o app pergunta
 *  ao Google quais modelos a chave enxerga, escolhe o Flash mais novo e lembra dele. */
export const MODELO_PADRAO = 'gemini-flash-latest'
const CHAVE_MODELO = 'treino-forca-gemini-modelo'
export const modeloGemini = () => { try { return localStorage.getItem(CHAVE_MODELO) || MODELO_PADRAO } catch { return MODELO_PADRAO } }
const guardarModelo = (m: string) => { try { if (m === MODELO_PADRAO) localStorage.removeItem(CHAVE_MODELO); else localStorage.setItem(CHAVE_MODELO, m) } catch { /* sem armazenamento */ } }

type ModeloApi = { name?: string; supportedGenerationMethods?: string[] }
/** Da lista de modelos da API, o melhor para ler imagens: Flash estável, não-lite, versão mais alta. */
export function escolherModelo(modelos: ModeloApi[]): string | null {
  const ok = modelos
    .filter((m) => m.supportedGenerationMethods?.includes('generateContent'))
    .map((m) => (m.name ?? '').replace(/^models\//, ''))
    .filter((n) => /^gemini-\d+(\.\d+)?-flash/.test(n) && !/tts|image|live|audio|embed|exp|thinking|robotics|computer|native/.test(n))
    .map((n) => ({ n, previa: /preview/.test(n) ? 1 : 0, lite: /lite/.test(n) ? 1 : 0, v: parseFloat(n.slice(7)) }))
    .sort((a, b) => a.previa - b.previa || a.lite - b.lite || b.v - a.v || a.n.length - b.n.length)
  return ok[0]?.n ?? null
}

// ---------- chave da API ----------
export const CHAVE_GEMINI = 'treino-forca-gemini-key'
export const lerChaveGemini = () => { try { return localStorage.getItem(CHAVE_GEMINI) ?? '' } catch { return '' } }
export function salvarChaveGemini(k: string) {
  try { if (k.trim()) localStorage.setItem(CHAVE_GEMINI, k.trim()); else localStorage.removeItem(CHAVE_GEMINI) } catch { /* sem armazenamento */ }
}

/** Erro já com a mensagem para mostrar ao usuário. */
export class ErroImportacao extends Error {}

// ---------- o que a IA devolve ----------
export type TreinoExtraido = {
  nome: string
  itens: Array<{
    exId?: string | null
    nomeOriginal: string
    grupo: Grupo
    equip: Equip
    series: number
    repMin: number
    repMax: number
    descanso: number
    nota?: string
  }>
}
export type TreinoRevisado = { nome: string; itens: ItemImportado[] }

/** Esquema de resposta (o Gemini devolve JSON já nesse formato). */
const ESQUEMA = {
  type: 'OBJECT',
  properties: {
    nome: { type: 'STRING' },
    itens: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          exId: { type: 'STRING', nullable: true },
          nomeOriginal: { type: 'STRING' },
          grupo: { type: 'STRING', enum: GRUPOS },
          equip: { type: 'STRING', enum: EQUIPS },
          series: { type: 'INTEGER' },
          repMin: { type: 'INTEGER' },
          repMax: { type: 'INTEGER' },
          descanso: { type: 'INTEGER' },
          nota: { type: 'STRING', nullable: true },
        },
        required: ['nomeOriginal', 'series', 'repMin', 'repMax'],
      },
    },
  },
  required: ['nome', 'itens'],
}

export function montarPrompt(lista: Exercicio[], descansoPadrao: number): string {
  const base = lista.map((x) => `${x.id}: ${x.nome} (${x.grupo}, ${x.equip})`).join('\n')
  return `Você recebe prints de uma ficha de treino de musculação (app de academia brasileira).
Extraia TODOS os exercícios na ordem em que aparecem, juntando os prints como uma ficha só.

Para cada exercício:
- nomeOriginal: o nome exatamente como está escrito no print.
- exId: o id da BASE abaixo quando for claramente o mesmo exercício (mesmo movimento e equipamento). Se não houver correspondência clara, use null — não force.
- grupo: um de ${GRUPOS.join(', ')}. equip: um de ${EQUIPS.join(', ')}.
- series: número de séries (padrão 3 se não aparecer).
- repMin e repMax: "8-12" → 8 e 12; "12" → 12 e 12; "10/8/6" → 6 e 10; "falha" → 12 e 15.
- descanso: em segundos ("1'30" ou "1:30" → 90; "60s" → 60). Se não aparecer, use ${descansoPadrao}.
- nota: observações do professor (cadência, drop-set, bi-set, regulagem do banco, pegada…), ou null.
nome: o nome da ficha/treino (ex.: "Treino A – Peito e Tríceps"); se não houver, invente um curto pelo grupo principal.
Ignore aquecimento em esteira/bike e alongamentos.

BASE (id: nome (grupo, equipamento)):
${base}`
}

// ---------- validação do que voltou ----------

/** Número de um campo que pode vir como 12, "12", "8-12" (pega o primeiro) ou "1:30" (vira 90). */
function numero(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null
  if (typeof v !== 'string') return null
  const mmss = v.match(/(\d+)\s*[:']\s*(\d{1,2})/)
  if (mmss) return Number(mmss[1]) * 60 + Number(mmss[2])
  const m = v.match(/\d+(?:[.,]\d+)?/)
  return m ? Number(m[0].replace(',', '.')) : null
}
const inteiro = (v: unknown, padrao: number, min: number, max: number) => {
  const n = numero(v)
  return n === null ? padrao : Math.min(max, Math.max(min, Math.round(n)))
}

/** Tira cercas de código e acha o JSON na resposta. */
export function lerResposta(texto: string): unknown {
  const t = texto.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '')
  try { return JSON.parse(t) } catch { /* tenta o trecho entre chaves */ }
  const a = t.indexOf('{'), b = t.lastIndexOf('}')
  if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b + 1)) } catch { /* cai no erro */ } }
  throw new ErroImportacao('A IA respondeu num formato que não deu para ler. Tente de novo.')
}

/**
 * Confere o JSON da IA contra a base: id que não existe vira busca pelo nome lido; números
 * ficam dentro de limites razoáveis e repMin ≤ repMax.
 */
export function validarTreino(dado: unknown, lista: Exercicio[], descansoPadrao: number): TreinoRevisado {
  const d = dado as Partial<TreinoExtraido> | null
  if (!d || typeof d !== 'object' || !Array.isArray(d.itens)) throw new ErroImportacao('A resposta da IA veio sem a lista de exercícios. Tente de novo.')
  const porId = new Map(lista.map((x) => [x.id, x]))
  const itens: ItemImportado[] = []
  for (const bruto of d.itens as unknown[]) {
    if (!bruto || typeof bruto !== 'object') continue
    const x = bruto as Record<string, unknown>
    const nomeLido = typeof x.nomeOriginal === 'string' ? x.nomeOriginal.trim() : ''
    let ex = typeof x.exId === 'string' ? porId.get(x.exId) ?? null : null
    if (!ex && nomeLido) ex = buscarExercicioPorNome(lista, nomeLido)
    if (!ex && !nomeLido) continue
    const grupo = ex?.grupo ?? (GRUPOS.includes(x.grupo as Grupo) ? (x.grupo as Grupo) : 'Peito')
    const equip = ex?.equip ?? (EQUIPS.includes(x.equip as Equip) ? (x.equip as Equip) : 'Máquina')
    let repMin = inteiro(x.repMin, NaN, 1, 100), repMax = inteiro(x.repMax, NaN, 1, 100)
    if (Number.isNaN(repMin) && Number.isNaN(repMax)) { repMin = 8; repMax = 12 }
    else if (Number.isNaN(repMin)) repMin = repMax
    else if (Number.isNaN(repMax)) repMax = repMin
    if (repMin > repMax) [repMin, repMax] = [repMax, repMin]
    const nota = typeof x.nota === 'string' && x.nota.trim() ? x.nota.trim() : undefined
    itens.push({
      exId: ex?.id ?? null,
      nomeOriginal: nomeLido || ex!.nome,
      grupo, equip,
      series: inteiro(x.series, 3, 1, 10),
      repMin, repMax,
      descanso: inteiro(x.descanso, descansoPadrao, 0, 600),
      ...(nota ? { nota } : {}),
    })
  }
  if (!itens.length) throw new ErroImportacao('Não achei exercícios nesses prints. Confira se a ficha aparece inteira e legível.')
  const nome = typeof d.nome === 'string' && d.nome.trim() ? d.nome.trim().slice(0, 60) : 'Ficha importada'
  return { nome, itens }
}

// ---------- imagens ----------
export type Imagem = { mime: string; dados: string } // base64 sem o prefixo data:

/** Reduz o print (largura até 1280 px, JPEG 0,82) antes de mandar: menos dados e menos tokens. */
export async function comprimir(arq: Blob, largura = 1280, qualidade = 0.82): Promise<Imagem> {
  const bmp = await createImageBitmap(arq)
  const k = Math.min(1, largura / bmp.width, 4096 / bmp.height)
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * k)
  c.height = Math.round(bmp.height * k)
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  bmp.close()
  const blob = await new Promise<Blob>((ok, falha) => c.toBlob((b) => (b ? ok(b) : falha(new ErroImportacao('Não deu para ler uma das imagens.'))), 'image/jpeg', qualidade))
  const url = await new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsDataURL(blob) })
  return { mime: 'image/jpeg', dados: url.slice(url.indexOf(',') + 1) }
}

// ---------- chamada ----------

/** Mensagem amigável para cada falha da API. */
export function mensagemErro(status: number, corpo: string): string {
  if (status === 400 && /API[_ ]KEY|api key/i.test(corpo)) return 'A chave da API do Gemini não é válida. Confira em Ajustes (copie de novo no AI Studio).'
  if (status === 401 || status === 403) return 'A chave da API do Gemini foi recusada. Gere outra no AI Studio e salve em Ajustes.'
  if (status === 429) return 'Limite gratuito do Gemini atingido por agora. Espere um minuto e tente de novo (ou amanhã, se foi o limite do dia).'
  if (status === 413) return 'Imagens grandes demais. Mande menos prints de cada vez.'
  if (status === 404) return 'Não achei um modelo do Gemini disponível para a sua chave (o Google troca os modelos de tempos em tempos). Tente de novo mais tarde.'
  if (status >= 500) return 'O Gemini está instável agora. Tente de novo em alguns instantes.'
  return `O Gemini não aceitou o pedido (erro ${status}). Tente de novo.`
}

/** Quanto esperar o Gemini antes de desistir e avisar. */
export const TEMPO_LIMITE = 90_000

/** "Pensar" não ajuda a ler uma ficha e só demora: pede o mínimo. Cada geração usa um campo diferente. */
export const pensarPouco = (modelo: string) => (/^gemini-2\./.test(modelo) ? { thinkingBudget: 0 } : { thinkingLevel: 'low' })

type RespostaApi = { candidates?: Array<{ finishReason?: string; content?: { parts?: Array<{ text?: string; thought?: boolean }> } }>; promptFeedback?: { blockReason?: string } }
type OpcoesChamada = { cancelar?: AbortSignal; limite?: number; esperar?: (ms: number) => Promise<void> }

/** Manda os prints e devolve o texto (JSON) da resposta. `buscar` = fetch (troca nos testes). */
export async function chamarGemini(imagens: Imagem[], chave: string, prompt: string, buscar: typeof fetch = fetch, o: OpcoesChamada = {}): Promise<string> {
  if (!chave.trim()) throw new ErroImportacao('Falta a chave da API do Gemini. Cole ela em Ajustes › Importar ficha por print.')
  const prazo = AbortSignal.timeout(o.limite ?? TEMPO_LIMITE)
  const sinal = o.cancelar ? AbortSignal.any([prazo, o.cancelar]) : prazo
  const esperar = o.esperar ?? ((ms: number) => new Promise<void>((ok) => setTimeout(ok, ms)))
  const cabecalho = { 'Content-Type': 'application/json', 'x-goog-api-key': chave.trim() }
  const corpo = (modelo: string, pensar: boolean) => JSON.stringify({
    contents: [{ role: 'user', parts: [{ text: prompt }, ...imagens.map((i) => ({ inline_data: { mime_type: i.mime, data: i.dados } }))] }],
    generationConfig: { responseMimeType: 'application/json', responseSchema: ESQUEMA, ...(pensar ? { thinkingConfig: pensarPouco(modelo) } : {}) },
  })
  const tentar = async (modelo: string) => {
    const url = `${BASE_API}models/${modelo}:generateContent`
    let r = await buscar(url, { method: 'POST', headers: cabecalho, body: corpo(modelo, true), signal: sinal })
    // modelo que não aceita o ajuste de "pensar": manda de novo sem ele
    if (r.status === 400 && /think/i.test(await r.clone().text().catch(() => ''))) r = await buscar(url, { method: 'POST', headers: cabecalho, body: corpo(modelo, false), signal: sinal })
    // sobrecarga momentânea do Google: uma segunda tentativa costuma passar
    if (r.status === 503 || r.status === 500) { await esperar(2000); r = await buscar(url, { method: 'POST', headers: cabecalho, body: corpo(modelo, true), signal: sinal }) }
    return r
  }

  let modelo = modeloGemini()
  let j: RespostaApi | null
  try {
    let r = await tentar(modelo)
    if (r.status === 404) {
      // modelo aposentado: pergunta quais existem e tenta o Flash mais novo
      const l = await buscar(`${BASE_API}models?pageSize=1000`, { headers: cabecalho, signal: sinal })
      const novo = l.ok ? escolherModelo(((await l.json().catch(() => null)) as { models?: ModeloApi[] } | null)?.models ?? []) : null
      if (novo && novo !== modelo) { modelo = novo; r = await tentar(modelo) }
    }
    if (!r.ok) throw new ErroImportacao(mensagemErro(r.status, await r.text().catch(() => '')))
    guardarModelo(modelo)
    j = await r.json() as RespostaApi
  } catch (x) {
    if (x instanceof ErroImportacao) throw x
    if (o.cancelar?.aborted) throw new ErroImportacao('Leitura cancelada.')
    if (prazo.aborted) throw new ErroImportacao('O Gemini demorou demais e parei de esperar. Tente de novo; mandar menos prints de cada vez costuma ser mais rápido.')
    throw new ErroImportacao('Sem internet (ou o Google não respondeu). Confira a conexão e tente de novo.')
  }
  const c = j?.candidates?.[0]
  const texto = c?.content?.parts?.filter((p) => !p.thought).map((p) => p.text ?? '').join('') ?? ''
  if (!texto.trim()) {
    if (j?.promptFeedback?.blockReason || c?.finishReason === 'SAFETY') throw new ErroImportacao('O Gemini recusou essas imagens. Tente prints só da ficha.')
    if (c?.finishReason === 'MAX_TOKENS') throw new ErroImportacao('O Gemini se enrolou e a resposta veio cortada. Tente de novo, com menos prints de cada vez.')
    throw new ErroImportacao('O Gemini não devolveu nada. Tente de novo.')
  }
  return texto
}

/** Tudo junto: comprime, manda, lê e confere. */
export async function lerTreinoDosPrints(arquivos: Blob[], chave: string, lista: Exercicio[], descansoPadrao: number, cancelar?: AbortSignal): Promise<TreinoRevisado> {
  const imagens = await Promise.all(arquivos.map((a) => comprimir(a)))
  const texto = await chamarGemini(imagens, chave, montarPrompt(lista, descansoPadrao), fetch, { cancelar })
  return validarTreino(lerResposta(texto), lista, descansoPadrao)
}
