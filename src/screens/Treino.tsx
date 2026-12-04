import { useState } from 'react'
import { ArrowDown, ArrowUp, Check, CirclePlay, Flame, MoreVertical, NotebookPen, Plus, Repeat, Smartphone, Timer, Trash2, TrendingUp } from 'lucide-react'
import { anilhas, calorias, kg, sugerir, ultimaVez, type Sessao } from '../lib/calc.ts'
import { iniciarDescanso, liberarSom, useTique } from '../lib/descanso.ts'
import { acoes, exercicio, fcAtual, ler, urlVideo, useEstado } from '../lib/store.ts'
import { EscolherExercicio, Num, Sheet } from '../ui.tsx'
import { ChipFC } from './Ajustes.tsx'
import { Contar, prepararContar } from './Contar.tsx'

export function Treino({ terminou }: { terminou: (s: Sessao | null) => void }) {
  const e = useEstado()
  const s = e.atual!
  const [menu, setMenu] = useState<number | null>(null)
  const [adicionar, setAdicionar] = useState(false)
  const [trocar, setTrocar] = useState<number | null>(null)
  const [fim, setFim] = useState(false)
  const [contar, setContar] = useState<number | null>(null)
  const feitas = s.itens.reduce((t, it) => t + it.series.filter((x) => x.feita).length, 0)
  const total = s.itens.reduce((t, it) => t + it.series.length, 0)
  const prox = proximaSerie(s)

  /** Marca a série, liga o descanso e rola a tela até a próxima série. */
  const marcar = (i: number, j: number) => {
    const x = s.itens[i].series[j]
    liberarSom()
    acoes.marcar(i, j)
    if (x.feita) return
    navigator.vibrate?.(30)
    iniciarDescanso(x.aquec ? 45 : s.itens[i].descanso)
    setTimeout(() => document.querySelector('.serie.proxima')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80)
  }

  return (
    <main className="treino">
      <header className="treino-topo">
        <div>
          <h1>{s.nome}</h1>
          <p className="meta"><Cronometro s={s} /> <Check size={14} /> {feitas}/{total}</p>
        </div>
        <ChipFC />
      </header>

      {s.itens.map((it, i) => {
        const ex = exercicio(e, it.ex)
        const ult = ultimaVez(e.sessoes, it.ex)
        const subiu = ult && sugerir(ult, it.series.filter((x) => !x.aquec).length, it.repMin, it.repMax, ex.passo).subiu
        const pronto = it.series.length > 0 && it.series.every((x) => x.feita)
        const aFazer = it.series.find((x) => !x.feita)
        const placas = ex.equip === 'Barra' && aFazer && aFazer.kg > 20 ? anilhas(aFazer.kg) : null
        const nota = e.notas?.[it.ex]
        return (
          <section key={i + it.ex} className={'card-ex' + (pronto ? ' pronto' : '')}>
            <header>
              <div>
                <h2>{ex.nome}</h2>
                <p className="dica">
                  {ult ? <>Última: {kg(Math.max(...ult.map((x) => x.kg)))} kg × {ult.map((x) => x.reps).join(' · ')}</> : 'Primeira vez: escolha a carga'}
                  {subiu && <span className="subiu"><TrendingUp size={14} /> bateu {it.repMax} em tudo: +{kg(ex.passo)} kg</span>}
                </p>
                <p className="dica">Meta {it.repMin}–{it.repMax} reps · descanso {it.descanso}s</p>
                {placas && <p className="dica anilhas">Por lado (barra 20): <b>{placas.out.map(kg).join(' + ') || '—'}</b>{placas.sobra > 0 && ` (faltam ${kg(placas.sobra)} kg)`}</p>}
                {nota && <p className="nota-ex"><NotebookPen size={14} /> {nota}</p>}
              </div>
              <span className="acoes-ex">
                <a className="icone" href={urlVideo(ex, e.videos)} target="_blank" rel="noopener noreferrer" aria-label={`Vídeo de execução: ${ex.nome}`}><CirclePlay /></a>
                <button className="icone" aria-label={`Opções de ${ex.nome}`} onClick={() => setMenu(i)}><MoreVertical /></button>
              </span>
            </header>
            <div className="series">
              <div className="serie cab"><span>#</span><span>kg</span><span>reps</span><span /></div>
              {it.series.map((x, j) => (
                <div key={j} className={'serie' + (x.feita ? ' feita' : '') + (x.aquec ? ' aquec' : '') + (prox?.i === i && prox.j === j ? ' proxima' : '')}>
                  <button className="n" aria-label="Apagar série" onClick={() => !x.feita && confirm('Apagar esta série?') && acoes.tirarSerie(i, j)}>{x.aquec ? 'A' : it.series.slice(0, j + 1).filter((y) => !y.aquec).length}</button>
                  <Num rotulo="carga" largo valor={x.kg} passo={ex.passo} mudar={(n) => acoes.serie(i, j, { kg: n })} />
                  <Num rotulo="repetições" valor={x.reps} passo={1} mudar={(n) => acoes.serie(i, j, { reps: Math.round(n) })} />
                  <button
                    className="ok" aria-label={x.feita ? 'Desmarcar série' : 'Série feita'} aria-pressed={!!x.feita}
                    onClick={() => marcar(i, j)}
                  ><Check strokeWidth={3} /></button>
                </div>
              ))}
            </div>
            <div className="dupla">
              <button className="btn fantasma pequeno" onClick={() => acoes.maisSerie(i)}><Plus size={16} /> Série</button>
              <button className={'btn pequeno ' + (ex.grupo === 'Pernas' || ex.grupo === 'Glúteos' ? 'contar-perna' : 'fantasma')} disabled={!aFazer} onClick={() => { prepararContar(); setContar(i) }}><Smartphone size={16} /> Contar reps</button>
            </div>
          </section>
        )
      })}

      <button className="btn fantasma" onClick={() => setAdicionar(true)}><Plus /> Adicionar exercício</button>
      <button className="btn" onClick={() => setFim(true)}><Check /> Terminar treino</button>

      <Sheet aberto={menu !== null} fechar={() => setMenu(null)} titulo={menu !== null ? exercicio(e, s.itens[menu].ex).nome : ''}>
        {menu !== null && <MenuItem i={menu} fechar={() => setMenu(null)} trocar={() => { setTrocar(menu); setMenu(null) }} />}
      </Sheet>
      <Sheet aberto={contar !== null} fechar={() => setContar(null)} titulo={contar !== null ? `Contar · ${exercicio(e, s.itens[contar].ex).nome}` : ''}>
        {contar !== null && (() => {
          const it = s.itens[contar], j = it.series.findIndex((x) => !x.feita)
          return j < 0 ? null : <Contar alvo={it.series[j].reps} usar={(n) => { acoes.serie(contar, j, { reps: n }); marcar(contar, j); setContar(null) }} />
        })()}
      </Sheet>
      <Sheet aberto={adicionar} fechar={() => setAdicionar(false)} titulo="Adicionar exercício">
        <EscolherExercicio escolher={(id) => { acoes.addExercicio(id); setAdicionar(false) }} />
      </Sheet>
      <Sheet aberto={trocar !== null} fechar={() => setTrocar(null)} titulo="Trocar por">
        <EscolherExercicio escolher={(id) => { acoes.trocarExercicio(trocar!, id); setTrocar(null) }} />
      </Sheet>
      <Sheet aberto={fim} fechar={() => setFim(false)} titulo="Terminar treino?">
        <div className="pilha">
          {feitas < total && <p>{total - feitas} série(s) sem ✓ não entram no histórico.</p>}
          <button className="btn" onClick={() => { setFim(false); terminou(acoes.terminar()) }}>Salvar treino</button>
          {!e.rotinas.some((r) => r.nome === s.nome) && s.itens.length > 0 && (
            <button className="btn fantasma" onClick={() => { const n = prompt('Nome da rotina', s.nome); if (n) { acoes.virarRotina(n); alert('Rotina salva.') } }}><Repeat size={18} /> Salvar também como rotina</button>
          )}
          <button className="btn perigo" onClick={() => confirm('Descartar este treino? Nada será salvo.') && (setFim(false), acoes.descartar(), terminou(null))}><Trash2 size={18} /> Descartar</button>
        </div>
      </Sheet>
    </main>
  )
}

