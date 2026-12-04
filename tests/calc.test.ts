import assert from 'node:assert/strict'
import { anilhas, calorias, fcEntre, fechar, iniciosDasSeries, metaDoAno, proximaRotina, recordes, rm1, sugerir, ultimaDaRotina, ultimaVez, type Perfil, type Sessao } from '../src/lib/calc.ts'

const P: Perfil = { peso: 80, altura: 175, idade: 30, sexo: 'M', descanso: 90, metaAno: 150 }
const t0 = Date.UTC(2026, 11, 1, 18)

// 1RM
assert.equal(rm1(100, 1), 100)
assert.equal(Math.round(rm1(100, 10)), 133)
assert.equal(rm1(100, 20), 0)
assert.equal(Math.round(rm1(100, 15)), 150) // faixas de 15 reps (leg press, extensora) entram no gráfico

// FC: intervalo antes de o relógio conectar não pega leituras de depois
const fcT = { t0: 1_000_000, bpm: [100, 110, 120, 130, 140] }
assert.deepEqual(fcEntre(fcT, 900_000, 980_000), [])
assert.deepEqual(fcEntre(fcT, 1_000_000, 1_005_000), [100, 110])

// dupla progressão
const bateu = [{ kg: 40, reps: 12, feita: 1 }, { kg: 40, reps: 12, feita: 2 }, { kg: 40, reps: 12, feita: 3 }]
let r = sugerir(bateu, 3, 8, 12, 2.5)
assert.ok(r.subiu)
assert.deepEqual(r.series.map((s) => [s.kg, s.reps]), [[42.5, 8], [42.5, 8], [42.5, 8]])
r = sugerir([{ kg: 40, reps: 12 }, { kg: 40, reps: 10 }, { kg: 40, reps: 9 }], 3, 8, 12, 2.5)
assert.ok(!r.subiu)
assert.deepEqual(r.series.map((s) => [s.kg, s.reps]), [[40, 12], [40, 10], [40, 9]])
r = sugerir([{ kg: 40, reps: 12 }, { kg: 40, reps: 12 }], 3, 8, 12, 2.5) // fez menos séries que o plano: não sobe
assert.ok(!r.subiu)
assert.deepEqual(sugerir(null, 2, 8, 12, 2.5).series, [{ kg: 0, reps: 8 }, { kg: 0, reps: 8 }])

// última vez ignora aquecimento e séries não feitas
const s1: Sessao = { id: '1', nome: 'A', inicio: t0, fim: t0 + 3600e3, fc: null, itens: [{ ex: 'supino-reto', repMin: 8, repMax: 12, descanso: 90, series: [{ kg: 20, reps: 10, feita: t0 + 1, aquec: true }, { kg: 60, reps: 8, feita: t0 + 2 }, { kg: 60, reps: 8 }] }] }
assert.deepEqual(ultimaVez([s1], 'supino-reto')!.map((s) => s.kg), [60])
assert.equal(ultimaVez([s1], 'agachamento'), null)

// início estimado não passa da série anterior
const s2: Sessao = { id: '2', nome: 'B', inicio: t0, fc: null, itens: [{ ex: 'x', repMin: 8, repMax: 12, descanso: 90, series: [{ kg: 50, reps: 10, feita: t0 + 60e3 }, { kg: 50, reps: 10, feita: t0 + 70e3 }] }] }
const ini = iniciosDasSeries(s2)
assert.equal(ini.get(s2.itens[0].series[0]), t0 + 60e3 - 35e3)
assert.equal(ini.get(s2.itens[0].series[1]), t0 + 60e3)

// calorias: com FC usa Keytel; sem FC usa MET 5 (80 kg, 1 h → 400 kcal)
assert.equal(calorias({ ...s2, fim: t0 + 3600e3 }, P), 400)
const comFC: Sessao = { ...s2, fim: t0 + 3600e3, fc: { t0, bpm: Array(720).fill(120) } }
const kc = calorias(comFC, P)
assert.ok(kc > 500 && kc < 700, `kcal ${kc}`)

// fechar: FC por série e remove séries não feitas
const f = fechar({ ...comFC, fim: undefined, itens: [...comFC.itens, { ex: 'y', repMin: 8, repMax: 12, descanso: 90, series: [{ kg: 10, reps: 10 }] }] }, P, t0 + 3600e3)
assert.equal(f.itens.length, 1)
assert.equal(f.itens[0].series[0].fcMed, 120)
assert.equal(f.fcMax, 120)

