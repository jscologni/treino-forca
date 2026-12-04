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
await assert.rejects(chamarGemini(img, '', 'p', resp(200, {})), /Falta a chave/)
await assert.rejects(chamarGemini(img, 'k', 'p', resp(429, '')), /Limite gratuito/)
await assert.rejects(chamarGemini(img, 'k', 'p', (async () => { throw new TypeError('Failed to fetch') }) as unknown as typeof fetch), /Sem internet/)
await assert.rejects(chamarGemini(img, 'k', 'p', resp(200, { candidates: [{ finishReason: 'SAFETY' }] })), /recusou/)
let pedido: { url: string; init: RequestInit } | null = null
const ok = (async (url: string, init: RequestInit) => {
  pedido = { url, init }
  return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"nome":"A","itens":[]}' }] } }] }), { status: 200 })
}) as unknown as typeof fetch
assert.equal(await chamarGemini(img, ' minha-chave ', 'p', ok), '{"nome":"A","itens":[]}')
const enviado = pedido as unknown as { url: string; init: RequestInit }
assert.ok(!enviado.url.includes('minha-chave'), 'a chave não vai na URL')
assert.equal((enviado.init.headers as Record<string, string>)['x-goog-api-key'], 'minha-chave')
const body = JSON.parse(String(enviado.init.body))
assert.equal(body.contents[0].parts[1].inline_data.mime_type, 'image/jpeg')
assert.equal(body.generationConfig.responseMimeType, 'application/json')
assert.ok(enviado.url.includes('/models/gemini-flash-latest:generateContent'))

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
  return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"ok":1}' }] } }] }), { status: 200 })
}) as unknown as typeof fetch
assert.equal(await chamarGemini(img, 'k', 'p', aposentado), '{"ok":1}')
assert.equal(urls.length, 3)
assert.ok(urls[2].includes('/models/gemini-3.5-flash:generateContent'))
// ---------- "pensar" pouco, tempo-limite, cancelar, nova tentativa ----------
assert.deepEqual(body.generationConfig.thinkingConfig, { thinkingLevel: 'low' }, 'apelido atual = geração 3+')
assert.deepEqual(pensarPouco('gemini-2.5-flash-lite'), { thinkingBudget: 0 })
// modelo que recusa o ajuste de pensar: tenta de novo sem ele
const corpos: any[] = []
const semPensar = (async (_u: string, init: RequestInit) => {
  const b = JSON.parse(String(init.body)); corpos.push(b)
  if (b.generationConfig.thinkingConfig) return new Response('{"error":{"message":"thinking_level is not supported"}}', { status: 400 })
  return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'pensei', thought: true }, { text: '{"ok":2}' }] } }] }), { status: 200 })
}) as unknown as typeof fetch
assert.equal(await chamarGemini(img, 'k', 'p', semPensar), '{"ok":2}', 'ignora as partes de "pensamento"')
assert.equal(corpos.length, 2)
// 503 passageiro: segunda tentativa
let n503 = 0
const sobrecarga = (async () => (++n503 === 1 ? new Response('', { status: 503 }) : new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"ok":3}' }] } }] }), { status: 200 }))) as unknown as typeof fetch
assert.equal(await chamarGemini(img, 'k', 'p', sobrecarga, { esperar: async () => {} }), '{"ok":3}')
// Gemini que nunca responde: para no tempo-limite e avisa
const travado = ((_u: string, init: RequestInit) => new Promise((_ok, falha) => init.signal!.addEventListener('abort', () => falha(init.signal!.reason)))) as unknown as typeof fetch
const vivo = setInterval(() => {}, 1000) // no Node o AbortSignal.timeout não segura o processo aberto sozinho
await assert.rejects(chamarGemini(img, 'k', 'p', travado, { limite: 50 }), /demorou demais/)
const ctl = new AbortController()
setTimeout(() => ctl.abort(), 20)
await assert.rejects(chamarGemini(img, 'k', 'p', travado, { limite: 5000, cancelar: ctl.signal }), /cancelada/)
clearInterval(vivo)
await assert.rejects(chamarGemini(img, 'k', 'p', resp(200, { candidates: [{ finishReason: 'MAX_TOKENS', content: { parts: [{ text: '...', thought: true }] } }] })), /cortada/)

// sem nenhum modelo servindo: mensagem clara
await assert.rejects(chamarGemini(img, 'k', 'p', (async (url: string) => url.includes('pageSize') ? new Response('{"models":[]}') : new Response('', { status: 404 })) as unknown as typeof fetch), /Não achei um modelo/)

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
