import assert from 'node:assert/strict'
import { EXERCICIOS } from '../src/lib/exercicios.ts'
import { chamarGemini, ErroImportacao, escolherModelo, pensarPouco, lerResposta, mensagemErro, montarPrompt, validarTreino } from '../src/lib/importarPrint.ts'

// ---------- lerResposta ----------
assert.deepEqual(lerResposta('{"nome":"A","itens":[]}'), { nome: 'A', itens: [] })
assert.deepEqual(lerResposta('```json\n{"nome":"A","itens":[]}\n```'), { nome: 'A', itens: [] })
assert.deepEqual(lerResposta('Aqui está:\n{"nome":"B","itens":[]} fim'), { nome: 'B', itens: [] })
assert.throws(() => lerResposta('não sei'), ErroImportacao)

// ---------- validarTreino ----------
const resposta = {
  nome: '  Treino A – Peito e Tríceps ',
  itens: [
    { exId: 'supino-inclinado-h', nomeOriginal: 'Supino Inc. Halt.', grupo: 'Peito', equip: 'Halteres', series: 4, repMin: 8, repMax: 12, descanso: 90 },
    { exId: 'id-que-nao-existe', nomeOriginal: 'Leg 45', grupo: 'Pernas', equip: 'Máquina', series: 3, repMin: 12, repMax: 10, descanso: 120 }, // id inventado + faixa invertida
    { exId: null, nomeOriginal: 'Tríceps Francês Polia', grupo: 'Tríceps', equip: 'Polia', series: '3', repMin: '10-12', repMax: null, descanso: "1'30", nota: '  cadência 3-1-1 ' },
    { exId: null, nomeOriginal: 'Burpee com salto', grupo: 'Inventado', equip: 'Nave', series: 0, repMin: 0, repMax: 500, descanso: -5 }, // não existe: vira novo
    { nomeOriginal: '', exId: null }, // vazio: ignora
    'lixo',
  ],
}
const r = validarTreino(resposta, EXERCICIOS, 75)
assert.equal(r.nome, 'Treino A – Peito e Tríceps')
assert.equal(r.itens.length, 4)
const [a, b, c, d] = r.itens
assert.deepEqual([a.exId, a.series, a.repMin, a.repMax, a.descanso], ['supino-inclinado-h', 4, 8, 12, 90])
assert.equal(b.exId, 'leg-press', 'id inexistente: casa pelo nome lido')
assert.deepEqual([b.repMin, b.repMax], [10, 12], 'repMin ≤ repMax')
assert.equal(c.exId, 'triceps-frances-polia')
assert.deepEqual([c.series, c.repMin, c.repMax, c.descanso, c.nota], [3, 10, 10, 90, 'cadência 3-1-1'])
assert.equal(d.exId, null, 'sem correspondência: exercício novo')
assert.deepEqual([d.grupo, d.equip, d.series, d.repMin, d.repMax, d.descanso], ['Peito', 'Máquina', 1, 1, 100, 0], 'números dentro dos limites')
// sem descanso no print: usa o padrão do perfil
assert.equal(validarTreino({ nome: 'X', itens: [{ nomeOriginal: 'Extensora', series: 3, repMin: 10, repMax: 12 }] }, EXERCICIOS, 75).itens[0].descanso, 75)
// formatos ruins
assert.throws(() => validarTreino({ nome: 'X' }, EXERCICIOS, 90), ErroImportacao)
assert.throws(() => validarTreino(null, EXERCICIOS, 90), ErroImportacao)
assert.throws(() => validarTreino({ nome: 'X', itens: [] }, EXERCICIOS, 90), /Não achei exercícios/)
assert.equal(validarTreino({ nome: '', itens: [{ nomeOriginal: 'Leg 45' }] }, EXERCICIOS, 90).nome, 'Ficha importada')

// ---------- prompt ----------
const p = montarPrompt(EXERCICIOS, 90)
assert.ok(p.includes('supino-inclinado-h: Supino inclinado com halteres (Peito, Halteres)'))
assert.ok(p.includes('use 90'))

// ---------- erros da API ----------
assert.match(mensagemErro(400, '{"error":{"message":"API key not valid"}}'), /chave .* não é válida/)
assert.match(mensagemErro(403, ''), /recusada/)
assert.match(mensagemErro(429, ''), /Limite gratuito/)
assert.match(mensagemErro(503, ''), /instável/)