/** Tempo e kcal do treino: só este pedaço redesenha a cada segundo. */
function Cronometro({ s }: { s: Sessao }) {
  useTique(true, 1000)
  return <><Timer size={14} /> {relogio(Date.now() - s.inicio)} <Flame size={14} /> {calorias({ ...s, fc: fcAtual() }, ler().perfil)} kcal</>
}

function MenuItem({ i, fechar, trocar }: { i: number; fechar: () => void; trocar: () => void }) {
  const it = useEstado().atual!.itens[i]
  return (
    <div className="pilha">
      <div className="linha-num"><span>Descanso (s)</span><Num rotulo="descanso" valor={it.descanso} passo={15} mudar={(n) => acoes.mudarItem(i, { descanso: n })} /></div>
      <div className="linha-num"><span>Reps mín.</span><Num rotulo="reps mínimas" valor={it.repMin} passo={1} min={1} mudar={(n) => acoes.mudarItem(i, { repMin: n })} /></div>
      <div className="linha-num"><span>Reps máx.</span><Num rotulo="reps máximas" valor={it.repMax} passo={1} min={1} mudar={(n) => acoes.mudarItem(i, { repMax: n })} /></div>
      <button className="btn fantasma" onClick={() => { acoes.aquecimento(i); fechar() }}><Flame size={18} /> Série de aquecimento</button>
      <button className="btn fantasma" onClick={() => { const n = prompt('Anotação deste exercício (ex.: banco no furo 4, pegada aberta)', ler().notas?.[it.ex] ?? ''); if (n !== null) acoes.nota(it.ex, n) }}><NotebookPen size={18} /> Anotação</button>
      <button className="btn fantasma" onClick={() => {
        const n = prompt('Link do vídeo de execução (YouTube). Deixe vazio para voltar à busca automática.', ler().videos?.[it.ex] ?? '')
        if (n === null) return
        if (n.trim() && !/^https?:\/\//i.test(n.trim())) { alert('Cole um link que comece com https://'); return }
        acoes.video(it.ex, n)
      }}><CirclePlay size={18} /> Link de vídeo (YouTube)</button>
      <button className="btn fantasma" onClick={trocar}><Repeat size={18} /> Trocar exercício</button>
      <div className="dupla">
        <button className="btn fantasma" onClick={() => { acoes.mover(i, -1); fechar() }}><ArrowUp size={18} /> Subir</button>
        <button className="btn fantasma" onClick={() => { acoes.mover(i, 1); fechar() }}><ArrowDown size={18} /> Descer</button>
      </div>
      <button className="btn perigo" onClick={() => { if (confirm('Tirar este exercício do treino?')) { acoes.tirarExercicio(i); fechar() } }}><Trash2 size={18} /> Tirar do treino</button>
    </div>
  )
}

export const relogio = (ms: number) => {
  const t = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60
  return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0')
}

/** Primeira série sem ✓ do treino. */
export function proximaSerie(s: Sessao) {
  for (let i = 0; i < s.itens.length; i++) {
    const j = s.itens[i].series.findIndex((x) => !x.feita)
    if (j >= 0) return { i, j }
  }
  return null
}