// recordes
const depois: Sessao = { ...s1, id: '3', itens: [{ ex: 'supino-reto', repMin: 8, repMax: 12, descanso: 90, series: [{ kg: 62.5, reps: 8, feita: 5 }] }] }
const rec = recordes([s1], depois)
assert.deepEqual(rec.map((x) => x.tipo), ['1RM', 'Volume'])
assert.deepEqual(recordes([], depois), []) // primeira vez não conta

// anilhas por lado
assert.deepEqual(anilhas(62.5), { out: [20, 1.25], sobra: 0 })
assert.deepEqual(anilhas(100), { out: [25, 15], sobra: 0 })
assert.deepEqual(anilhas(21), { out: [], sobra: 1 })
assert.deepEqual(anilhas(15), { out: [], sobra: 0 })

// ---------- próxima rotina ----------
const A = { id: 'a', nome: 'A' }, B = { id: 'b', nome: 'B' }, C = { id: 'c', nome: 'C' }
const ses = (r: { id?: string; nome: string }, dia: number): Sessao => ({ id: `${r.nome}${dia}`, nome: r.nome, rotinaId: r.id, inicio: t0 + dia * 864e5, fim: t0 + dia * 864e5 + 3600e3, itens: [], fc: null })
assert.equal(proximaRotina([], []), null)
assert.equal(proximaRotina([A, B, C], []), 'a', 'nenhum treino: a primeira')
assert.equal(proximaRotina([A, B, C], [ses(A, 1)]), 'b', 'fez A, B e C nunca: B')
assert.equal(proximaRotina([A, B, C], [ses(A, 1), ses(B, 2)]), 'c', 'rodízio A→B→C')
assert.equal(proximaRotina([A, B, C], [ses(A, 1), ses(B, 2), ses(C, 3)]), 'a', 'volta para a A')
assert.equal(proximaRotina([A, B, C], [ses(A, 1), ses(B, 2), ses(C, 3), ses(A, 4), ses(C, 5)]), 'a', 'segue a ordem dos cards depois da última feita (C → A)')
assert.equal(proximaRotina([A, B, C], [ses(C, 1), ses(A, 2)]), 'b', 'última foi A: B, mesmo que a C seja mais antiga')
// escolha manual manda; id que não existe mais (rotina apagada) é ignorado
assert.equal(proximaRotina([A, B, C], [ses(A, 1)], 'c'), 'c')
assert.equal(proximaRotina([A, B, C], [ses(A, 1)], 'sumiu'), 'b')
assert.equal(proximaRotina([A, B, C], [ses(C, 1)]), 'a', 'fez só a C: dá a volta e sugere A')
assert.equal(proximaRotina([A, B, C], [ses(B, 2), ses(A, 1)]), 'c', 'ordem do histórico não importa, vale a data')
// treino antigo sem rotinaId conta pelo nome; renomeada (com id) não confunde com outra de mesmo nome antigo
assert.equal(ultimaDaRotina([ses({ nome: 'A' }, 3)], A)?.inicio, t0 + 3 * 864e5)
assert.equal(ultimaDaRotina([ses({ id: 'x', nome: 'A' }, 3)], A), null)
assert.equal(proximaRotina([A, B], [ses({ nome: 'A' }, 1)]), 'b')

console.log('calc ok')

// ---------- meta de treinos do ano ----------
{
  const t = (a: number, m: number, d: number) => ({ inicio: new Date(a, m, d, 18).getTime() }) as unknown as Sessao
  const ses = [t(2025, 11, 31), t(2026, 0, 1), t(2026, 2, 10), t(2026, 6, 1)]
  const m = metaDoAno(ses, 100, new Date(2026, 6, 2, 12)) // 2 de julho: metade do ano
  assert.equal(m.ano, 2026)
  assert.equal(m.feitos, 3, 'só treinos de 1º de janeiro em diante (31/12 do ano anterior não conta)')
  assert.equal(m.esperado, 50)
  assert.equal(m.diferenca, -47)
  assert.equal(m.faltam, 97)
  assert.ok(m.porSemana > 3.6 && m.porSemana < 3.9, `por semana: ${m.porSemana}`)
  // virou o ano: zera
  assert.equal(metaDoAno(ses, 100, new Date(2027, 0, 1, 0, 1)).feitos, 0)
  // meta batida e meta desligada
  assert.equal(metaDoAno(ses, 2, new Date(2026, 6, 2)).faltam, 0)
  assert.equal(metaDoAno(ses, 2, new Date(2026, 6, 2)).fracao, 1)
  assert.equal(metaDoAno(ses, 0, new Date(2026, 6, 2)).fracao, 0)
}
console.log('meta do ano ok')