// ---------- chamada (fetch falso: nada sai da máquina) ----------
const img = [{ mime: 'image/jpeg', dados: 'AAAA' }]
const resp = (status: number, corpo: unknown) => (async () => new Response(typeof corpo === 'string' ? corpo : JSON.stringify(corpo), { status })) as unknown as typeof fetch
/** Resposta em streaming (SSE), um evento por pedaço, como a API manda. */
const sse = (...pedacos: unknown[]) => new Response(pedacos.map((x) => `data: ${JSON.stringify(x)}\r\n\r\n`).join(''), { status: 200, headers: { 'Content-Type': 'text/event-stream' } })
const txt = (t: string, extra: object = {}) => ({ candidates: [{ content: { parts: [{ text: t }] }, ...extra }] })
const vivo = setInterval(() => {}, 1000) // no Node os timers do AbortSignal não seguram o processo aberto sozinhos

await assert.rejects(chamarGemini(img, '', 'p', resp(200, {})), /Falta a chave/)
await assert.rejects(chamarGemini(img, 'k', 'p', resp(429, '')), /Limite gratuito/)
await assert.rejects(chamarGemini(img, 'k', 'p', (async () => { throw new TypeError('Failed to fetch') }) as unknown as typeof fetch), /Sem internet/)
await assert.rejects(chamarGemini(img, 'k', 'p', (async () => sse({ promptFeedback: { blockReason: 'SAFETY' } })) as unknown as typeof fetch), /recusou/)
let pedido: { url: string; init: RequestInit } | null = null
const etapas: string[] = []
const ok = (async (url: string, init: RequestInit) => {
  pedido = { url, init }
  // pedaços cortados no meio de propósito + resumo do "pensamento" que não entra no texto
  return sse({ candidates: [{ content: { parts: [{ text: 'olhando a ficha', thought: true }] } }] }, txt('{"nome":"A","itens":[{"nomeOriginal":"X"},'), txt('{"nomeOriginal":"Y"}]}', { finishReason: 'STOP' }))
}) as unknown as typeof fetch
assert.equal(await chamarGemini(img, ' minha-chave ', 'p', ok, { progresso: (p) => etapas.push(`${p.etapa}:${p.exercicios}`) }), '{"nome":"A","itens":[{"nomeOriginal":"X"},{"nomeOriginal":"Y"}]}')
assert.deepEqual([...new Set(etapas)], ['enviando:0', 'pensando:0', 'recebendo:1', 'recebendo:2'], 'mostra o progresso')
const enviado = pedido as unknown as { url: string; init: RequestInit }
assert.ok(!enviado.url.includes('minha-chave'), 'a chave não vai na URL')
assert.equal((enviado.init.headers as Record<string, string>)['x-goog-api-key'], 'minha-chave')
assert.ok(enviado.url.endsWith('/models/gemini-flash-latest:streamGenerateContent?alt=sse'))
const body = JSON.parse(String(enviado.init.body))
assert.equal(body.contents[0].parts[1].inline_data.mime_type, 'image/jpeg')
assert.equal(body.generationConfig.responseSchema, undefined, 'sem esquema: esquema + pensar trava o Gemini 3.5')
assert.equal(body.generationConfig.responseMimeType, undefined)
assert.deepEqual(body.generationConfig.thinkingConfig, { thinkingLevel: 'low', includeThoughts: true }, 'apelido atual = geração 3+')
assert.deepEqual(pensarPouco('gemini-2.5-flash-lite'), { thinkingBudget: 0 })

