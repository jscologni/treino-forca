import { useState } from 'react'
import { ArrowDown, ArrowDownUp, ArrowUp, Check, CirclePlay, ImagePlus, Pencil, Play, Plus, Repeat, Sticker, Trash2 } from 'lucide-react'
import { duracao, kg, metaDoAno, proximaRotina, ultimaDaRotina, volume, type Sessao } from '../lib/calc.ts'
import { liberarSom } from '../lib/descanso.ts'
import { confirmar } from '../lib/janela.ts'
import { acoes, exercicio, faixaReps, mudar, urlVideo, useEstado, type ItemRotina, type Rotina } from '../lib/store.ts'
import { EscolherExercicio, Num, Sheet } from '../ui.tsx'
import { CalendarioMes } from './Calendario.tsx'
import { FolhaDoDia } from './Historico.tsx'
import { Figurinha } from './Figurinha.tsx'
import { ImportarPrint } from './ImportarPrint.tsx'

export function Inicio() {
  const e = useEstado()
  const [editar, setEditar] = useState<Rotina | null>(null)
  const [importar, setImportar] = useState(false)
  const [dia, setDia] = useState<Sessao[] | null>(null)
  const [trocarProx, setTrocarProx] = useState(false)
  const [ordem, setOrdem] = useState(false)
  const semana = Date.now() - 7 * 864e5
  const daSemana = e.sessoes.filter((s) => s.inicio >= semana)
  const comecar = (r: Rotina | null) => {
    liberarSom()
    if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission()
    acoes.comecar(r)
  }
  // a seguinte à última feita (na ordem dos cards) ganha o destaque, ou a escolhida à mão
  const sugerida = proximaRotina(e.rotinas, e.sessoes, e.proxima)
  const manual = !!e.proxima && e.proxima === sugerida

  return (
    <main className="inicio">
      <h1 className="titulo">Treinar</h1>
      <div className="resumo-semana">
        <div><b>{daSemana.length}</b><span>treinos em 7 dias</span></div>
        <div><b>{kg(Math.round(daSemana.reduce((t, s) => t + s.itens.reduce((a, it) => a + volume(it), 0), 0)))}</b><span>kg levantados</span></div>
        <div><b>{daSemana.reduce((t, s) => t + (s.kcal ?? 0), 0)}</b><span>kcal</span></div>
      </div>
      <MetaAno sessoes={e.sessoes} meta={e.perfil.metaAno} />

      <div className="secao-linha">
        <h2 className="secao">Rotinas</h2>
        {e.rotinas.length > 1 && <span className="secao-botoes">
          <button className="btn-texto" onClick={() => setOrdem(true)}><ArrowDownUp size={14} /> Ordem</button>
          <button className="btn-texto" onClick={() => setTrocarProx(true)}><Repeat size={14} /> Trocar próximo</button>
        </span>}
      </div>
      {e.rotinas.map((r) => {
        const u = ultimaDaRotina(e.sessoes, r)
        const sug = r.id === sugerida && e.rotinas.length > 1
        return (
          <article key={r.id} className={'rotina' + (sug ? ' sugerida' : '')}>
            <button className="rotina-play" onClick={() => comecar(r)} aria-label={`Começar ${r.nome}${sug ? ' (próximo treino sugerido)' : ''}`}>
              <b>{r.nome}{sug && <span className="pilula-prox">{manual ? 'Próximo · escolhido' : 'Próximo'}</span>}</b>
              <small>{r.itens.map((x) => exercicio(e, x.ex).nome).join(' · ')}</small>
              <small className="quando">{u ? `Última: ${new Date(u.inicio).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' })} · ${duracao(u.fim! - u.inicio)}` : 'Ainda não feita'}</small>
            </button>
            <div className="rotina-acoes">
              <button className="icone" aria-label={`Editar ${r.nome}`} onClick={() => setEditar(r)}><Pencil size={20} /></button>
              <button className="icone play" aria-label={`Começar ${r.nome}`} onClick={() => comecar(r)}><Play size={22} fill="currentColor" /></button>
            </div>
          </article>
        )
      })}
      <div className="dupla">
        <button className="btn fantasma" onClick={() => setEditar({ id: Date.now().toString(36), nome: '', itens: [] })}><Plus size={18} /> Nova rotina</button>
        <button className="btn fantasma" onClick={() => comecar(null)}><Play size={18} /> Treino livre</button>
      </div>
      <button className="btn fantasma" onClick={() => setImportar(true)}><ImagePlus size={18} /> Importar print da ficha</button>

      <CalendarioMes sessoes={e.sessoes} abrir={setDia} />
      <FolhaDoDia dia={dia} fechar={() => setDia(null)} />

      <Sheet aberto={ordem} fechar={() => setOrdem(false)} titulo="Ordem das rotinas">
        <div className="pilha">
          <p className="nota">Use as setas para subir ou descer. O “Próximo” segue esta ordem: depois da última feita vem a de baixo.</p>
          {e.rotinas.map((r, i) => (
            <div key={r.id} className="linha-ordem">
              <span>{r.nome}</span>
              <button className="icone" aria-label={`Subir ${r.nome}`} disabled={i === 0} onClick={() => acoes.moverRotina(r.id, -1)}><ArrowUp size={20} /></button>
              <button className="icone" aria-label={`Descer ${r.nome}`} disabled={i === e.rotinas.length - 1} onClick={() => acoes.moverRotina(r.id, 1)}><ArrowDown size={20} /></button>
            </div>
          ))}
          <button className="btn" onClick={() => setOrdem(false)}>Pronto</button>
        </div>
      </Sheet>
      <Sheet aberto={trocarProx} fechar={() => setTrocarProx(false)} titulo="Próximo treino">
        <div className="pilha">
          <p className="nota">O app segue a ordem dos cards: depois da última rotina feita vem a de baixo (e da última volta para a primeira). Se hoje for outra, escolha aqui. Depois desse treino, ele volta a seguir a ordem.</p>
          {e.rotinas.map((r) => (
            <button key={r.id} className={'opcao' + (r.id === sugerida ? ' on' : '')} onClick={() => { acoes.escolherProxima(r.id); setTrocarProx(false) }}>
              <span>{r.nome}</span>{r.id === sugerida && <Check size={18} />}
            </button>
          ))}
          {e.proxima && <button className="btn fantasma pequeno" onClick={() => { acoes.escolherProxima(null); setTrocarProx(false) }}>Voltar a seguir a ordem</button>}
        </div>
      </Sheet>
      <Sheet aberto={!!editar} fechar={() => setEditar(null)} titulo={editar?.nome ? 'Editar rotina' : 'Nova rotina'}>
        {editar && <EditarRotina inicial={editar} fechar={() => setEditar(null)} />}
      </Sheet>
      <Sheet aberto={importar} fechar={() => setImportar(false)} titulo="Importar ficha">
        <ImportarPrint fechar={() => setImportar(false)} />
      </Sheet>
    </main>
  )
}

