import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Minus, Plus, Search, X } from 'lucide-react'
import { EQUIPS, GRUPOS, normalizar, novoExercicio, type Equip, type Grupo } from './lib/exercicios.ts'
import { mudar, todosExercicios, useEstado } from './lib/store.ts'

/** Folha que sobe de baixo (usa <dialog> nativo: Voltar do Android e Esc fecham). */
export function Sheet({ aberto, fechar, titulo, children }: { aberto: boolean; fechar: () => void; titulo: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    if (aberto && !d.open) d.showModal()
    if (!aberto && d.open) d.close()
  }, [aberto])
  return (
    <dialog ref={ref} className="sheet" onClose={fechar} onClick={(e) => e.target === ref.current && fechar()}>
      <div className="sheet-corpo">
        <header className="sheet-topo"><h2>{titulo}</h2><button className="icone" aria-label="Fechar" onClick={fechar}><X /></button></header>
        {aberto && children}
      </div>
    </dialog>
  )
}

const num = (s: string) => Number(s.replace(',', '.'))

const fmt = (n: number) => String(n).replace('.', ',')

/** Campo numérico com − e +. Aceita vírgula. Enquanto digita, campo vazio não vira 0. */
export function Num({ valor, mudar: setar, passo, min = 0, rotulo, largo }: { valor: number; mudar: (n: number) => void; passo: number; min?: number; rotulo: string; largo?: boolean }) {
  const [txt, setTxt] = useState(fmt(valor))
  useEffect(() => { if (txt.trim() === '' || num(txt) !== valor) setTxt(fmt(valor)) }, [valor]) // eslint-disable-line
  const vai = (n: number) => setar(Math.max(min, Math.round(n * 100) / 100))
  return (
    <div className={'num' + (largo ? ' largo' : '')}>
      <button type="button" aria-label={`Menos ${rotulo}`} onClick={() => vai(valor - passo)}><Minus size={16} /></button>
      <input
        aria-label={rotulo} inputMode="decimal" value={txt} onFocus={(e) => e.target.select()}
        onChange={(e) => { setTxt(e.target.value); const n = num(e.target.value); if (e.target.value.trim() !== '' && Number.isFinite(n) && n >= min) vai(n) }}
        onBlur={() => setTxt(fmt(valor))}
      />
      <button type="button" aria-label={`Mais ${rotulo}`} onClick={() => vai(valor + passo)}><Plus size={16} /></button>
    </div>
  )
}

/** Lista de exercícios com busca, filtro por grupo e criação de exercício próprio. */
export function EscolherExercicio({ escolher }: { escolher: (id: string) => void }) {
  const e = useEstado()
  const [q, setQ] = useState('')
  const [g, setG] = useState<Grupo | null>(null)
  const [criando, setCriando] = useState(false)
  const [eq, setEq] = useState<Equip>('Máquina')
  // busca no nome e nos apelidos de ficha ("Leg 45", "Puxada alta", "Sup. Inc. Halt.")
  const nq = normalizar(q)
  const lista = todosExercicios(e).filter((x) => (!g || x.grupo === g) && (!nq || [x.nome, ...(x.apelidos ?? [])].some((y) => normalizar(y).includes(nq))))
  return (
    <div className="escolher">
      <label className="busca"><Search size={18} /><input autoFocus={matchMedia('(pointer: fine)').matches} placeholder="Buscar exercício" value={q} onChange={(x) => setQ(x.target.value)} /></label>
      <div className="chips">
        {GRUPOS.map((x) => <button key={x} className={'chip' + (g === x ? ' on' : '')} onClick={() => setG(g === x ? null : x)}>{x}</button>)}
      </div>
      <ul className="lista-ex">
        {lista.map((x) => (
          <li key={x.id}><button onClick={() => escolher(x.id)}><b>{x.nome}</b><small>{x.grupo} · {x.equip}</small></button></li>
        ))}
        {!lista.length && <li className="vazio">Nada com “{q}”.</li>}
      </ul>
      {criando ? (
        <form className="criar" onSubmit={(x) => {
          x.preventDefault()
          const nome = q.trim()
          if (!nome) return
          const novo = novoExercicio(nome, g ?? 'Peito', eq)
          mudar((s) => ({ ...s, meus: [...s.meus, novo] }))
          escolher(novo.id)
        }}>
          <p>Cria “<b>{q.trim() || '…'}</b>” em <b>{g ?? 'Peito'}</b> (escolha o grupo acima).</p>
          <div className="chips">{EQUIPS.map((x) => <button type="button" key={x} className={'chip' + (eq === x ? ' on' : '')} onClick={() => setEq(x)}>{x}</button>)}</div>
          <button className="btn" disabled={!q.trim()}>Criar e usar</button>
        </form>
      ) : (
        <button className="btn fantasma" onClick={() => setCriando(true)}><Plus size={18} /> Não achei: criar exercício</button>
      )}
    </div>
  )
}