// ---------- modelo aposentado (404): escolhe outro pela lista da API ----------
const lista = [
  { name: 'models/gemini-2.5-flash-lite', supportedGenerationMethods: ['generateContent'] },
  { name: 'models/gemini-3.5-flash', supportedGenerationMethods: ['generateContent', 'countTokens'] },
  { name: 'models/gemini-3.8-flash-preview-09-2026', supportedGenerationMethods: ['generateContent'] },
  { name: 'models/gemini-3.5-flash-preview-tts', supportedGenerationMethods: ['generateContent'] },
  { name: 'models/gemini-3.5-pro', supportedGenerationMethods: ['generateContent'] },
  { name: 'models/text-embedding-004', supportedGenerationMethods: ['embedContent'] },
]
assert.equal(escolherModelo(lista), 'gemini-3.5-flash', 'Flash estável mais novo, sem lite/preview/tts/pro')
assert.equal(escolherModelo(lista.filter((m) => m.name !== 'models/gemini-3.5-flash')), 'gemini-2.5-flash-lite', 'estável lite antes de preview')
assert.equal(escolherModelo([]), null)
const urls: string[] = []
const aposentado = (async (url: string, init: RequestInit) => {
  urls.push(url)
  assert.equal((init.headers as Record<string, string>)['x-goog-api-key'], 'k')
  if (url.endsWith('/models?pageSize=1000')) return new Response(JSON.stringify({ models: lista }), { status: 200 })
  if (url.includes('gemini-flash-latest')) return new Response('{"error":{"code":404}}', { status: 404 })
  return sse(txt('{"ok":1}'))
}) as unknown as typeof fetch
assert.equal(await chamarGemini(img, 'k', 'p', aposentado), '{"ok":1}')
assert.equal(urls.length, 3)
assert.ok(urls[2].includes('/models/gemini-3.5-flash:streamGenerateContent'))
// sem nenhum modelo servindo: mensagem clara
await assert.rejects(chamarGemini(img, 'k', 'p', (async (url: string) => url.includes('pageSize') ? new Response('{"models":[]}') : new Response('', { status: 404 })) as unknown as typeof fetch), /Não achei um modelo/)
// chave sem cota grátis num modelo (429 "limit: 0"): passa para o próximo da lista
const SEM_COTA = '{"error":{"code":429,"message":"Quota exceeded for metric: generate_content_free_tier_requests, limit: 0, model: gemini-x"}}'
{
  const chamados: string[] = []
  let gerou = 0
  const cota = (async (url: string) => {
    if (url.includes('pageSize')) return new Response(JSON.stringify({ models: lista }))
    chamados.push(url.split('/models/')[1].split(':')[0])
    return ++gerou === 1 ? new Response(SEM_COTA, { status: 429 }) : sse(txt('{"ok":5}'))
  }) as unknown as typeof fetch
  const etapas3: string[] = []
  assert.equal(await chamarGemini(img, 'k', 'p', cota, { progresso: (p) => etapas3.push(p.etapa) }), '{"ok":5}')
  assert.equal(chamados.length, 2)
  assert.notEqual(chamados[0], chamados[1], 'tentou outro modelo')
  assert.ok(etapas3.includes('outro-modelo'))
}
{
  // nenhum modelo com cota: explica e mostra o recado do Google; para em 4 modelos
  let n = 0
  const nenhum = (async (url: string) => url.includes('pageSize') ? new Response(JSON.stringify({ models: lista })) : (n++, new Response(SEM_COTA, { status: 429 }))) as unknown as typeof fetch
  await assert.rejects(chamarGemini(img, 'k', 'p', nenhum), (e: Error) => /cota gratuita/.test(e.message) && /Google: “Quota exceeded/.test(e.message))
  assert.ok(n >= 2 && n <= 6, `tentou ${n} modelos`)
}
{
  // apelido sobrecarregado (503): espera, repete, e depois vai para OUTRA versão, não o Flash igual ao apelido
  const chamados: string[] = []
  const esperas: number[] = []
  const ocupado = (async (url: string) => {
    if (url.includes('pageSize')) return new Response(JSON.stringify({ models: lista }))
    const m = url.split('/models/')[1].split(':')[0]
    chamados.push(m)
    return m === 'gemini-flash-latest' || m === 'gemini-3.5-flash' ? new Response('{"error":{"code":503,"message":"high demand"}}', { status: 503 }) : sse(txt('{"ok":6}'))
  }) as unknown as typeof fetch
  ;(globalThis as any).localStorage?.removeItem?.('treino-forca-gemini-modelo')
  assert.equal(await chamarGemini(img, 'k', 'p', ocupado, { esperar: async (ms) => { esperas.push(ms) } }), '{"ok":6}')
  assert.deepEqual(chamados.slice(0, 3), ['gemini-flash-latest', 'gemini-flash-latest', 'gemini-flash-latest'], '3 tentativas no mesmo modelo')
  assert.deepEqual(esperas.slice(0, 2), [2000, 5000])
  assert.notEqual(chamados[3], 'gemini-3.5-flash', 'não troca pelo mesmo Flash do apelido')
  ;(globalThis as any).localStorage?.removeItem?.('treino-forca-gemini-modelo')
}
assert.match(mensagemErro(500, '{"error":{"message":"Internal error"}}'), /instável.*Google: “Internal error”/)

// ---------- modelo que recusa o ajuste de pensar: tenta de novo sem ele ----------
const corpos: any[] = []
const semPensar = (async (_u: string, init: RequestInit) => {
  const b = JSON.parse(String(init.body)); corpos.push(b)
  if (b.generationConfig?.thinkingConfig) return new Response('{"error":{"message":"thinking_level is not supported"}}', { status: 400 })
  return sse(txt('{"ok":2}'))
}) as unknown as typeof fetch
assert.equal(await chamarGemini(img, 'k', 'p', semPensar), '{"ok":2}')
assert.equal(corpos.length, 2)
// 503 passageiro: segunda tentativa
let n503 = 0
const sobrecarga = (async () => (++n503 === 1 ? new Response('', { status: 503 }) : sse(txt('{"ok":3}')))) as unknown as typeof fetch
assert.equal(await chamarGemini(img, 'k', 'p', sobrecarga, { esperar: async () => {} }), '{"ok":3}')
await assert.rejects(chamarGemini(img, 'k', 'p', (async () => sse({ candidates: [{ finishReason: 'MAX_TOKENS', content: { parts: [{ text: '...', thought: true }] } }] })) as unknown as typeof fetch), /cortada/)

