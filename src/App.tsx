import { useState } from 'react'
import { Dumbbell, History, LineChart, Settings, Sticker } from 'lucide-react'
import { kg, type Sessao } from './lib/calc.ts'
import { ajustarDescanso, pararDescanso, useDescanso, useTelaAcesa, useTique } from './lib/descanso.ts'
import { exercicio, ler, useEstado } from './lib/store.ts'
import { Ajustes } from './screens/Ajustes.tsx'
import { Figurinha } from './screens/Figurinha.tsx'
import { DetalheSessao, Historico, Progresso } from './screens/Historico.tsx'
import { Inicio } from './screens/Inicio.tsx'
import { proximaSerie, relogio, Treino } from './screens/Treino.tsx'
import { Janelas, Sheet } from './ui.tsx'

const ABAS = [
  { id: 'treino', nome: 'Treinar', Icone: Dumbbell },
  { id: 'historico', nome: 'Histórico', Icone: History },
  { id: 'progresso', nome: 'Progresso', Icone: LineChart },
  { id: 'ajustes', nome: 'Ajustes', Icone: Settings },
] as const

export default function App() {
  const e = useEstado()
  const [aba, setAba] = useState<(typeof ABAS)[number]['id']>('treino')
  const [resumo, setResumo] = useState<Sessao | null>(null)
  const [fig, setFig] = useState(false)
  const treinando = !!e.atual
  useTelaAcesa(treinando)

  return (
    <>
      {aba === 'treino' && (treinando ? <Treino terminou={(s) => { pararDescanso(); setResumo(s) }} /> : <Inicio />)}
      {aba === 'historico' && <Historico />}
      {aba === 'progresso' && <Progresso />}
      {aba === 'ajustes' && <Ajustes />}
      <BarraDescanso />
      <nav className="abas">
        {ABAS.map(({ id, nome, Icone }) => (
          <button key={id} className={aba === id ? 'on' : ''} aria-current={aba === id ? 'page' : undefined} onClick={() => setAba(id)}>
            <Icone size={22} />{nome}{id === 'treino' && treinando && <i className="ponto-vivo" aria-label="treino em andamento" />}
          </button>
        ))}
      </nav>
      <Sheet aberto={!!resumo} fechar={() => setResumo(null)} titulo="Treino salvo 💪">
        {resumo && e.perfil.metaAno > 0 && <button className="btn fantasma" onClick={() => setFig(true)}><Sticker size={18} /> Figurinha da meta para a foto</button>}
        {resumo && <DetalheSessao s={resumo} />}
      </Sheet>
      <Figurinha aberto={fig} fechar={() => setFig(false)} />
      <Janelas />
    </>
  )
}

function BarraDescanso() {
  const d = useDescanso()
  useTique(!!d)
  if (!d) return null
  const falta = Math.max(0, d.fim - Date.now())
  const s = ler().atual, p = s && proximaSerie(s)
  const x = p && s!.itens[p.i].series[p.j]
  return (
    <div className="descanso" role="timer" aria-live="off">
      <div className="descanso-barra" style={{ transform: `scaleX(${Math.min(1, falta / d.total)})` }} />
      <div className="descanso-txt">
        <b>{relogio(falta + 999)}</b>
        <span>{x ? `Próxima: ${exercicio(ler(), s!.itens[p!.i].ex).nome} · ${kg(x.kg)} kg × ${x.reps}` : 'Descanso'}</span>
      </div>
      <button onClick={() => ajustarDescanso(-15)}>−15</button>
      <button onClick={() => ajustarDescanso(15)}>+15</button>
      <button onClick={pararDescanso}>Pular</button>
    </div>
  )
}
