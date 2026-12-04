// Frequência cardíaca ao vivo do Garmin (ou qualquer cinta/relógio) pelo Bluetooth padrão
// "Heart Rate" (0x180D). No Forerunner 165: segure UP › Saúde e bem-estar › FC no pulso › Transmitir FC › START.
// Funciona no Chrome do Android; no iPhone o navegador não tem Web Bluetooth.
import { useSyncExternalStore } from 'react'

type Estado = { status: 'desligado' | 'conectando' | 'ligado' | 'caiu'; bpm: number | null; nome: string }
let st: Estado = { status: 'desligado', bpm: null, nome: '' }
let ultimaLeitura = 0
let aparelho: any = null
let velho: ReturnType<typeof setTimeout> | undefined
const ouvintes = new Set<() => void>()
const set = (p: Partial<Estado>) => { st = { ...st, ...p }; ouvintes.forEach((o) => o()) }

export const temBluetooth = () => typeof navigator !== 'undefined' && 'bluetooth' in navigator
export const useFC = () => useSyncExternalStore((o) => (ouvintes.add(o), () => ouvintes.delete(o)), () => st)
/** BPM atual, ou null se faz mais de 5 s sem leitura. */
export const bpmAgora = () => (st.bpm && Date.now() - ultimaLeitura < 5000 ? st.bpm : null)

/** Lê o pacote padrão Heart Rate Measurement. */
export function lerPacote(v: DataView) {
  return v.getUint8(0) & 1 ? v.getUint16(1, true) : v.getUint8(1)
}

/** Erro de conexão já com a explicação para mostrar. */
export class ErroFC extends Error {}

/** Abre a lista do Chrome. Normal: só quem transmite FC ou se chama Forerunner/Garmin.
 *  `todos`: qualquer aparelho Bluetooth por perto (para descobrir se o problema é o relógio ou o celular). */
export async function conectar(todos = false) {
  const nav = navigator as any
  if (nav.bluetooth.getAvailability && !(await nav.bluetooth.getAvailability().catch(() => true)))
    throw new ErroFC('O Bluetooth do celular está desligado. Ligue e tente de novo.')
  const novo = await nav.bluetooth.requestDevice(todos
    ? { acceptAllDevices: true, optionalServices: ['heart_rate'] }
    : { filters: [{ services: ['heart_rate'] }, { namePrefix: 'Forerunner' }, { namePrefix: 'Garmin' }], optionalServices: ['heart_rate'] })
  if (aparelho) desconectar() // trocou de aparelho: larga o anterior
  aparelho = novo
  aparelho.addEventListener('gattserverdisconnected', religar)
  set({ nome: aparelho.name ?? 'Relógio' })
  try {
    await ligar()
  } catch (e) {
    const nome = aparelho?.name ?? 'O aparelho'
    desconectar()
    // achou o relógio, mas ele não está mandando FC: falta ligar a transmissão nele
    if ((e as Error).name === 'NotFoundError') throw new ErroFC(`${nome} apareceu, mas não está transmitindo a FC. No relógio: comece a Musculação com Transmitir FC ligado (START › Musculação › UP › Configurações da atividade) ou segure UP › Saúde e bem-estar › FC no pulso › Transmitir FC. Depois tente de novo.`)
    throw new ErroFC(`Não deu para conectar no ${nome} (${(e as Error).message}). Chegue o relógio perto do celular e tente de novo.`)
  }
}

async function ligar() {
  set({ status: 'conectando' })
  const gatt = await aparelho.gatt.connect()
  const ch = await (await gatt.getPrimaryService('heart_rate')).getCharacteristic('heart_rate_measurement')
  ch.addEventListener('characteristicvaluechanged', (e: any) => {
    const bpm = lerPacote(e.target.value)
    if (bpm <= 0) return
    ultimaLeitura = Date.now()
    set({ bpm, status: 'ligado' })
    // sem pacote novo por 5 s: some o número (em vez de ficar congelado)
    clearTimeout(velho)
    velho = setTimeout(() => set({ bpm: null }), 5000)
  })
  await ch.startNotifications()
  set({ status: 'ligado' })
}

async function religar() {
  if (!aparelho) return
  set({ status: 'caiu', bpm: null })
  for (let t = 1; aparelho && t <= 20; t++) {
    await new Promise((r) => setTimeout(r, Math.min(15000, t * 2000)))
    try { if (aparelho) { await ligar(); return } } catch { /* tenta de novo */ }
  }
}

export function desconectar() {
  const a = aparelho
  aparelho = null
  a?.removeEventListener?.('gattserverdisconnected', religar)
  a?.gatt?.disconnect()
  clearTimeout(velho)
  set({ status: 'desligado', bpm: null })
}