// ---------- Gemini mudo (o defeito real): o vigia percebe e tenta do jeito simples ----------
const mudo = (init: RequestInit) => new Promise<Response>((_ok, falha) => init.signal!.addEventListener('abort', () => falha(init.signal!.reason)))
const jeitos: string[] = []
const travaNoLeve = (async (_u: string, init: RequestInit) => {
  const b = JSON.parse(String(init.body))
  jeitos.push(b.generationConfig ? 'leve' : 'simples')
  return b.generationConfig ? mudo(init) : sse(txt('{"ok":4}'))
}) as unknown as typeof fetch
const etapas2: string[] = []
assert.equal(await chamarGemini(img, 'k', 'p', travaNoLeve, { parado: 30, progresso: (p) => etapas2.push(p.etapa) }), '{"ok":4}')
assert.deepEqual(jeitos, ['leve', 'simples'])
assert.ok(etapas2.includes('de-novo'))
// resposta que começa e depois para no meio: também conta como travada
const paraNoMeio = (async (_u: string, init: RequestInit) => new Response(new ReadableStream({
  start(c) { c.enqueue(new TextEncoder().encode(`data: ${JSON.stringify(txt('{"nome":'))}\n\n`)); init.signal!.addEventListener('abort', () => c.error(init.signal!.reason)) },
}), { status: 200 })) as unknown as typeof fetch
await assert.rejects(chamarGemini(img, 'k', 'p', paraNoMeio, { parado: 30 }), /sem responder \(duas vezes\)/)
// tempo total e cancelar
await assert.rejects(chamarGemini(img, 'k', 'p', ((_u: string, i: RequestInit) => mudo(i)) as unknown as typeof fetch, { limite: 50, parado: 5000 }), /demorou demais/)
const ctl = new AbortController()
setTimeout(() => ctl.abort(), 20)
await assert.rejects(chamarGemini(img, 'k', 'p', ((_u: string, i: RequestInit) => mudo(i)) as unknown as typeof fetch, { cancelar: ctl.signal }), /cancelada/)
clearInterval(vivo)

// ---------- salvar a rotina importada (store com localStorage de mentira) ----------
const mem = new Map<string, string>()
;(globalThis as any).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) }
const { acoes, ler } = await import('../src/lib/store.ts')
const rot = acoes.importarRotina('Ficha nova', r.itens, null)
let e = ler()
assert.equal(e.rotinas.at(-1)!.id, rot.id)
assert.equal(e.meus.length, 1, 'só o exercício sem correspondência vira "meu"')
assert.equal(e.meus[0].nome, 'Burpee com salto')
assert.equal(rot.itens[3].ex, e.meus[0].id)
assert.equal(e.notas['triceps-frances-polia'], 'cadência 3-1-1')
// atualizar rotina existente: mesmo id, exercícios trocados
const antes = e.rotinas.length
acoes.importarRotina('Treino A novo', [r.itens[0]], 'a')
e = ler()
assert.equal(e.rotinas.length, antes)
assert.deepEqual(e.rotinas.find((x) => x.id === 'a')!.itens.map((x) => x.ex), ['supino-inclinado-h'])
// a chave do Gemini nunca entra no estado salvo (e portanto no backup)
mem.set('treino-forca-gemini-key', 'segredo')
acoes.nota('extensora', 'x')
assert.ok(!mem.get('treino-forca')!.includes('segredo'))
// vídeo: link próprio só se for web
const { urlVideo } = await import('../src/lib/store.ts')
const ext = EXERCICIOS.find((x) => x.id === 'extensora')!
assert.match(urlVideo(ext), /^https:\/\/www\.youtube\.com\/results\?search_query=.*Cadeira%20extensora/)
assert.equal(urlVideo(ext, { extensora: 'https://youtu.be/abc' }), 'https://youtu.be/abc')
assert.match(urlVideo(ext, { extensora: 'javascript:alert(1)' }), /youtube\.com\/results/)
acoes.video('extensora', ' https://youtu.be/xyz ')
assert.equal(ler().videos.extensora, 'https://youtu.be/xyz')
acoes.video('extensora', '')
assert.ok(!('extensora' in ler().videos))

console.log('importarPrint ok')
