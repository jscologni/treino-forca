import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Sessao } from '../lib/calc.ts'

const SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']
/** Chave do dia no fuso do celular (o treino das 23h fica no dia certo). */
const chave = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`

/** Mês de treinos: dia com treino aceso; tocar abre o(s) treino(s) do dia (mais recente primeiro).
 *  `todosOsDias`: qualquer dia até hoje é tocável (Histórico: para registrar um treino esquecido). */
export function CalendarioMes({ sessoes, abrir, todosOsDias }: { sessoes: Sessao[]; abrir: (doDia: Sessao[], dia: Date) => void; todosOsDias?: boolean }) {
  const hoje = new Date()
  const [mes, setMes] = useState(() => new Date(hoje.getFullYear(), hoje.getMonth(), 1))
  const porDia = useMemo(() => {
    const m = new Map<string, Sessao[]>()
    for (const s of sessoes) {
      const k = chave(new Date(s.inicio))
      m.set(k, [...(m.get(k) ?? []), s])
    }
    m.forEach((l) => l.sort((a, b) => b.inicio - a.inicio))
    return m
  }, [sessoes])

  const ano = mes.getFullYear(), m = mes.getMonth()
  const diasNoMes = new Date(ano, m + 1, 0).getDate()
  const vazios = new Date(ano, m, 1).getDay()
  const ehMesAtual = ano === hoje.getFullYear() && m === hoje.getMonth()
  let total = 0
  for (let d = 1; d <= diasNoMes; d++) total += porDia.get(chave(new Date(ano, m, d)))?.length ?? 0

  return (
    <section className="calendario" aria-label={`Treinos de ${MESES[m]} de ${ano}`}>
      <header>
        <button className="icone" aria-label="Mês anterior" onClick={() => setMes(new Date(ano, m - 1, 1))}><ChevronLeft size={20} /></button>
        <div><b>{MESES[m]} {ano}</b><small>{total} {total === 1 ? 'treino' : 'treinos'}</small></div>
        <button className="icone" aria-label="Próximo mês" disabled={ehMesAtual} onClick={() => setMes(new Date(ano, m + 1, 1))}><ChevronRight size={20} /></button>
      </header>
      <div className="cal-grade" role="grid">
        {SEMANA.map((d, i) => <span key={'s' + i} className="cal-sem" aria-hidden>{d}</span>)}
        {Array.from({ length: vazios }, (_, i) => <span key={'v' + i} />)}
        {Array.from({ length: diasNoMes }, (_, i) => {
          const d = i + 1
          const dia = new Date(ano, m, d)
          const lista = porDia.get(chave(dia))
          const futuro = dia > hoje
          const ehHoje = ehMesAtual && d === hoje.getDate()
          const cls = 'cal-dia' + (lista ? ' feito' : '') + (ehHoje ? ' hoje' : '') + (futuro ? ' futuro' : '')
          const rotulo = `${d} de ${MESES[m].toLowerCase()}${lista ? `: ${lista.length} ${lista.length === 1 ? 'treino' : 'treinos'}` : ''}`
          return lista || (todosOsDias && !futuro)
            ? <button key={d} className={cls} aria-label={lista ? rotulo : `${rotulo}: registrar treino`} onClick={() => abrir(lista ?? [], dia)}>{d}{lista && lista.length > 1 && <i className="cal-mais" aria-hidden />}</button>
            : <span key={d} className={cls} aria-label={rotulo}>{d}</span>
        })}
      </div>
    </section>
  )
}
