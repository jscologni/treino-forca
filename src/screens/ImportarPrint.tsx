import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, ImagePlus, KeyRound, LoaderCircle, Repeat, Sparkles, Trash2, X } from 'lucide-react'
import { GRUPOS, normalizar, type Grupo } from '../lib/exercicios.ts'
import { ErroImportacao, lerChaveGemini, lerTreinoDosPrints, salvarChaveGemini, type Progresso } from '../lib/importarPrint.ts'
import { avisar } from '../lib/janela.ts'
import { acoes, exercicio, faixaReps, todosExercicios, useEstado, type ItemImportado } from '../lib/store.ts'
import { EscolherExercicio, Num } from '../ui.tsx'

type Print = { arq: File; url: string }

const TEXTO_ETAPA: Record<Progresso['etapa'], (n: number) => string> = {
  preparando: () => 'Preparando as imagens…',
  enviando: () => 'Enviando para o Gemini…',
  pensando: () => 'O Gemini está lendo a ficha…',
  recebendo: (n) => (n ? `Chegando: ${n} exercício${n > 1 ? 's' : ''} até agora…` : 'Chegando a resposta…'),
  'de-novo': () => 'O Gemini travou calado. Tentando de novo de um jeito mais simples…',
  'outro-modelo': () => 'Esse modelo do Gemini não atendeu. Tentando outro…',
  'sobrecarga': () => 'O Gemini está sobrecarregado. Esperando um pouco para tentar de novo…',
}

