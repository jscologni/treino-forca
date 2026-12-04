// Gera um arquivo .FIT de atividade "Musculação" com as séries certas (exercício, reps, carga)
// e a FC gravada durante o treino. Importando no Garmin Connect (connect.garmin.com › Importar
// dados), o treino aparece igual a um feito no relógio — só que com as reps que você conferiu.
import { Encoder, Profile, Utils } from '@garmin/fitsdk'
import { FC_PASSO, type Sessao } from './calc.ts'
import type { Exercicio } from './exercicios.ts'

const M = Profile.MesgNum

export function gerarFIT(s: Sessao, ex: (id: string) => Exercicio): Uint8Array {
  const fim = s.fim ?? Date.now()
  const d = (ms: number) => new Date(ms)
  const seg = (ms: number) => Math.max(0, ms) / 1000
  const enc = new Encoder()
  const w = (num: number, m: Record<string, unknown>) => enc.onMesg(num, m as never) // tipos do SDK não listam os campos

  w(M.FILE_ID, { type: 'activity', manufacturer: 'development', product: 0, serialNumber: 1, timeCreated: d(s.inicio) })
  w(M.DEVICE_INFO, { timestamp: d(s.inicio), deviceIndex: 'creator', manufacturer: 'development', product: 0, softwareVersion: 1 })
  w(M.EVENT, { timestamp: d(s.inicio), event: 'timer', eventType: 'start', eventGroup: 0 })

  s.fc?.bpm.forEach((b, i) => {
    const t = s.fc!.t0 + i * FC_PASSO
    if (b > 0 && t >= s.inicio && t <= fim) w(M.RECORD, { timestamp: d(t), heartRate: b })
  })

  // séries ativas em ordem, com descanso entre elas (é assim que o relógio grava)
  const series = s.itens
    .flatMap((it) => it.series.filter((x) => x.feita).map((x) => ({ x, e: ex(it.ex) })))
    .sort((a, b) => a.x.feita! - b.x.feita!)
  let idx = 0
  series.forEach(({ x, e }, i) => {
    const ini = x.ini ?? x.feita! - (x.reps * 3 + 5) * 1000
    w(M.SET, {
      timestamp: d(x.feita!), startTime: d(ini), duration: seg(x.feita! - ini), setType: 'active',
      repetitions: x.reps, ...(x.kg > 0 ? { weight: x.kg, weightDisplayUnit: 'kilogram' } : {}),
      category: [e.cat], categorySubtype: e.sub !== undefined ? [e.sub] : undefined, messageIndex: idx++,
    })
    const prox = series[i + 1]
    if (prox) {
      const iniProx = prox.x.ini ?? prox.x.feita! - (prox.x.reps * 3 + 5) * 1000
      if (iniProx > x.feita!) w(M.SET, { timestamp: d(iniProx), startTime: d(x.feita!), duration: seg(iniProx - x.feita!), setType: 'rest', messageIndex: idx++ })
    }
  })

  const total = seg(fim - s.inicio)
  const comum = { timestamp: d(fim), startTime: d(s.inicio), totalElapsedTime: total, totalTimerTime: total, sport: 'training', subSport: 'strengthTraining', totalCalories: s.kcal, avgHeartRate: s.fcMed, maxHeartRate: s.fcMax }
  w(M.EVENT, { timestamp: d(fim), event: 'timer', eventType: 'stopAll', eventGroup: 0 })
  w(M.LAP, { ...comum, messageIndex: 0, event: 'lap', eventType: 'stop' })
  w(M.SESSION, { ...comum, messageIndex: 0, firstLapIndex: 0, numLaps: 1, event: 'session', eventType: 'stop', trigger: 'activityEnd' })
  const local = Utils.convertDateToDateTime(d(fim)) - new Date(fim).getTimezoneOffset() * 60
  w(M.ACTIVITY, { timestamp: d(fim), totalTimerTime: total, numSessions: 1, type: 'manual', event: 'activity', eventType: 'stop', localTimestamp: local })
  return enc.close()
}
