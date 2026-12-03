import { useState } from 'react'
import { ArrowDown, ArrowUp, Check, Flame, MoreVertical, Plus, Repeat, Timer, Trash2, TrendingUp } from 'lucide-react'
import { calorias, kg, sugerir, ultimaVez, type Sessao } from '../lib/calc.ts'
import { iniciarDescanso, liberarSom, useTique } from '../lib/descanso.ts'
import { acoes, exercicio, useEstado } from '../lib/store.ts'
import { EscolherExercicio, Num, Sheet } from '../ui.tsx'
import { ChipFC } from './Ajustes.tsx'

export function Treino({ terminou }: { terminou: (s: Sessao | null) => void }) {
  const e = useEstado()
  const s = e.atual!
  useTique(true, 1000)
  const [menu, setMenu] = useState<number | null>(null)
  const [adicionar, setAdicionar] = useState(false)
  const [trocar, setTrocar] = useState<number | null>(null)
  const [fim, setFim] = useState(false)
  const feitas = s.itens.reduce((t, it) => t + it.series.filter((x) => x.feita).length, 0)
  const total = s.itens.reduce((t, it) => t + it.series.length, 0)

  return (
    <main className="treino">
      <header className="treino-topo">
        <div>
          <h1>{s.nome}</h1>
          <p className="meta"><Timer size={14} /> {relogio(Date.now() - s.inicio)} <Flame size={14} /> {calorias(s, e.perfil)} kcal <Check size={14} /> {feitas}/{total}</p>
        </div>
        <ChipFC />
      </header>

      {s.itens.map((it, i) => {
        const ex = exercicio(e, it.ex)
        const ult = ultimaVez(e.sessoes, it.ex)
        const subiu = ult && sugerir(ult, it.series.filter((x) => !x.aquec).length, it.repMin, it.repMax, ex.passo).subiu
        const pronto = it.series.length > 0 && it.series.every((x) => x.feita)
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
              </div>
              <button className="icone" aria-label={`Opções de ${ex.nome}`} onClick={() => setMenu(i)}><MoreVertical /></button>
            </header>
            <div className="series">
              <div className="serie cab"><span>#</span><span>kg</span><span>reps</span><span /></div>
              {it.series.map((x, j) => (
                <div key={j} className={'serie' + (x.feita ? ' feita' : '') + (x.aquec ? ' aquec' : '')}>
                  <button className="n" aria-label="Apagar série" onClick={() => !x.feita && confirm('Apagar esta série?') && acoes.tirarSerie(i, j)}>{x.aquec ? 'A' : it.series.slice(0, j + 1).filter((y) => !y.aquec).length}</button>
                  <Num rotulo="carga" largo valor={x.kg} passo={ex.passo} mudar={(n) => acoes.serie(i, j, { kg: n })} />
                  <Num rotulo="repetições" valor={x.reps} passo={1} mudar={(n) => acoes.serie(i, j, { reps: Math.round(n) })} />
                  <button
                    className="ok" aria-label={x.feita ? 'Desmarcar série' : 'Série feita'} aria-pressed={!!x.feita}
                    onClick={() => { liberarSom(); acoes.marcar(i, j); if (!x.feita) { navigator.vibrate?.(30); iniciarDescanso(x.aquec ? 45 : it.descanso) } }}
                  ><Check strokeWidth={3} /></button>
                </div>
              ))}
            </div>
            <button className="btn fantasma pequeno" onClick={() => acoes.maisSerie(i)}><Plus size={16} /> Série</button>
          </section>
        )
      })}

      <button className="btn fantasma" onClick={() => setAdicionar(true)}><Plus /> Adicionar exercício</button>
      <button className="btn" onClick={() => setFim(true)}><Check /> Terminar treino</button>

      <Sheet aberto={menu !== null} fechar={() => setMenu(null)} titulo={menu !== null ? exercicio(e, s.itens[menu].ex).nome : ''}>
        {menu !== null && <MenuItem i={menu} fechar={() => setMenu(null)} trocar={() => { setTrocar(menu); setMenu(null) }} />}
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

function MenuItem({ i, fechar, trocar }: { i: number; fechar: () => void; trocar: () => void }) {
  const it = useEstado().atual!.itens[i]
  return (
    <div className="pilha">
      <div className="linha-num"><span>Descanso (s)</span><Num rotulo="descanso" valor={it.descanso} passo={15} mudar={(n) => acoes.mudarItem(i, { descanso: n })} /></div>
      <div className="linha-num"><span>Reps mín.</span><Num rotulo="reps mínimas" valor={it.repMin} passo={1} min={1} mudar={(n) => acoes.mudarItem(i, { repMin: n })} /></div>
      <div className="linha-num"><span>Reps máx.</span><Num rotulo="reps máximas" valor={it.repMax} passo={1} min={1} mudar={(n) => acoes.mudarItem(i, { repMax: n })} /></div>
      <button className="btn fantasma" onClick={() => { acoes.aquecimento(i); fechar() }}><Flame size={18} /> Série de aquecimento</button>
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