/** Lê a ficha a partir de prints do app da academia (Gemini) e deixa revisar antes de salvar. */
export function ImportarPrint({ fechar }: { fechar: () => void }) {
  const e = useEstado()
  const [prints, setPrints] = useState<Print[]>([])
  const [chave, setChave] = useState(lerChaveGemini)
  const [chaveNova, setChaveNova] = useState('')
  const [lendo, setLendo] = useState(false)
  const [erro, setErro] = useState('')
  const [nome, setNome] = useState('')
  const [itens, setItens] = useState<ItemImportado[] | null>(null)
  const [destino, setDestino] = useState<string>('nova')
  const [trocando, setTrocando] = useState<number | null>(null)
  const arq = useRef<HTMLInputElement>(null)
  const urls = useRef<string[]>([])
  const parar = useRef<AbortController | null>(null)
  const [segundos, setSegundos] = useState(0)
  const [prog, setProg] = useState<Progresso>({ etapa: 'preparando', exercicios: 0 })

  useEffect(() => () => { urls.current.forEach((u) => URL.revokeObjectURL(u)); parar.current?.abort() }, [])
  useEffect(() => {
    if (!lendo) return
    const inicio = Date.now()
    setSegundos(0)
    const t = setInterval(() => setSegundos(Math.floor((Date.now() - inicio) / 1000)), 1000)
    return () => clearInterval(t)
  }, [lendo])

  const juntar = (fs: FileList | null) => {
    const novos = [...(fs ?? [])].filter((f) => f.type.startsWith('image/')).map((f) => { const url = URL.createObjectURL(f); urls.current.push(url); return { arq: f, url } })
    setPrints((p) => [...p, ...novos].slice(0, 8))
    setErro('')
  }

  const ler = async () => {
    setLendo(true); setErro(''); setProg({ etapa: 'preparando', exercicios: 0 })
    const ctl = new AbortController()
    parar.current = ctl
    try {
      const r = await lerTreinoDosPrints(prints.map((p) => p.arq), chave, todosExercicios(e), e.perfil.descanso, { cancelar: ctl.signal, progresso: (p) => { if (parar.current === ctl) setProg(p) } })
      if (!ctl.signal.aborted) { setNome(r.nome); setItens(r.itens) }
    } catch (x) {
      if (!(x instanceof ErroImportacao && ctl.signal.aborted)) setErro(x instanceof ErroImportacao ? x.message : 'Algo deu errado ao ler os prints. Tente de novo.')
    } finally { if (parar.current === ctl) { parar.current = null; setLendo(false) } }
  }

  // ---------- passo 2: revisão ----------
  if (itens) {
    const mudar = (i: number, p: Partial<ItemImportado>) => setItens(itens.map((x, j) => (j === i ? faixaReps<ItemImportado>({ ...x, ...p }, p) : x)))
    const mover = (i: number, d: number) => {
      const j = i + d
      if (j < 0 || j >= itens.length) return
      const n = [...itens]; [n[i], n[j]] = [n[j], n[i]]; setItens(n)
    }
    if (trocando !== null) return (
      <div className="pilha">
        <button className="btn fantasma pequeno" onClick={() => setTrocando(null)}><X size={16} /> Voltar sem trocar</button>
        <p className="nota">No print: <b>{itens[trocando].nomeOriginal}</b></p>
        <EscolherExercicio escolher={(id) => { const x = exercicio(e, id); mudar(trocando, { exId: id, grupo: x.grupo, equip: x.equip }); setTrocando(null) }} />
      </div>
    )
    const novos = itens.filter((x) => !x.exId).length
    return (
      <div className="pilha">
        <label className="campo"><span>Nome da rotina</span><input value={nome} onChange={(x) => setNome(x.target.value)} /></label>
        <label className="campo"><span>Salvar como</span>
          <select className="campo-select" value={destino} onChange={(x) => setDestino(x.target.value)}>
            <option value="nova">Nova rotina</option>
            {e.rotinas.map((r) => <option key={r.id} value={r.id}>Atualizar: {r.nome}</option>)}
          </select>
        </label>
        {destino !== 'nova' && <p className="nota">Os exercícios dessa rotina serão trocados pelos da ficha. O histórico continua.</p>}
        <p className="nota">{itens.length} exercícios lidos{novos ? ` · ${novos} novo(s) serão criados` : ''}. Confira e corrija o que precisar.</p>
        {itens.map((x, i) => {
          const ex = x.exId ? exercicio(e, x.exId) : null
          const diferente = ex && normalizar(ex.nome) !== normalizar(x.nomeOriginal)
          return (
            <div key={i} className="item-rotina">
              <header>
                <div className="item-import">
                  <b>{ex?.nome ?? x.nomeOriginal}</b>
                  <span className={'selo' + (ex ? '' : ' novo')}>{ex ? 'Base' : 'Novo · será criado'}</span>
                  {diferente && <small>no print: {x.nomeOriginal}</small>}
                </div>
                <span>
                  <button className="icone" aria-label="Subir" onClick={() => mover(i, -1)}><ArrowUp size={18} /></button>
                  <button className="icone" aria-label="Descer" onClick={() => mover(i, 1)}><ArrowDown size={18} /></button>
                  <button className="icone" aria-label="Tirar" onClick={() => setItens(itens.filter((_, j) => j !== i))}><Trash2 size={18} /></button>
                </span>
              </header>
              <div className="dupla">
                <button className="btn fantasma pequeno" onClick={() => setTrocando(i)}><Repeat size={16} /> Trocar</button>
                {!ex && (
                  <select className="campo-select pequeno" aria-label="Grupo" value={x.grupo} onChange={(v) => mudar(i, { grupo: v.target.value as Grupo })}>
                    {GRUPOS.map((g) => <option key={g}>{g}</option>)}
                  </select>
                )}
              </div>
              <div className="grade-num">
                <label>Séries<Num rotulo="séries" valor={x.series} passo={1} min={1} mudar={(n) => mudar(i, { series: n })} /></label>
                <label>Descanso (s)<Num rotulo="descanso" valor={x.descanso} passo={15} mudar={(n) => mudar(i, { descanso: n })} /></label>
                <label>Reps mín.<Num rotulo="reps mínimas" valor={x.repMin} passo={1} min={1} mudar={(n) => mudar(i, { repMin: n })} /></label>
                <label>Reps máx.<Num rotulo="reps máximas" valor={x.repMax} passo={1} min={1} mudar={(n) => mudar(i, { repMax: n })} /></label>
              </div>
              {x.nota !== undefined && (
                <label className="campo"><span>Nota do professor (vai para as anotações do exercício)</span>
                  <input value={x.nota} onChange={(v) => mudar(i, { nota: v.target.value })} />
                </label>
              )}
            </div>
          )
        })}
        <button className="btn" disabled={!itens.length || !nome.trim()} onClick={() => {
          const r = acoes.importarRotina(nome, itens, destino === 'nova' ? null : destino)
          fechar()
          avisar(`“${r.nome}” está em Treinar com ${r.itens.length} exercícios.`, { titulo: 'Rotina salva', tom: 'ok' })
        }}>Salvar rotina</button>
        <button className="btn fantasma" onClick={() => setItens(null)}>Voltar aos prints</button>
      </div>
    )
  }

  // ---------- passo 1: prints ----------
  return (
    <div className="pilha">
      <p className="nota">Tire print da ficha no app da academia (pode ser mais de um, na ordem) e escolha aqui. A IA do Google lê os exercícios, séries, reps e descanso; você confere antes de salvar.</p>
      {!chave && (
        <div className="caixa pilha">
          <p><KeyRound size={16} /> Falta a chave gratuita do Gemini. Gere em <b>aistudio.google.com</b> › <b>Get API key</b> e cole aqui (ou em Ajustes).</p>
          <input className="campo-texto" type="password" autoComplete="off" placeholder="Chave da API do Gemini" value={chaveNova} onChange={(x) => setChaveNova(x.target.value)} />
          <button className="btn fantasma pequeno" disabled={!chaveNova.trim()} onClick={() => { salvarChaveGemini(chaveNova); setChave(lerChaveGemini()); setChaveNova('') }}>Salvar chave</button>
        </div>
      )}
      {prints.length > 0 && (
        <div className="prints">
          {prints.map((p, i) => (
            <figure key={p.url}>
              <img src={p.url} alt={`Print ${i + 1}`} />
              <button className="icone" aria-label={`Tirar print ${i + 1}`} onClick={() => setPrints(prints.filter((_, j) => j !== i))}><X size={16} /></button>
            </figure>
          ))}
        </div>
      )}
      <input ref={arq} type="file" accept="image/*" multiple hidden onChange={(x) => { juntar(x.target.files); x.target.value = '' }} />
      <button className="btn fantasma" disabled={lendo} onClick={() => arq.current?.click()}><ImagePlus size={18} /> {prints.length ? 'Adicionar mais prints' : 'Escolher prints'}</button>
      <button className="btn" disabled={!prints.length || !chave || lendo} onClick={ler}>
        {lendo ? <><LoaderCircle size={18} className="gira" /> Lendo os prints… {segundos} s</> : <><Sparkles size={18} /> Ler treino dos prints</>}
      </button>
      {lendo && (
        <>
          <p className="nota etapa" role="status">{TEXTO_ETAPA[prog.etapa](prog.exercicios)}<br /><small>Costuma levar de 10 a 40 s. Deixe esta tela aberta; se o Gemini travar, eu percebo e tento de novo.</small></p>
          <button className="btn fantasma pequeno" onClick={() => { parar.current?.abort(); parar.current = null; setLendo(false) }}><X size={16} /> Cancelar leitura</button>
        </>
      )}
      {erro && <p className="erro" role="alert">{erro}</p>}
      <p className="nota">Os prints vão para o Google (Gemini) só para ler a ficha. A chave fica só neste celular e não entra no backup.</p>
    </div>
  )
}
