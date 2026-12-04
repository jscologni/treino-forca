import { useEffect, useRef, useState } from 'react'
import { Check, Minus, Plus, RotateCcw, Volume2, VolumeX } from 'lucide-react'
import { Contador, type Fase } from '../lib/contador.ts'
import { liberarSom } from '../lib/descanso.ts'

/**
 * Conta as reps pelo acelerômetro do celular. Pensado para perna: apoie o celular na placa de
 * pesos (extensora, flexora, leg press, panturrilha) ou ponha no bolso da frente (agachamento,
 * afundo, búlgaro). O relógio não serve aqui porque o pulso quase não se mexe.
 */
export function Contar({ alvo, usar }: { alvo: number; usar: (reps: number) => void }) {
  const ref = useRef<Contador | null>(null)
  const [fase, setFase] = useState<Fase>('apoiar')
  const [reps, setReps] = useState(0)
  const [giro, setGiro] = useState(false)
  const [voz, setVoz] = useState(() => localStorage.getItem('contar-voz') !== 'nao')
  const [semSensor, setSemSensor] = useState(false)
  const vozRef = useRef(voz)
  vozRef.current = voz

  const comecar = () => { ref.current = new Contador(); setFase('apoiar'); setReps(0) }

  useEffect(() => {
    comecar()
    let chegou = false
    const ouvir = (e: DeviceMotionEvent) => {
      const g = e.accelerationIncludingGravity
      if (!g || g.x === null || !ref.current) return
      if (!chegou) { chegou = true; setSemSensor(false) }
      const c = ref.current
      const ev = c.push(e.timeStamp, g.x ?? 0, g.y ?? 0, g.z ?? 0)
      if (!ev) return
      setFase(c.fase); setReps(c.reps); setGiro(c.giro)
      if (ev === 'pronto') bipe([660, 990])
      if (ev === 'rep') { bipe([880]); if (vozRef.current) falar(String(c.reps)) }
      if (ev === 'fim') { bipe([990, 660]); navigator.vibrate?.([200, 100, 200]) }
    }
    window.addEventListener('devicemotion', ouvir)
    ;(window as any).DeviceMotionEvent?.requestPermission?.().catch(() => {}) // iPhone e Chrome novo pedem licença
    const t = setTimeout(() => !chegou && setSemSensor(true), 2500)
    return () => { window.removeEventListener('devicemotion', ouvir); clearTimeout(t); speechSynthesis?.cancel() }
  }, [])

  const ajustar = (d: number) => { ref.current?.ajustar(d); setReps(ref.current?.reps ?? 0) }

  if (semSensor) return <p className="nota">Este aparelho não mandou dados do acelerômetro. No celular, abra pelo Chrome (endereço https).</p>

  return (
    <div className="contar pilha">
      <p className={'contar-fase f-' + fase}>
        {fase === 'apoiar' && 'Apoie o celular na placa de pesos (máquina) ou ponha no bolso da frente (agachamento/afundo) e deixe parado…'}
        {fase === 'contando' && (reps ? (giro ? 'Contando pelo giro da coxa' : 'Contando pelo sobe-e-desce') : 'Pronto! Pode começar a série.')}
        {fase === 'fim' && 'Série terminada. Confira e salve.'}
      </p>
      <div className="contar-numero" aria-live="polite">
        <button className="icone" aria-label="Uma rep a menos" onClick={() => ajustar(-1)}><Minus /></button>
        <b>{reps}</b>
        <button className="icone" aria-label="Uma rep a mais" onClick={() => ajustar(1)}><Plus /></button>
      </div>
      <p className="nota centro">meta: {alvo} reps</p>
      <button className="btn" disabled={!reps} onClick={() => { liberarSom(); usar(reps) }}><Check /> Salvar {reps} reps</button>
      <div className="dupla">
        <button className="btn fantasma" onClick={comecar}><RotateCcw size={18} /> Recomeçar</button>
        <button className="btn fantasma" onClick={() => { setVoz(!voz); localStorage.setItem('contar-voz', voz ? 'nao' : 'sim') }}>{voz ? <Volume2 size={18} /> : <VolumeX size={18} />} Voz {voz ? 'ligada' : 'desligada'}</button>
      </div>
      <p className="nota">Dica: na máquina, prenda o celular deitado na placa de cima (uma capinha com ímã ou um elástico ajudam). Ele começa a contar quando fica parado e para sozinho 3 s depois da última rep.</p>
    </div>
  )
}

let ac: AudioContext | null = null
function bipe(freqs: number[]) {
  ac ??= new AudioContext()
  freqs.forEach((f, i) => {
    const o = ac!.createOscillator(), g = ac!.createGain(), t = ac!.currentTime + i * 0.16
    o.frequency.value = f
    g.gain.setValueAtTime(0.3, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12)
    o.connect(g).connect(ac!.destination)
    o.start(t); o.stop(t + 0.13)
  })
}
function falar(txt: string) {
  if (!('speechSynthesis' in window)) return
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(txt)
  u.lang = 'pt-BR'
  u.rate = 1.4
  speechSynthesis.speak(u)
}
