// Biblioteca de exercícios. `cat`/`sub` são os códigos do Garmin (exerciseCategory e
// <categoria>ExerciseName do FIT SDK): é isso que faz o Garmin Connect mostrar o nome certo.
// `passo` = quanto a carga sobe quando você bate o topo da faixa de repetições.

export type Grupo = 'Peito' | 'Costas' | 'Pernas' | 'Glúteos' | 'Ombros' | 'Bíceps' | 'Tríceps' | 'Abdômen'
export type Equip = 'Barra' | 'Halteres' | 'Máquina' | 'Polia' | 'Peso corporal'
export type Exercicio = { id: string; nome: string; grupo: Grupo; equip: Equip; passo: number; cat: number; sub?: number }

export const GRUPOS: Grupo[] = ['Peito', 'Costas', 'Pernas', 'Glúteos', 'Ombros', 'Bíceps', 'Tríceps', 'Abdômen']
export const EQUIPS: Equip[] = ['Barra', 'Halteres', 'Máquina', 'Polia', 'Peso corporal']
export const PASSO: Record<Equip, number> = { Barra: 2.5, Halteres: 2, Máquina: 5, Polia: 2.5, 'Peso corporal': 2.5 }

const C = { supino: 0, panturrilha: 1, rosca: 7, terra: 8, crucifixo: 9, pelvica: 10, quadril: 11, hiper: 13, lateral: 14, flexora: 15, pernas: 16, afundo: 17, prancha: 19, barra: 21, flexao: 22, remada: 23, desenv: 24, encolhe: 26, agacha: 28, triceps: 30, core: 5, abd: 6, nenhum: 65534 }

const e = (id: string, nome: string, grupo: Grupo, equip: Equip, cat: number, sub?: number): Exercicio =>
  ({ id, nome, grupo, equip, passo: PASSO[equip], cat, sub })

