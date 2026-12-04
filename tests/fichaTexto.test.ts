// Ficha a partir do texto do OCR (leitura no celular, sem IA): formatos comuns e erros típicos de leitura.
import assert from 'node:assert/strict'
import { corrigirTexto, interpretarFicha, vocabulario } from '../src/lib/fichaTexto.ts'
import { EXERCICIOS } from '../src/lib/exercicios.ts'

const ler = (t: string) => interpretarFicha(t, EXERCICIOS, 90)

// formato do app da academia do usuário: "4x nome" + "8-10 rep | 10 kg", com o card de outro treino atrás
{
  const f = ler(`Treinos
Foco atenção 1
Treino b
Treino a
4x supino articulado máquina
8-10 rep | 10 kg
4x puxada alta na polia
8-10 rep | kg
Ax cadeira extensora
10-12 rep | 40 kg
4x elevação lateral com halteres
8-10 rep | 6 kg
OK
22 sessões`)
  assert.equal(f.nome, 'Treino a', 'último título antes dos exercícios')
  assert.equal(f.itens.length, 4)
  assert.deepEqual(f.itens.map((x) => [x.series, x.repMin, x.repMax]), [[4, 8, 10], [4, 8, 10], [4, 10, 12], [4, 8, 10]])
  assert.equal(f.itens[2].nomeOriginal, 'Cadeira extensora', '"Ax" (4 lido como A) vira 4 séries')
  for (const x of f.itens) assert.ok(x.exId, `${x.nomeOriginal}: achou na base`)
  assert.equal(f.itens[0].descanso, 90, 'sem descanso no print: padrão')
}

// erros de OCR nas letras e o traço da faixa sumindo
{
  const f = ler(`Treino A
4x supino artlculado maqulna
810 rep | 10 kg
3x cadelra flexora
1012 rep`)
  assert.deepEqual(f.itens.map((x) => [x.series, x.repMin, x.repMax]), [[4, 8, 10], [3, 10, 12]])
  assert.ok(f.itens.every((x) => x.exId), 'nomes corrigidos acham a base')
}
assert.equal(corrigirTexto('Agachamcnto livre', vocabulario(EXERCICIOS)), 'agachamento livre')

// os dois prints repetem a borda da rolagem: o exercício repetido fica um só
assert.equal(ler(`4x leg press 45\n10-12 rep\n4x leg press 45\n10-12 rep\n3x stiff\n10 rep`).itens.length, 2)

// outros formatos comuns de ficha
{
  const f = ler('Supino reto 4x10-12\nRosca direta 3x12 descanso 60s')
  assert.deepEqual(f.itens.map((x) => [x.series, x.repMin, x.repMax, x.descanso]), [[4, 10, 12, 90], [3, 12, 12, 60]])
  assert.ok(f.itens.every((x) => x.exId), 'achou os dois na base')
}
{
  const f = ler('Remada curvada\n3 séries · 12 reps · descanso 1\'30')
  assert.equal(f.itens.length, 1)
  assert.deepEqual([f.itens[0].series, f.itens[0].repMin, f.itens[0].repMax, f.itens[0].descanso], [3, 12, 12, 90])
}
assert.equal(ler('Rosca direta 3x12 descanso 60s').itens[0].descanso, 60)

// exercício fora da base: vira novo, com grupo/equipamento pelo nome
{
  const x = ler('3x burpee com salto na caixa\n15 rep').itens[0]
  assert.equal(x.exId, null)
  assert.equal(x.nomeOriginal, 'Burpee com salto na caixa')
}
assert.equal(ler('3x tríceps corda no crossover\n12 rep').itens[0].grupo, 'Tríceps')

// texto sem ficha: nada
assert.equal(ler('Não é possível baixar imagens neste aplicativo\nOK').itens.length, 0)
assert.equal(ler('').itens.length, 0)

console.log('fichaTexto ok')
