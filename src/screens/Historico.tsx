import { useMemo, useState } from 'react'
import { Check, Download, Flame, Plus, Sticker, Timer, Trash2, Trophy } from 'lucide-react'
import { duracao, kg, metaDoAno, recordes, rm1, RM1_MAX, validas, volume, type Sessao } from '../lib/calc.ts'
import { confirmar } from '../lib/janela.ts'
import { acoes, baixar, exercicio, ler, useEstado } from '../lib/store.ts'
import { Num, Sheet } from '../ui.tsx'
import { CalendarioMes } from './Calendario.tsx'
import { Figurinha } from './Figurinha.tsx'

const data = (t: number) => new Date(t).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', year: '2-digit' })

export async function baixarFIT(s: Sessao) {
  const { gerarFIT } = await import('../lib/fit.ts') // SDK da Garmin só carrega quando precisa
  const bytes = gerarFIT(s, (id) => exercicio(ler(), id))
  const d = new Date(s.inicio)
  baixar(new Blob([bytes as BlobPart], { type: 'application/octet-stream' }), `musculacao-${d.toLocaleDateString("sv")}-${String(d.getHours()).padStart(2, '0')}h${String(d.getMinutes()).padStart(2, '0')}.fit`)
}

/** Detalhe de um treino: números, recordes, séries e o botão do .FIT. */
export function DetalheSessao({ s, apagar }: { s: Sessao; apagar?: () => void }) {
  const e = useEstado()
  const antes = e.sessoes.filter((x) => x.inicio < s.inicio)
  const rec = recordes(antes, s)
  return (
    <div className="pilha">
      <div className="resumo-semana">
        <div><b>{duracao((s.fim ?? s.inicio) - s.inicio)}</b><span><Timer size={12} /> duração</span></div>
        <div><b>{kg(Math.round(s.itens.reduce((t, it) => t + volume(it), 0)))}</b><span>kg volume</span></div>
        <div><b>{s.kcal ?? '–'}</b><span><Flame size={12} /> kcal</span></div>
      </div>
      {rec.length > 0 && (
        <div className="recordes">
          {rec.map((r, i) => <p key={i}><Trophy size={16} /> <b>{exercicio(e, r.ex).nome}</b>: {r.tipo === 'Volume' ? 'volume' : r.tipo === '1RM' ? '1RM estimado' : 'carga'} {kg(Math.round(r.valor * 10) / 10)} kg <small>(antes {kg(Math.round(r.antes * 10) / 10)})</small></p>)}
        </div>
      )}
      {s.itens.map((it, i) => (
        <section key={i} className="det-ex">
          <h3>{exercicio(e, it.ex).nome}</h3>
          <table>
            <thead><tr><th>#</th><th>kg</th><th>reps</th><th>1RM est.</th></tr></thead>
            <tbody>
              {it.series.map((x, j) => (
                <tr key={j} className={x.aquec ? 'aquec' : ''}>
                  <td>{x.aquec ? 'A' : j + 1 - it.series.slice(0, j).filter((y) => y.aquec).length}</td><td>{kg(x.kg)}</td><td>{x.reps}</td>
                  <td>{x.aquec ? '' : kg(Math.round(rm1(x.kg, x.reps)))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
      {s.manual
        ? <p className="nota">Registrado depois, no Histórico: conta para a meta e o calendário, sem séries.</p>
        : <button className="btn" onClick={() => baixarFIT(s)}><Download size={18} /> Baixar .FIT para o Garmin Connect</button>}
      {apagar && <button className="btn perigo" onClick={async () => { if (await confirmar('Ele some do histórico e dos gráficos de progresso. Não tem como desfazer.', { titulo: 'Apagar treino?', ok: 'Apagar' })) apagar() }}><Trash2 size={18} /> Apagar treino</button>}
    </div>
  )
}

/** Folha com o(s) treino(s) de um dia; com mais de um, dá para alternar. */
export function FolhaDoDia({ dia, fechar, podeApagar }: { dia: Sessao[] | null; fechar: () => void; podeApagar?: boolean }) {
  const [i, setI] = useState(0)
  const s = dia?.[Math.min(i, dia.length - 1)] ?? null
  const sair = () => { setI(0); fechar() }
  return (
    <Sheet aberto={!!s} fechar={sair} titulo={s ? `${s.nome} · ${data(s.inicio)}` : ''}>
      {s && dia!.length > 1 && (
        <div className="chips" role="tablist">
          {dia!.map((x, j) => <button key={x.id} role="tab" aria-selected={x === s} className={'chip' + (x === s ? ' on' : '')} onClick={() => setI(j)}>{x.nome} · {new Date(x.inicio).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</button>)}
        </div>
      )}
      {s && <DetalheSessao s={s} apagar={podeApagar ? () => { acoes.apagarSessao(s.id); sair() } : undefined} />}
    </Sheet>
  )
}

const mesmoDia = (a: Date, t: number) => { const b = new Date(t); return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate() }

/** Registrar um treino feito num dia: escolhe a rotina (ou dá um nome) e a duração. */
function RegistrarTreino({ dia, pronto }: { dia: Date; pronto: () => void }) {
  const e = useEstado()
  const [rot, setRot] = useState<string | null>(e.rotinas[0]?.id ?? null)
  const [nome, setNome] = useState('')
  const [min, setMin] = useState(60)
  const r = e.rotinas.find((x) => x.id === rot)
  const ok = !!r || !!nome.trim()
  return (
    <div className="pilha">
      <p className="nota">Qual treino você fez?</p>
      {e.rotinas.map((x) => (
        <button key={x.id} className={'opcao' + (x.id === rot ? ' on' : '')} onClick={() => setRot(x.id)}><span>{x.nome}</span>{x.id === rot && <Check size={18} />}</button>
      ))}
      <button className={'opcao' + (rot === null ? ' on' : '')} onClick={() => setRot(null)}><span>Outro treino</span>{rot === null && <Check size={18} />}</button>
      {rot === null && <label className="campo"><span>Nome</span><input value={nome} placeholder="Ex.: Corrida, Funcional, Pernas" onChange={(x) => setNome(x.target.value)} /></label>}
      <div className="linha-num"><span>Duração (min)</span><Num rotulo="duração em minutos" valor={min} passo={5} min={5} mudar={setMin} /></div>
      <button className="btn" disabled={!ok} onClick={() => { acoes.registrarFeito(dia, r?.nome ?? nome, r?.id, min); pronto() }}><Check size={18} /> Registrar treino</button>
    </div>
  )
}

/** Um dia do calendário do Histórico: os treinos dele (se houver) e registrar mais um. */
function DiaHistorico({ dia, fechar }: { dia: Date | null; fechar: () => void }) {
  const e = useEstado()
  const [i, setI] = useState(0)
  const [novo, setNovo] = useState(false)
  const [fig, setFig] = useState(false)
  const doDia = dia ? e.sessoes.filter((s) => mesmoDia(dia, s.inicio)).sort((a, b) => b.inicio - a.inicio) : []
  const s = doDia[Math.min(i, doDia.length - 1)] ?? null
  const sair = () => { setI(0); setNovo(false); fechar() }
  const registrando = novo || !doDia.length
  const m = metaDoAno(e.sessoes, e.perfil.metaAno)
  const titulo = dia ? dia.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' }) : ''
  return (
    <Sheet aberto={!!dia} fechar={sair} titulo={registrando ? `Registrar · ${titulo}` : titulo}>
      {dia && registrando && <RegistrarTreino dia={dia} pronto={() => { setNovo(false); setI(0) }} />}
      {dia && !registrando && s && (
        <div className="pilha">
          {doDia.length > 1 && (
            <div className="chips" role="tablist">
              {doDia.map((x, j) => <button key={x.id} role="tab" aria-selected={x === s} className={'chip' + (x === s ? ' on' : '')} onClick={() => setI(j)}>{x.nome}</button>)}
            </div>
          )}
          <h3 className="nome-sessao">{s.nome}</h3>
          {e.perfil.metaAno > 0 && dia.getFullYear() === m.ano && (
            <div className="linha-num"><span>Meta {m.ano}: <b>{m.feitos}/{m.meta}</b></span><button className="btn-texto" onClick={() => setFig(true)}><Sticker size={16} /> Figurinha</button></div>
          )}
          <DetalheSessao s={s} apagar={() => { acoes.apagarSessao(s.id); setI(0) }} />
          <button className="btn fantasma" onClick={() => setNovo(true)}><Plus size={18} /> Registrar outro treino neste dia</button>
        </div>
      )}
      <Figurinha aberto={fig} fechar={() => setFig(false)} />
    </Sheet>
  )
}

export function Historico() {
  const e = useEstado()
  const [aberta, setAberta] = useState<Sessao[] | null>(null)
  const [dia, setDia] = useState<Date | null>(null)
  const lista = [...e.sessoes].reverse()
  return (
    <main className="historico">
      <h1 className="titulo">Histórico</h1>
      <CalendarioMes sessoes={e.sessoes} abrir={(_, d) => setDia(d)} todosOsDias />
      <p className="nota">Toque num dia para ver o treino ou registrar um que ficou de fora.</p>
      {!lista.length && <p className="nota">Nenhum treino salvo ainda.</p>}
      <ul className="lista-sessoes">
        {lista.map((s) => (
          <li key={s.id}>
            <button onClick={() => setAberta([s])}>
              <b>{s.nome}</b>
              <small>{data(s.inicio)} · {duracao(s.fim! - s.inicio)} · {s.manual ? 'registrado depois' : `${s.itens.reduce((t, it) => t + validas(it).length, 0)} séries · ${kg(Math.round(s.itens.reduce((t, it) => t + volume(it), 0)))} kg`}{s.kcal ? ` · ${s.kcal} kcal` : ''}</small>
            </button>
          </li>
        ))}
      </ul>
      <FolhaDoDia dia={aberta} fechar={() => setAberta(null)} podeApagar />
      <DiaHistorico dia={dia} fechar={() => setDia(null)} />
    </main>
  )
}

type Ponto = { t: number; rm: number; kg: number; reps: number; vol: number }

export function Progresso() {
  const e = useEstado()
  const feitos = useMemo(() => {
    const m = new Map<string, number>()
    e.sessoes.forEach((s) => s.itens.forEach((it) => validas(it).length && m.set(it.ex, (m.get(it.ex) ?? 0) + 1)))
    return [...m].sort((a, b) => b[1] - a[1]).map(([id]) => id)
  }, [e.sessoes])
  const [ex, setEx] = useState<string | null>(null)
  const atual = ex ?? feitos[0]
  const pontos: Ponto[] = e.sessoes.flatMap((s) => s.itens.filter((it) => it.ex === atual && validas(it).length).map((it) => {
    // melhor série: maior 1RM estimado; empate (ex.: tudo acima de 15 reps) → maior carga, depois mais reps
    const v = validas(it), melhor = v.reduce((a, b) => {
      const d = rm1(b.kg, b.reps) - rm1(a.kg, a.reps)
      return d > 0 || (d === 0 && (b.kg > a.kg || (b.kg === a.kg && b.reps > a.reps))) ? b : a
    })
    return { t: s.inicio, rm: rm1(melhor.kg, melhor.reps), kg: melhor.kg, reps: melhor.reps, vol: volume(it) }
  }))
  // se alguma vez passou de 15 reps, o 1RM estimado não vale: mostra a carga
  const porCarga = pontos.some((p) => p.rm === 0)

  return (
    <main className="progresso">
      <h1 className="titulo">Progresso</h1>
      {!feitos.length ? <p className="nota">Faça alguns treinos para ver a evolução de cada exercício.</p> : (
        <>
          <select className="campo-select" value={atual} onChange={(x) => setEx(x.target.value)} aria-label="Exercício">
            {feitos.map((id) => <option key={id} value={id}>{exercicio(e, id).nome}</option>)}
          </select>
          <div className="resumo-semana">
            <div><b>{Math.max(...pontos.map((p) => p.rm)) ? kg(Math.round(Math.max(...pontos.map((p) => p.rm)))) : '–'}</b><span>melhor 1RM est.</span></div>
            <div><b>{kg(Math.max(...pontos.map((p) => p.kg)))}</b><span>maior carga</span></div>
            <div><b>{pontos.length}</b><span>treinos</span></div>
          </div>
          <Grafico key={atual} pontos={pontos} porCarga={porCarga} />
          <table className="tabela-prog">
            <thead><tr><th>Data</th><th>Melhor série</th><th>1RM est.</th><th>Volume</th></tr></thead>
            <tbody>{[...pontos].reverse().map((p, i) => <tr key={i}><td>{new Date(p.t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}</td><td>{kg(p.kg)} × {p.reps}</td><td>{p.rm ? kg(Math.round(p.rm)) : '–'}</td><td>{kg(Math.round(p.vol))}</td></tr>)}</tbody>
          </table>
        </>
      )}
    </main>
  )
}

/** 1RM estimado (ou a carga, se as reps passam de 15) ao longo do tempo. Toque num ponto para ver. */
function Grafico({ pontos, porCarga }: { pontos: Ponto[]; porCarga: boolean }) {
  const [sel, setSel] = useState<number | null>(null)
  if (pontos.length < 2) return <p className="nota">O gráfico aparece a partir do segundo treino com este exercício.</p>
  const W = 340, H = 180, L = 36, R = 12, T = 16, B = 24
  const val = (p: Ponto) => (porCarga ? p.kg : p.rm)
  const ys = pontos.map(val), lo = Math.floor(Math.min(...ys) * 0.95), hi = Math.ceil(Math.max(...ys) * 1.02)
  const t0 = pontos[0].t, t1 = pontos.at(-1)!.t
  const x = (t: number) => L + ((t - t0) / (t1 - t0 || 1)) * (W - L - R)
  const y = (v: number) => T + (1 - (v - lo) / (hi - lo || 1)) * (H - T - B)
  const p = sel !== null ? pontos[sel] : null
  const dm = (t: number) => new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
  return (
    <figure className="grafico">
      <figcaption>{porCarga ? `Carga da melhor série (kg) · acima de ${RM1_MAX} reps o 1RM não é estimado` : '1RM estimado (kg)'}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={porCarga ? 'Evolução da carga' : 'Evolução do 1RM estimado'}>
        {[...new Set([lo, (lo + hi) / 2, hi])].map((v) => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className="grade" /><text x={L - 6} y={y(v) + 4} textAnchor="end">{Math.round(v)}</text></g>)}
        <text x={L} y={H - 6}>{dm(t0)}</text><text x={W - R} y={H - 6} textAnchor="end">{dm(t1)}</text>
        <polyline points={pontos.map((q) => `${x(q.t)},${y(val(q))}`).join(' ')} className="linha" />
        {p && <line x1={x(p.t)} x2={x(p.t)} y1={T} y2={H - B} className="mira" />}
        {pontos.map((q, i) => (
          <g key={i} onClick={() => setSel(i)} onPointerEnter={() => setSel(i)}>
            <circle cx={x(q.t)} cy={y(val(q))} r={14} fill="transparent" />
            <circle cx={x(q.t)} cy={y(val(q))} r={sel === i ? 5.5 : 4} className="ponto" />
          </g>
        ))}
      </svg>
      {p && <p className="dica-grafico">{dm(p.t)}: <b>{kg(Math.round(val(p) * 10) / 10)} kg</b> (melhor série {kg(p.kg)} × {p.reps})</p>}
    </figure>
  )
}