function EditarRotina({ inicial, fechar }: { inicial: Rotina; fechar: () => void }) {
  const e = useEstado()
  const [r, setR] = useState(inicial)
  const [escolher, setEscolher] = useState(false)
  // anotações por exercício (as mesmas do card durante o treino); só gravam ao salvar
  const [notas, setNotas] = useState<Record<string, string>>(() => Object.fromEntries(inicial.itens.map((x) => [x.ex, e.notas?.[x.ex] ?? ''])))
  const item = (i: number, p: Partial<ItemRotina>) => setR({ ...r, itens: r.itens.map((x, j) => (j === i ? faixaReps<ItemRotina>({ ...x, ...p }, p) : x)) })
  const mover = (i: number, d: number) => {
    const itens = [...r.itens], j = i + d
    if (j < 0 || j >= itens.length) return
    ;[itens[i], itens[j]] = [itens[j], itens[i]]
    setR({ ...r, itens })
  }
  const existe = e.rotinas.some((x) => x.id === r.id)
  const salvar = () => {
    const obs = r.obs?.trim()
    const rot: Rotina = { id: r.id, nome: r.nome, itens: r.itens, ...(obs ? { obs } : {}) }
    const novas = Object.fromEntries(r.itens.filter((x) => x.ex in notas).map((x) => [x.ex, notas[x.ex].trim()]))
    mudar((s) => ({ ...s, notas: { ...s.notas, ...novas }, rotinas: existe ? s.rotinas.map((x) => (x.id === r.id ? rot : x)) : [...s.rotinas, rot] }))
    fechar()
  }

  if (escolher) return <EscolherExercicio escolher={(ex) => { setR({ ...r, itens: [...r.itens, { ex, series: 3, repMin: 8, repMax: 12, descanso: e.perfil.descanso }] }); setEscolher(false) }} />

  return (
    <div className="pilha">
      <label className="campo"><span>Nome</span><input value={r.nome} placeholder="Ex.: A · Peito e tríceps" onChange={(x) => setR({ ...r, nome: x.target.value })} /></label>
      <label className="campo"><span>Observações do treino</span><textarea rows={2} value={r.obs ?? ''} placeholder="Ex.: aquecer 10 min na esteira antes" onChange={(x) => setR({ ...r, obs: x.target.value })} /></label>
      {r.itens.map((x, i) => (
        <div key={i + x.ex} className="item-rotina">
          <header>
            <b>{exercicio(e, x.ex).nome}</b>
            <span>
              <a className="icone" href={urlVideo(exercicio(e, x.ex), e.videos)} target="_blank" rel="noopener noreferrer" aria-label="Vídeo de execução"><CirclePlay size={18} /></a>
              <button className="icone" aria-label="Subir" onClick={() => mover(i, -1)}><ArrowUp size={18} /></button>
              <button className="icone" aria-label="Descer" onClick={() => mover(i, 1)}><ArrowDown size={18} /></button>
              <button className="icone" aria-label="Tirar" onClick={() => setR({ ...r, itens: r.itens.filter((_, j) => j !== i) })}><Trash2 size={18} /></button>
            </span>
          </header>
          <div className="grade-num">
            <label>Séries<Num rotulo="séries" valor={x.series} passo={1} min={1} mudar={(n) => item(i, { series: n })} /></label>
            <label>Descanso (s)<Num rotulo="descanso" valor={x.descanso} passo={15} mudar={(n) => item(i, { descanso: n })} /></label>
            <label>Reps mín.<Num rotulo="reps mínimas" valor={x.repMin} passo={1} min={1} mudar={(n) => item(i, { repMin: n })} /></label>
            <label>Reps máx.<Num rotulo="reps máximas" valor={x.repMax} passo={1} min={1} mudar={(n) => item(i, { repMax: n })} /></label>
          </div>
          <label className="campo obs-ex"><span>Observações</span><input value={notas[x.ex] ?? e.notas?.[x.ex] ?? ''} placeholder="Ex.: banco no furo 4, pegada aberta" onChange={(v) => setNotas({ ...notas, [x.ex]: v.target.value })} /></label>
        </div>
      ))}
      <button className="btn fantasma" onClick={() => setEscolher(true)}><Plus size={18} /> Exercício</button>
      <button className="btn" disabled={!r.nome.trim() || !r.itens.length} onClick={salvar}>Salvar rotina</button>
      {existe && <button className="btn perigo" onClick={async () => { if (await confirmar(`A rotina “${r.nome}” some da lista. Os treinos já feitos continuam no histórico.`, { titulo: 'Apagar rotina?', ok: 'Apagar' })) { mudar((s) => ({ ...s, rotinas: s.rotinas.filter((x) => x.id !== r.id) })); fechar() } }}><Trash2 size={18} /> Apagar rotina</button>}
    </div>
  )
}

