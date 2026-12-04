import assert from 'node:assert/strict'
import { Profile } from '@garmin/fitsdk'
import { buscarExercicioPorNome, EXERCICIOS, normalizar } from '../src/lib/exercicios.ts'

// ids únicos (o histórico depende deles)
const ids = EXERCICIOS.map((x) => x.id)
assert.equal(new Set(ids).size, ids.length, 'id repetido')
// os ids da primeira versão continuam existindo
for (const id of ['supino-reto', 'leg-press', 'extensora', 'puxada-frente', 'elevacao-pelvica', 'triceps-corda', 'panturrilha-pe', 'russian-twist'])
  assert.ok(ids.includes(id), id)
assert.ok(EXERCICIOS.length >= 220, 'base pequena')

// todo código Garmin existe no FIT SDK oficial
const T = Profile.types as Record<string, Record<number, string>>
for (const x of EXERCICIOS) {
  if (x.cat === 65534) { assert.equal(x.sub, undefined, x.id); continue }
  const cat = T.exerciseCategory[x.cat]
  assert.ok(cat, `${x.id}: categoria ${x.cat}`)
  if (x.sub !== undefined) assert.ok(T[cat + 'ExerciseName']?.[x.sub], `${x.id}: ${cat} ${x.sub} não existe`)
}

// busca pelo nome como vem nas fichas
const acha = (t: string) => buscarExercicioPorNome(EXERCICIOS, t)?.id ?? null
assert.equal(normalizar('  Supino Inc. Halt. '), 'supino inc halt')
assert.equal(acha('Supino Inc. Halt.'), 'supino-inclinado-h')
assert.equal(acha('SUPINO INCLINADO COM HALTERES'), 'supino-inclinado-h')
assert.equal(acha('Leg 45'), 'leg-press')
assert.equal(acha('Leg Press 45°'), 'leg-press')
assert.equal(acha('Puxada Alta'), 'puxada-frente')
assert.equal(acha('Pulley frente'), 'puxada-frente')
assert.equal(acha('Extensora'), 'extensora')
assert.equal(acha('Cadeira Extensora'), 'extensora')
assert.equal(acha('Tríceps Francês Polia'), 'triceps-frances-polia')
assert.equal(acha('Elev. Pélvica'), 'elevacao-pelvica')
assert.equal(acha('elevação lateral'), 'elevacao-lateral')
assert.equal(acha('Rosca alternada com halteres'), 'rosca-alternada')
assert.equal(acha('Remada baixa triângulo'), 'remada-baixa')
assert.equal(acha('Agachamento livre com barra'), 'agachamento')
assert.equal(acha('Abd. Infra'), 'abdominal-infra')
assert.equal(acha('Desenvolvimento c/ halteres'), 'desenvolvimento-h')
assert.equal(acha('Mesa flexora'), 'mesa-flexora')
assert.equal(acha('Supino reto máquina'), 'supino-maquina')
assert.equal(acha('Panturrilha sentada'), 'panturrilha-sentado')
assert.equal(acha('Remada curvada máquina Hammer'), 'remada-maquina') // equipamento citado pesa
assert.equal(acha('Rosca martelo na polia'), 'rosca-martelo-corda')
assert.equal(acha('Barra fixa'), 'barra-fixa')
// sem nada parecido: não inventa
assert.equal(acha('Burpee'), null)
assert.equal(acha('Corrida na esteira'), null)
assert.equal(acha(''), null)

console.log(`exercicios ok — ${EXERCICIOS.length} na base`)
