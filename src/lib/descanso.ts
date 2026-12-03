// Cronômetro de descanso: conta pelo relógio (não por ticks), então não atrasa com a tela
// em segundo plano. No fim: vibra, apita e, se o app não estiver na frente, notifica.
import { useEffect, useState, useSyncExternalStore } from 'react'

type Descanso = { fim: number; total: number } | null
let d: Descanso = null
let alarme: ReturnType<typeof setTimeout> | undefined
const ouvintes = new Set<() => void>()
const set = (x: Descanso) => { d = x; ouvintes.forEach((o) => o()) }

export const useDescanso = () => useSyncExternalStore((o) => (ouvintes.add(o), () => ouvintes.delete(o)), () => d)

export function iniciarDescanso(seg: number) {
  if (seg <= 0) return
  set({ fim: Date.now() + seg * 1000, total: seg * 1000 })
  agendar()
}
export function ajustarDescanso(seg: number) {
  if (!d) return
  const fim = Math.max(Date.now() + 1000, d.fim + seg * 1000)
  set({ fim, total: Math.max(d.total, fim - (d.fim - d.total)) })
  agendar()
}
export function pararDescanso() { clearTimeout(alarme); set(null) }

function agendar() {
  clearTimeout(alarme)
  if (d) alarme = setTimeout(acabou, d.fim - Date.now())
}

function acabou() {
  set(null)
  navigator.vibrate?.([400, 150, 400, 150, 400])
  apitar()
  if (document.hidden && Notification?.permission === 'granted')
    navigator.serviceWorker?.ready.then((r) => r.showNotification('Descanso acabou', { body: 'Bora para a próxima série 💪', tag: 'descanso', requireInteraction: false } as NotificationOptions))
}

let ac: AudioContext | null = null
/** Precisa ser chamado uma vez dentro de um toque para o navegador liberar o som. */
export function liberarSom() { ac ??= new AudioContext(); if (ac.state === 'suspended') ac.resume() }
function apitar() {
  if (!ac) return
  ;[0, 0.25, 0.5].forEach((t, i) => {
    const o = ac!.createOscillator(), g = ac!.createGain()
    o.frequency.value = i === 2 ? 1320 : 880
    g.gain.setValueAtTime(0.35, ac!.currentTime + t)
    g.gain.exponentialRampToValueAtTime(0.001, ac!.currentTime + t + 0.18)
    o.connect(g).connect(ac!.destination)
    o.start(ac!.currentTime + t)
    o.stop(ac!.currentTime + t + 0.2)
  })
}

/** Re-renderiza a cada `ms` enquanto `ativo`. */
export function useTique(ativo: boolean, ms = 250) {
  const [, f] = useState(0)
  useEffect(() => {
    if (!ativo) return
    const t = setInterval(() => f((x) => x + 1), ms)
    return () => clearInterval(t)
  }, [ativo, ms])
}

/** Mantém a tela acesa durante o treino (o Android para os timers com a tela apagada). */
export function useTelaAcesa(ativo: boolean) {
  useEffect(() => {
    if (!ativo || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    const pedir = () => { if (document.visibilityState === 'visible') navigator.wakeLock.request('screen').then((l) => (lock = l)).catch(() => {}) }
    pedir()
    document.addEventListener('visibilitychange', pedir)
    return () => { document.removeEventListener('visibilitychange', pedir); lock?.release() }
  }, [ativo])
}
