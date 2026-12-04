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
/** Da lista de modelos da API, os que servem para ler imagens, do melhor para o pior:
 *  Flash estável mais novo primeiro, depois os Lite, prévias por último. */
export function escolherModelos(modelos: ModeloApi[]): string[] {
  return modelos
    .filter((m) => m.supportedGenerationMethods?.includes('generateContent'))
    .map((m) => (m.name ?? '').replace(/^models\//, ''))
    .filter((n) => /^gemini-\d+(\.\d+)?-flash/.test(n) && !/tts|image|live|audio|embed|exp|thinking|robotics|computer|native/.test(n))
    .map((n) => ({ n, previa: /preview/.test(n) ? 1 : 0, lite: /lite/.test(n) ? 1 : 0, v: parseFloat(n.slice(7)) }))
    .sort((a, b) => a.previa - b.previa || a.lite - b.lite || b.v - a.v || a.n.length - b.n.length)
    .map((x) => x.n)
}
export const escolherModelo = (modelos: ModeloApi[]): string | null => escolherModelos(modelos)[0] ?? null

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

Responda SOMENTE com o JSON, sem texto antes ou depois, neste formato:
{"nome":"Treino A – Peito","itens":[{"nomeOriginal":"Supino Reto","exId":"supino-reto","grupo":"Peito","equip":"Barra","series":4,"repMin":8,"repMax":12,"descanso":90,"nota":null}]}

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

/** O que o Google escreveu no erro (para a pessoa poder me contar), curto. */
export function detalheGoogle(corpo: string): string {
  let m = ''
  try { m = String((JSON.parse(corpo) as { error?: { message?: string } }).error?.message ?? '') } catch { /* não era JSON */ }
  m = m.replace(/\s+/g, ' ').trim()
  return m.length > 180 ? m.slice(0, 177) + '…' : m
}

/** 429 com "limit: 0": não é excesso de uso, é a chave sem cota grátis para aquele modelo. */
export const semCotaGratis = (status: number, corpo: string) => status === 429 && /limit:\s*0\b|free_tier/i.test(corpo)

/** Mensagem amigável para cada falha da API, com o recado do Google no fim. */
export function mensagemErro(status: number, corpo: string): string {
  const d = detalheGoogle(corpo)
  return d ? `${mensagemBase(status, corpo)} (Google: “${d}”)` : mensagemBase(status, corpo)
}
function mensagemBase(status: number, corpo: string): string {
  if (semCotaGratis(status, corpo)) return 'O Google não está dando cota gratuita para a sua chave nos modelos do Gemini (limite 0). Em aistudio.google.com, veja Uso e limites da chave; criar a chave num projeto novo ou ativar o faturamento resolve.'
  if (status === 400 && /API[_ ]KEY|api key/i.test(corpo)) return 'A chave da API do Gemini não é válida. Apague a chave (embaixo, nesta tela) e cole de novo, copiando do AI Studio.'
  if (status === 401 || status === 403) return 'A chave da API do Gemini foi recusada. Gere outra no AI Studio, apague a antiga (embaixo, nesta tela) e cole a nova.'
  if (status === 429) return 'Limite gratuito do Gemini atingido por agora. Espere um minuto e tente de novo (ou amanhã, se foi o limite do dia).'
  if (status === 413) return 'Imagens grandes demais. Mande menos prints de cada vez.'
  if (status === 404) return 'Não achei um modelo do Gemini disponível para a sua chave (o Google troca os modelos de tempos em tempos). Tente de novo mais tarde.'
  if (status >= 500) return 'O Gemini está instável agora. Tente de novo em alguns instantes.'
  return `O Gemini não aceitou o pedido (erro ${status}). Tente de novo.`
}

/** Tempo máximo da leitura inteira. */
export const TEMPO_LIMITE = 120_000
/** Sem chegar nenhum pedaço da resposta por esse tempo = travou (o Gemini às vezes fica mudo). */
export const TEMPO_PARADO = 40_000
/** Esperas antes de repetir quando o Google diz que o modelo está sobrecarregado. */
const ESPERAS_SOBRECARGA = [2000, 5000]
/** Quantos modelos diferentes tentar, no máximo. */
const MAX_MODELOS = 6

/** "Pensar" não ajuda a ler uma ficha e só demora: pede o mínimo. Cada geração usa um campo diferente.
 *  includeThoughts faz o resumo do pensamento chegar aos poucos — sinal de que não travou. */
export const pensarPouco = (modelo: string) => (/^gemini-2\./.test(modelo) ? { thinkingBudget: 0 } : { thinkingLevel: 'low', includeThoughts: true })

export type Etapa = 'preparando' | 'enviando' | 'pensando' | 'recebendo' | 'de-novo' | 'outro-modelo' | 'sobrecarga'
export type Progresso = { etapa: Etapa; exercicios: number }
type Pedaco = { candidates?: Array<{ finishReason?: string; content?: { parts?: Array<{ text?: string; thought?: boolean }> } }>; promptFeedback?: { blockReason?: string } }
type OpcoesChamada = {
  cancelar?: AbortSignal; limite?: number; parado?: number
  esperar?: (ms: number) => Promise<void>
  progresso?: (p: Progresso) => void
}
/** Jeito de pedir: 1º com "pensar pouco"; se travar, 2º sem nenhum ajuste (o mais simples que existe). */
type Jeito = 'leve' | 'simples'
const PAROU = 'parou'

/** Lê a resposta em streaming (SSE) e junta o texto, sem as partes de "pensamento". */
async function lerFluxo(r: Response, vivo: () => void, aoTexto: (t: string) => void, aoPensar: () => void) {
  if (!r.body) throw new Error('sem corpo')
  const leitor = r.body.getReader()
  const dec = new TextDecoder()
  let buf = '', texto = '', fim: string | undefined, bloqueio: string | undefined
  const linha = (l: string) => {
    l = l.trim()
    if (!l.startsWith('data:')) return
    let j: Pedaco
    try { j = JSON.parse(l.slice(5)) } catch { return }
    const c = j.candidates?.[0]
    for (const p of c?.content?.parts ?? []) {
      if (p.thought) aoPensar()
      else if (p.text) { texto += p.text; aoTexto(texto) }
    }
    fim = c?.finishReason ?? fim
    bloqueio = j.promptFeedback?.blockReason ?? bloqueio
  }
  for (;;) {
    const { value, done } = await leitor.read()
    if (done) break
    vivo()
    buf += dec.decode(value, { stream: true })
    let k: number
    while ((k = buf.indexOf('\n')) >= 0) { linha(buf.slice(0, k)); buf = buf.slice(k + 1) }
  }
  linha(buf)
  return { texto, fim, bloqueio }
}

/** Manda os prints e devolve o texto (JSON) da resposta. `buscar` = fetch (troca nos testes). */
export async function chamarGemini(imagens: Imagem[], chave: string, prompt: string, buscar: typeof fetch = fetch, o: OpcoesChamada = {}): Promise<string> {
  if (!chave.trim()) throw new ErroImportacao('Falta a chave da API do Gemini. Cole ela nesta tela.')
  const prazo = AbortSignal.timeout(o.limite ?? TEMPO_LIMITE)
  const geral = o.cancelar ? AbortSignal.any([prazo, o.cancelar]) : prazo
  const esperar = o.esperar ?? ((ms: number) => new Promise<void>((ok) => setTimeout(ok, ms)))
  const avisa = o.progresso ?? (() => {})
  const cabecalho = { 'Content-Type': 'application/json', 'x-goog-api-key': chave.trim() }
  const partes = [{ text: prompt }, ...imagens.map((i) => ({ inline_data: { mime_type: i.mime, data: i.dados } }))]
  const corpo = (modelo: string, jeito: Jeito, pensar = true) => JSON.stringify({
    contents: [{ role: 'user', parts: partes }],
    ...(jeito === 'leve' ? { generationConfig: { maxOutputTokens: 8192, ...(pensar ? { thinkingConfig: pensarPouco(modelo) } : {}) } } : {}),
  })

  /** Uma tentativa com vigia: se nada chegar por TEMPO_PARADO, aborta e devolve PAROU. */
  const tentar = async (modelo: string, jeito: Jeito): Promise<Response | { texto: string; fim?: string; bloqueio?: string } | typeof PAROU> => {
    const ctl = new AbortController()
    const sinal = AbortSignal.any([geral, ctl.signal])
    let vigia: ReturnType<typeof setTimeout> | undefined
    const vivo = () => { clearTimeout(vigia); vigia = setTimeout(() => ctl.abort(PAROU), (o.parado ?? TEMPO_PARADO) * (jeito === 'simples' ? 2 : 1)) } // sem includeThoughts o pensar vem calado
    const url = `${BASE_API}models/${modelo}:streamGenerateContent?alt=sse`
    const enviar = (pensar = true) => buscar(url, { method: 'POST', headers: cabecalho, body: corpo(modelo, jeito, pensar), signal: sinal })
    vivo()
    try {
      let r = await enviar()
      // modelo que não aceita o ajuste de "pensar": manda de novo sem ele
      if (r.status === 400 && jeito === 'leve' && /think/i.test(await r.clone().text().catch(() => ''))) { vivo(); r = await enviar(false) }
      // sobrecarga momentânea do Google ("high demand"): espera um pouco e tenta mais duas vezes
      for (const ms of ESPERAS_SOBRECARGA) {
        if (r.status !== 503 && r.status !== 500) break
        clearTimeout(vigia)
        avisa({ etapa: 'sobrecarga', exercicios: 0 })
        await esperar(ms)
        vivo()
        r = await enviar()
      }
      if (!r.ok) return r
      avisa({ etapa: 'pensando', exercicios: 0 })
      return await lerFluxo(r, vivo, (t) => avisa({ etapa: 'recebendo', exercicios: (t.match(/"nomeOriginal"/g) ?? []).length }), () => avisa({ etapa: 'pensando', exercicios: 0 }))
    } catch (x) {
      if (ctl.signal.aborted && !geral.aborted) return PAROU
      throw x
    } finally { clearTimeout(vigia) }
  }

  let modelo = modeloGemini()
  const tentados = new Set([modelo])
  let lista: string[] | null = null
  /** Os outros modelos que a chave enxerga, do melhor para o pior (pergunta ao Google uma vez só). */
  const proximo = async (r: Response) => {
    if (!lista) {
      try {
        const l = await buscar(`${BASE_API}models?pageSize=1000`, { headers: cabecalho, signal: geral })
        lista = l.ok ? escolherModelos(((await l.json().catch(() => null)) as { models?: ModeloApi[] } | null)?.models ?? []) : []
      } catch (x) { if (geral.aborted) throw x; lista = [] }
      // o apelido estava vivo mas ocupado: o Flash mais novo da lista é ele mesmo com outro nome,
      // então vai para o fim (tenta antes outra versão, que roda em outros servidores)
      if (modelo === MODELO_PADRAO && r.status !== 404 && lista.length > 1) lista.push(lista.shift()!)
    }
    return lista.find((m) => !tentados.has(m)) ?? null
  }
  // problema do modelo, não da chave: aposentado (404), sem cota/limite (429) ou sobrecarregado (5xx)
  const trocaModelo = (r: Response) => r.status === 404 || r.status === 429 || r.status >= 500
  try {
    avisa({ etapa: 'enviando', exercicios: 0 })
    let res = await tentar(modelo, 'leve')
    while (res instanceof Response && trocaModelo(res) && tentados.size < MAX_MODELOS) {
      const novo = await proximo(res)
      if (!novo) break
      modelo = novo
      tentados.add(novo)
      avisa({ etapa: 'outro-modelo', exercicios: 0 })
      res = await tentar(modelo, 'leve')
    }
    if (res === PAROU) {
      // travou calado: tenta de novo do jeito mais simples (sem nenhum ajuste)
      avisa({ etapa: 'de-novo', exercicios: 0 })
      res = await tentar(modelo, 'simples')
      if (res === PAROU) throw new ErroImportacao('O Gemini ficou sem responder (duas vezes). Isso é instabilidade do Google; tente de novo daqui a alguns minutos.')
    }
    if (res instanceof Response) throw new ErroImportacao(mensagemErro(res.status, await res.text().catch(() => '')))
    guardarModelo(modelo)
    const { texto, fim, bloqueio } = res
    if (!texto.trim()) {
      if (bloqueio || fim === 'SAFETY') throw new ErroImportacao('O Gemini recusou essas imagens. Tente prints só da ficha.')
      if (fim === 'MAX_TOKENS') throw new ErroImportacao('O Gemini se enrolou e a resposta veio cortada. Tente de novo, com menos prints de cada vez.')
      throw new ErroImportacao('O Gemini não devolveu nada. Tente de novo.')
    }
    return texto
  } catch (x) {
    if (x instanceof ErroImportacao) throw x
    if (o.cancelar?.aborted) throw new ErroImportacao('Leitura cancelada.')
    if (prazo.aborted) throw new ErroImportacao('O Gemini demorou demais e parei de esperar. Tente de novo; mandar menos prints de cada vez costuma ser mais rápido.')
    throw new ErroImportacao('Sem internet (ou o Google não respondeu). Confira a conexão e tente de novo.')
  }
}

/** Tudo junto: comprime, manda, lê e confere. */
export async function lerTreinoDosPrints(arquivos: Blob[], chave: string, lista: Exercicio[], descansoPadrao: number, o: { cancelar?: AbortSignal; progresso?: (p: Progresso) => void } = {}): Promise<TreinoRevisado> {
  o.progresso?.({ etapa: 'preparando', exercicios: 0 })
  const imagens = await Promise.all(arquivos.map((a) => comprimir(a)))
  if (o.cancelar?.aborted) throw new ErroImportacao('Leitura cancelada.')
  const texto = await chamarGemini(imagens, chave, montarPrompt(lista, descansoPadrao), fetch, o)
  return validarTreino(lerResposta(texto), lista, descansoPadrao)
}