const num1 = (n: number) => n.toFixed(1).replace('.', ',').replace(/,0$/, '')

/** Meta de treinos do ano (Ajustes › Metas): barra até a meta, marca do ritmo e quanto falta. */
function MetaAno({ sessoes, meta }: { sessoes: Sessao[]; meta: number }) {
  const [fig, setFig] = useState(false)
  if (meta <= 0) return null
  const m = metaDoAno(sessoes, meta)
  const batida = m.feitos >= m.meta
  const ritmo = batida ? `Meta de ${m.ano} batida` : m.diferenca >= 0 ? `No ritmo${m.diferenca ? ` · ${m.diferenca} à frente` : ''}` : `${-m.diferenca} atrás do ritmo`
  return (
    <section className="meta-ano" aria-label={`Meta de ${m.ano}: ${m.feitos} de ${m.meta} treinos`}>
      <header><b>Meta {m.ano}</b><span><b>{m.feitos}</b> / {m.meta} treinos</span></header>
      <div className="barra-meta" role="progressbar" aria-valuemin={0} aria-valuemax={m.meta} aria-valuenow={m.feitos}>
        <i style={{ width: `${m.fracao * 100}%` }} />
        {!batida && <em style={{ left: `${Math.min(100, (m.esperado / m.meta) * 100)}%` }} title="onde deveria estar hoje" />}
      </div>
      <div className="meta-rodape">
        <small className={m.diferenca < 0 && !batida ? 'atras' : ''}>{ritmo}{m.faltam > 0 && ` · faltam ${m.faltam} (${num1(m.porSemana)} por semana)`}</small>
        <button className="btn-texto" onClick={() => setFig(true)}><Sticker size={16} /> Figurinha</button>
      </div>
      <Figurinha aberto={fig} fechar={() => setFig(false)} />
    </section>
  )
}
