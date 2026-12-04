// Cronômetro de descanso: conta pelo relógio (não por ticks), então não atrasa com a tela
// em segundo plano. No fim: vibra, apita e, se o app não estiver na frente, notifica.
import { useEffect, useState, useSyncExternalStore } from 'react'

type Descanso = { fim: number; total: number } | null
let d: Descanso = null
let alarme: ReturnType<typeof setTimeout> | undefined
const ouvintes = new Set<() => void>()
const set = (x: Descanso) => { d = x; ouvintes.forEach((o) => o()) }

export const useDescanso = () => useSyncExternalStore((o) => (ouvintes.add(o), () => ouvintes.delete(o)), () => d)

// O Android segura os timers com o app em segundo plano: ao voltar, confere se já acabou.
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && d && Date.now() >= d.fim) acabou()
})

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
  if (!d) return
  clearTimeout(alarme)
  set(null)
  navigator.vibrate?.([400, 150, 400, 150, 400])
  apitar()
  if (document.hidden && Notification?.permission === 'granted')
    navigator.serviceWorker?.ready.then((r) => r.showNotification('Descanso acabou', { body: 'Bora para a próxima série 💪', tag: 'descanso', requireInteraction: false } as NotificationOptions))
}

let ac: AudioContext | null = null
/** Precisa ser chamado uma vez dentro de um toque para o navegador liberar o som. */
export function liberarSom() { ac ??= new AudioContext(); if (ac.state === 'suspended') ac.resume() }

/** Bipes curtos (Hz, um depois do outro). Usa o mesmo áudio liberado no toque. */
export function bipar(freqs: number[], passo = 0.16, dur = 0.12, vol = 0.3) {
  if (!ac) return
  if (ac.state === 'suspended') ac.resume()
  const a = ac
  freqs.forEach((f, i) => {
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + i * passo
    o.frequency.value = f
    g.gain.setValueAtTime(vol, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + dur)
    o.connect(g).connect(a.destination)
    o.start(t); o.stop(t + dur + 0.02)
  })
}
const apitar = () => bipar([880, 880, 1320], 0.25, 0.18, 0.35)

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
    let lock: WakeLockSentinel | null = null, saiu = false
    const pedir = () => {
      if (document.visibilityState !== 'visible') return
      navigator.wakeLock.request('screen').then((l) => { if (saiu) l.release(); else lock = l }).catch(() => {})
    }
    pedir()
    document.addEventListener('visibilitychange', pedir)
    return () => { saiu = true; document.removeEventListener('visibilitychange', pedir); lock?.release() }
  }, [ativo])
}