export const EXERCICIOS: Exercicio[] = [
  e('supino-reto', 'Supino reto', 'Peito', 'Barra', C.supino, 1),
  e('supino-inclinado', 'Supino inclinado', 'Peito', 'Barra', C.supino, 8),
  e('supino-reto-h', 'Supino reto com halteres', 'Peito', 'Halteres', C.supino, 6),
  e('supino-inclinado-h', 'Supino inclinado com halteres', 'Peito', 'Halteres', C.supino, 9),
  e('supino-smith', 'Supino no Smith', 'Peito', 'Máquina', C.supino, 22),
  e('supino-maquina', 'Supino máquina', 'Peito', 'Máquina', C.supino),
  e('crucifixo-h', 'Crucifixo com halteres', 'Peito', 'Halteres', C.crucifixo, 2),
  e('crossover', 'Crossover', 'Peito', 'Polia', C.crucifixo, 0),
  e('peck-deck', 'Peck deck (voador)', 'Peito', 'Máquina', C.crucifixo),
  e('flexao', 'Flexão de braço', 'Peito', 'Peso corporal', C.flexao, 77),
  e('paralelas', 'Paralelas', 'Peito', 'Peso corporal', C.triceps, 2),

  e('barra-fixa', 'Barra fixa', 'Costas', 'Peso corporal', C.barra, 38),
  e('barra-fixa-supinada', 'Barra fixa supinada', 'Costas', 'Peso corporal', C.barra, 3),
  e('puxada-frente', 'Puxada frontal', 'Costas', 'Polia', C.barra, 13),
  e('puxada-aberta', 'Puxada aberta', 'Costas', 'Polia', C.barra, 25),
  e('puxada-triangulo', 'Puxada com triângulo', 'Costas', 'Polia', C.barra, 5),
  e('pulldown', 'Pulldown braço estendido', 'Costas', 'Polia', C.barra, 20),
  e('remada-curvada', 'Remada curvada', 'Costas', 'Barra', C.remada, 45),
  e('remada-cavalinho', 'Remada cavalinho (T)', 'Costas', 'Barra', C.remada, 28),
  e('remada-unilateral', 'Remada unilateral', 'Costas', 'Halteres', C.remada, 2),
  e('remada-baixa', 'Remada baixa', 'Costas', 'Polia', C.remada, 18),
  e('remada-maquina', 'Remada máquina', 'Costas', 'Máquina', C.remada),
  e('terra', 'Levantamento terra', 'Costas', 'Barra', C.terra, 0),
  e('encolhimento-h', 'Encolhimento', 'Costas', 'Halteres', C.encolhe, 5),
  e('hiperextensao', 'Hiperextensão lombar', 'Costas', 'Peso corporal', C.hiper),

  e('agachamento', 'Agachamento livre', 'Pernas', 'Barra', C.agacha, 6),
  e('agachamento-frontal', 'Agachamento frontal', 'Pernas', 'Barra', C.agacha, 8),
  e('agachamento-smith', 'Agachamento no Smith', 'Pernas', 'Máquina', C.agacha),
  e('goblet', 'Agachamento goblet', 'Pernas', 'Halteres', C.agacha, 37),
  e('leg-press', 'Leg press', 'Pernas', 'Máquina', C.agacha, 0),
  e('hack', 'Hack', 'Pernas', 'Máquina', C.agacha, 9),
  e('bulgaro', 'Agachamento búlgaro', 'Pernas', 'Halteres', C.afundo, 18),
  e('afundo', 'Afundo / passada', 'Pernas', 'Halteres', C.afundo, 21),
  e('extensora', 'Cadeira extensora', 'Pernas', 'Máquina', C.nenhum),
  e('mesa-flexora', 'Mesa flexora', 'Pernas', 'Máquina', C.flexora, 0),
  e('cadeira-flexora', 'Cadeira flexora', 'Pernas', 'Máquina', C.flexora, 0),
  e('stiff', 'Stiff', 'Pernas', 'Barra', C.terra, 23),
  e('panturrilha-pe', 'Panturrilha em pé', 'Pernas', 'Máquina', C.panturrilha, 18),
  e('panturrilha-sentado', 'Panturrilha sentado', 'Pernas', 'Máquina', C.panturrilha, 6),

  e('elevacao-pelvica', 'Elevação pélvica', 'Glúteos', 'Barra', C.pelvica, 1),
  e('abdutora', 'Cadeira abdutora', 'Glúteos', 'Máquina', C.quadril),
  e('adutora', 'Cadeira adutora', 'Glúteos', 'Máquina', C.quadril),
  e('gluteo-polia', 'Glúteo na polia (coice)', 'Glúteos', 'Polia', C.quadril, 30),

  e('desenvolvimento', 'Desenvolvimento militar', 'Ombros', 'Barra', C.desenv, 14),
  e('desenvolvimento-h', 'Desenvolvimento com halteres', 'Ombros', 'Halteres', C.desenv, 17),
  e('desenvolvimento-maquina', 'Desenvolvimento máquina', 'Ombros', 'Máquina', C.desenv),
  e('arnold', 'Desenvolvimento Arnold', 'Ombros', 'Halteres', C.desenv, 1),
  e('elevacao-lateral', 'Elevação lateral', 'Ombros', 'Halteres', C.lateral, 34),
  e('elevacao-lateral-polia', 'Elevação lateral na polia', 'Ombros', 'Polia', C.lateral, 14),
  e('elevacao-frontal', 'Elevação frontal', 'Ombros', 'Halteres', C.desenv, 28),
  e('crucifixo-inverso', 'Crucifixo inverso', 'Ombros', 'Halteres', C.lateral, 3),
  e('face-pull', 'Face pull', 'Ombros', 'Polia', C.remada, 5),

  e('rosca-direta', 'Rosca direta', 'Bíceps', 'Barra', C.rosca, 3),
  e('rosca-w', 'Rosca com barra W', 'Bíceps', 'Barra', C.rosca, 38),
  e('rosca-alternada', 'Rosca alternada', 'Bíceps', 'Halteres', C.rosca, 0),
  e('rosca-martelo', 'Rosca martelo', 'Bíceps', 'Halteres', C.rosca, 16),
  e('rosca-scott', 'Rosca Scott', 'Bíceps', 'Barra', C.rosca, 19),
  e('rosca-polia', 'Rosca na polia', 'Bíceps', 'Polia', C.rosca, 8),
  e('rosca-inclinada', 'Rosca inclinada', 'Bíceps', 'Halteres', C.rosca, 2),

  e('triceps-corda', 'Tríceps corda', 'Tríceps', 'Polia', C.triceps, 19),
  e('triceps-pulley', 'Tríceps pulley (barra)', 'Tríceps', 'Polia', C.triceps, 17),
  e('triceps-testa', 'Tríceps testa', 'Tríceps', 'Barra', C.triceps, 13),
  e('triceps-frances', 'Tríceps francês', 'Tríceps', 'Halteres', C.triceps, 25),
  e('triceps-coice', 'Tríceps coice na polia', 'Tríceps', 'Polia', C.triceps, 3),
  e('mergulho-banco', 'Mergulho no banco', 'Tríceps', 'Peso corporal', C.triceps, 0),

  e('abdominal', 'Abdominal', 'Abdômen', 'Peso corporal', C.abd, 83),
  e('abdominal-polia', 'Abdominal na polia', 'Abdômen', 'Polia', C.abd, 1),
  e('elevacao-pernas', 'Elevação de pernas na barra', 'Abdômen', 'Peso corporal', C.pernas, 1),
  e('prancha', 'Prancha (reps = segundos)', 'Abdômen', 'Peso corporal', C.prancha, 43),
  e('russian-twist', 'Russian twist', 'Abdômen', 'Peso corporal', C.core, 46),
]

export const novoExercicio = (nome: string, grupo: Grupo, equip: Equip): Exercicio =>
  ({ id: 'meu-' + Date.now().toString(36), nome, grupo, equip, passo: PASSO[equip], cat: C.nenhum })
