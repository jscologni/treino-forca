// Gera o FIT de um treino e lê de volta com o decodificador oficial da Garmin.
import assert from 'node:assert/strict'
import { Decoder, Stream } from '@garmin/fitsdk'
import { fechar, type Sessao } from '../src/lib/calc.ts'
import { gerarFIT } from '../src/lib/fit.ts'
import { EXERCICIOS } from '../src/lib/exercicios.ts'

const t0 = Date.UTC(2026, 11, 1, 18)
const ex = (id: string) => EXERCICIOS.find((e) => e.id === id)!
const bruto: Sessao = {
  id: 't', nome: 'A', inicio: t0, fc: { t0, bpm: Array.from({ length: 200 }, (_, i) => 100 + (i % 20)) },
  itens: [
    { ex: 'supino-reto', repMin: 8, repMax: 12, descanso: 90, series: [{ kg: 60, reps: 10, feita: t0 + 120e3 }, { kg: 60, reps: 9, feita: t0 + 260e3 }] },
    { ex: 'extensora', repMin: 10, repMax: 15, descanso: 60, series: [{ kg: 45, reps: 15, feita: t0 + 400e3 }] },
  ],
}
const s = fechar(bruto, { peso: 80, idade: 30, sexo: 'M', descanso: 90 }, t0 + 900e3)
const bytes = gerarFIT(s, ex)

const dec = new Decoder(Stream.fromByteArray(bytes))
assert.ok(dec.isFIT() && dec.checkIntegrity(), 'FIT inválido')
const { messages, errors } = dec.read()
assert.deepEqual(errors, [])

const sets = messages.setMesgs
assert.equal(sets.length, 5) // 3 ativas + 2 descansos
const ativas = sets.filter((x: any) => x.setType === 'active')
assert.deepEqual(ativas.map((x: any) => [x.repetitions, x.weight]), [[10, 60], [9, 60], [15, 45]])
assert.deepEqual(ativas[0].category, ['benchPress'])
assert.deepEqual(ativas[0].categorySubtype, [1])
assert.equal(ativas[0].duration, 35)

const ses = messages.sessionMesgs[0]
assert.equal(ses.sport, 'training')
assert.equal(ses.subSport, 'strengthTraining')
assert.equal(ses.totalTimerTime, 900)
assert.ok(ses.avgHeartRate > 100 && ses.totalCalories > 0)
assert.ok(messages.recordMesgs.length > 150)
assert.equal(messages.activityMesgs.length, 1)
console.log('fit ok —', bytes.length, 'bytes')
