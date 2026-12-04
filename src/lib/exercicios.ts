// Biblioteca de exercícios. `cat`/`sub` são os códigos do Garmin (exerciseCategory e
// <categoria>ExerciseName do FIT SDK): é isso que faz o Garmin Connect mostrar o nome certo.
// `passo` = quanto a carga sobe quando você bate o topo da faixa de repetições.
// `apelidos` = como o exercício aparece em fichas e apps de academia (busca e importação de print).
// ATENÇÃO: nunca mude nem apague um `id` — o histórico, a progressão e os recordes usam ele.

export type Grupo = 'Peito' | 'Costas' | 'Pernas' | 'Glúteos' | 'Ombros' | 'Bíceps' | 'Tríceps' | 'Abdômen' | 'Antebraço'
export type Equip = 'Barra' | 'Halteres' | 'Máquina' | 'Polia' | 'Peso corporal'
export type Exercicio = { id: string; nome: string; grupo: Grupo; equip: Equip; passo: number; cat: number; sub?: number; apelidos?: string[] }

export const GRUPOS: Grupo[] = ['Peito', 'Costas', 'Pernas', 'Glúteos', 'Ombros', 'Bíceps', 'Tríceps', 'Abdômen', 'Antebraço']
export const EQUIPS: Equip[] = ['Barra', 'Halteres', 'Máquina', 'Polia', 'Peso corporal']
export const PASSO: Record<Equip, number> = { Barra: 2.5, Halteres: 2, Máquina: 5, Polia: 2.5, 'Peso corporal': 2.5 }

const C = {
  supino: 0, panturrilha: 1, carry: 3, chop: 4, core: 5, abd: 6, rosca: 7, terra: 8, crucifixo: 9, pelvica: 10, quadril: 11,
  hiper: 13, lateral: 14, flexora: 15, pernas: 16, afundo: 17, prancha: 19, barra: 21, flexao: 22, remada: 23, desenv: 24,
  encolhe: 26, situp: 27, agacha: 28, triceps: 30, nenhum: 65534,
}

/** e(id, nome, grupo, equipamento, categoria Garmin, subtipo Garmin, apelidos separados por |) */
const e = (id: string, nome: string, grupo: Grupo, equip: Equip, cat: number, sub?: number, apelidos?: string): Exercicio =>
  ({ id, nome, grupo, equip, passo: PASSO[equip], cat, sub, ...(apelidos ? { apelidos: apelidos.split('|') } : {}) })

export const EXERCICIOS: Exercicio[] = [
  // ---------------- Peito ----------------
  e('supino-reto', 'Supino reto', 'Peito', 'Barra', C.supino, 1, 'Supino Reto Barra|Sup. Reto|Supino Reto c/ Barra|Bench Press'),
  e('supino-inclinado', 'Supino inclinado', 'Peito', 'Barra', C.supino, 8, 'Supino Inclinado Barra|Sup. Inc.|Supino Inc. Barra'),
  e('supino-reto-h', 'Supino reto com halteres', 'Peito', 'Halteres', C.supino, 6, 'Supino Reto Halt.|Supino Halteres|Sup. Reto Halt.|Supino c/ Halteres'),
  e('supino-inclinado-h', 'Supino inclinado com halteres', 'Peito', 'Halteres', C.supino, 9, 'Supino Inc. Halt.|Supino Inclinado Halteres|Sup. Inc. Halt.'),
  e('supino-smith', 'Supino no Smith', 'Peito', 'Máquina', C.supino, 22, 'Supino Reto Smith|Supino Smith'),
  e('supino-maquina', 'Supino máquina', 'Peito', 'Máquina', C.supino, undefined, 'Chest Press|Supino Sentado Máquina|Supino Vertical|Supino Reto Máquina'),
  e('crucifixo-h', 'Crucifixo com halteres', 'Peito', 'Halteres', C.crucifixo, 2, 'Crucifixo Reto|Crucifixo Halt.|Fly'),
  e('crossover', 'Crossover', 'Peito', 'Polia', C.crucifixo, 0, 'Cross Over|Crossover Polia Alta|Crucifixo Polia'),
  e('peck-deck', 'Peck deck (voador)', 'Peito', 'Máquina', C.crucifixo, undefined, 'Voador|Peck Deck|Fly Máquina|Crucifixo Máquina|Pec Deck'),
  e('flexao', 'Flexão de braço', 'Peito', 'Peso corporal', C.flexao, 77, 'Flexão|Apoio|Push Up'),
  e('paralelas', 'Paralelas', 'Peito', 'Peso corporal', C.triceps, 2, 'Mergulho Paralelas|Dips|Mergulho'),
  e('supino-declinado', 'Supino declinado', 'Peito', 'Barra', C.supino, undefined, 'Supino Decl.|Supino Declinado Barra|Sup. Decl.'),
  e('supino-declinado-h', 'Supino declinado com halteres', 'Peito', 'Halteres', C.supino, 5, 'Supino Decl. Halt.|Supino Declinado Halteres'),
  e('supino-inclinado-smith', 'Supino inclinado no Smith', 'Peito', 'Máquina', C.supino, 10, 'Supino Inc. Smith|Supino Inclinado Smith'),
  e('supino-declinado-smith', 'Supino declinado no Smith', 'Peito', 'Máquina', C.supino, undefined, 'Supino Decl. Smith'),
  e('supino-articulado', 'Supino reto articulado', 'Peito', 'Máquina', C.supino, undefined, 'Supino Articulado|Supino Máquina Articulada|Chest Press Articulado'),
  e('supino-inclinado-maquina', 'Supino inclinado máquina', 'Peito', 'Máquina', C.supino, undefined, 'Supino Inc. Máquina|Supino Inclinado Articulado|Supino Inc. Articulado'),
  e('supino-declinado-maquina', 'Supino declinado máquina', 'Peito', 'Máquina', C.supino, undefined, 'Supino Decl. Máquina|Supino Declinado Articulado'),
  e('supino-neutro-h', 'Supino com halteres pegada neutra', 'Peito', 'Halteres', C.supino, 13, 'Supino Neutro Halt.|Supino Pegada Neutra'),
  e('supino-inclinado-neutro-h', 'Supino inclinado com halteres pegada neutra', 'Peito', 'Halteres', C.supino, 14, 'Supino Inc. Neutro|Supino Inclinado Neutro'),
  e('supino-unilateral-h', 'Supino unilateral com halter', 'Peito', 'Halteres', C.supino, 21, 'Supino Unilateral|Supino Unil. Halt.'),
  e('supino-polia', 'Supino na polia', 'Peito', 'Polia', C.supino, 20, 'Chest Press Polia|Supino Cross|Supino Unilateral Polia'),
  e('supino-chao', 'Supino no chão', 'Peito', 'Barra', C.supino, 3, 'Floor Press'),
  e('crucifixo-inclinado-h', 'Crucifixo inclinado com halteres', 'Peito', 'Halteres', C.crucifixo, 3, 'Crucifixo Inc.|Crucifixo Inclinado|Fly Inclinado'),
  e('crucifixo-declinado-h', 'Crucifixo declinado com halteres', 'Peito', 'Halteres', C.crucifixo, 1, 'Crucifixo Decl.|Crucifixo Declinado'),
  e('crossover-baixo', 'Crossover polia baixa', 'Peito', 'Polia', C.crucifixo, 0, 'Crossover Baixo|Cross Polia Baixa|Crucifixo Polia Baixa'),
  e('crossover-medio', 'Crossover polia média', 'Peito', 'Polia', C.crucifixo, 0, 'Crossover Médio|Cross Polia Média'),
  e('crucifixo-polia-banco', 'Crucifixo na polia (banco)', 'Peito', 'Polia', C.crucifixo, 0, 'Crucifixo Polia Banco|Crucifixo Reto Polia|Crucifixo Inclinado Polia'),
  e('peck-deck-unilateral', 'Peck deck unilateral', 'Peito', 'Máquina', C.crucifixo, undefined, 'Voador Unilateral'),
  e('pullover-h', 'Pullover com halter', 'Peito', 'Halteres', C.barra, undefined, 'Pullover|Pull Over|Pullover Halter'),
  e('pullover-w', 'Pullover com barra W', 'Peito', 'Barra', C.barra, 8, 'Pullover Barra|Pullover W'),
  e('flexao-inclinada', 'Flexão inclinada', 'Peito', 'Peso corporal', C.flexao, 27, 'Flexão Inclinada|Flexão no Banco'),
  e('flexao-declinada', 'Flexão declinada', 'Peito', 'Peso corporal', C.flexao, 13, 'Flexão Declinada|Flexão Pés Elevados'),
  e('flexao-joelhos', 'Flexão com joelhos apoiados', 'Peito', 'Peso corporal', C.flexao, 33, 'Flexão Joelho|Flexão de Joelhos'),
  e('flexao-aberta', 'Flexão pegada aberta', 'Peito', 'Peso corporal', C.flexao, 85, 'Flexão Aberta'),

  // ---------------- Costas ----------------
  e('barra-fixa', 'Barra fixa', 'Costas', 'Peso corporal', C.barra, 38, 'Barra Fixa Pronada|Pull Up|Barra'),
  e('barra-fixa-supinada', 'Barra fixa supinada', 'Costas', 'Peso corporal', C.barra, 3, 'Chin Up|Barra Supinada'),
  e('puxada-frente', 'Puxada frontal', 'Costas', 'Polia', C.barra, 13, 'Puxada Alta|Puxada Frente|Pulley Frente|Puxada Alta Frente|Pulldown Frente|Puxada Pronada|Lat Pulldown'),
  e('puxada-aberta', 'Puxada aberta', 'Costas', 'Polia', C.barra, 25, 'Puxada Alta Aberta|Puxada Pegada Aberta|Pulley Aberto'),
  e('puxada-triangulo', 'Puxada com triângulo', 'Costas', 'Polia', C.barra, 5, 'Puxada Triângulo|Puxada Alta Triângulo|Puxada Fechada'),
  e('pulldown', 'Pulldown braço estendido', 'Costas', 'Polia', C.barra, 20, 'Pulldown|Pull Down|Pulldown Corda|Puxada Braço Estendido'),
  e('remada-curvada', 'Remada curvada', 'Costas', 'Barra', C.remada, 45, 'Remada Curvada Barra|Remada Curv.|Remada Curvada Pronada'),
  e('remada-cavalinho', 'Remada cavalinho (T)', 'Costas', 'Barra', C.remada, 28, 'Remada Cavalinho|T-Bar|Remada T|Cavalinho'),
  e('remada-unilateral', 'Remada unilateral', 'Costas', 'Halteres', C.remada, 2, 'Serrote|Remada Serrote|Remada Unilateral Halt.|Remada Unil.'),
  e('remada-baixa', 'Remada baixa', 'Costas', 'Polia', C.remada, 18, 'Remada Sentada|Remada Baixa Polia|Remada Sentada Polia|Remada Baixa Triângulo'),
  e('remada-maquina', 'Remada máquina', 'Costas', 'Máquina', C.remada, undefined, 'Remada Sentada Máquina|Remada Articulada|Remada Máq.'),
  e('terra', 'Levantamento terra', 'Costas', 'Barra', C.terra, 0, 'Terra|Deadlift|Lev. Terra'),
  e('encolhimento-h', 'Encolhimento', 'Costas', 'Halteres', C.encolhe, 5, 'Encolhimento Halteres|Encolhimento Halt.|Shrug'),
  e('hiperextensao', 'Hiperextensão lombar', 'Costas', 'Peso corporal', C.hiper, undefined, 'Hiperextensão|Lombar|Extensão Lombar|Banco Romano'),
  e('barra-fixa-neutra', 'Barra fixa pegada neutra', 'Costas', 'Peso corporal', C.barra, 43, 'Barra Neutra'),
  e('barra-fixa-aberta', 'Barra fixa pegada aberta', 'Costas', 'Peso corporal', C.barra, 26, 'Barra Aberta'),
  e('barra-assistida', 'Barra fixa assistida (graviton)', 'Costas', 'Máquina', C.barra, 42, 'Graviton|Barra Assistida|Gravitron'),
  e('puxada-supinada', 'Puxada supinada', 'Costas', 'Polia', C.barra, 18, 'Puxada Alta Supinada|Puxada Pegada Supinada|Pulley Supinado'),
  e('puxada-neutra', 'Puxada pegada neutra', 'Costas', 'Polia', C.barra, 13, 'Puxada Neutra|Puxada Alta Neutra'),
  e('puxada-fechada-pronada', 'Puxada pegada fechada', 'Costas', 'Polia', C.barra, 5, 'Puxada Fechada Pronada'),
  e('puxada-unilateral', 'Puxada unilateral', 'Costas', 'Polia', C.barra, 13, 'Puxada Unil.|Puxada Alta Unilateral'),
  e('puxada-articulada', 'Puxada articulada', 'Costas', 'Máquina', C.barra, 13, 'Puxada Máquina|Puxada Alta Articulada|Pulldown Máquina'),
  e('puxada-nuca', 'Puxada por trás da nuca', 'Costas', 'Polia', C.barra, 13, 'Puxada Nuca|Puxada Atrás|Pulley Costas'),
  e('pullover-polia', 'Pullover na polia', 'Costas', 'Polia', C.barra, 19, 'Pullover Polia|Pullover Corda'),
  e('pulldown-unilateral', 'Pulldown unilateral', 'Costas', 'Polia', C.barra, 20, 'Pulldown Unil.'),
  e('remada-curvada-supinada', 'Remada curvada supinada', 'Costas', 'Barra', C.remada, 16, 'Remada Supinada|Remada Curvada Supinada'),
  e('remada-curvada-h', 'Remada curvada com halteres', 'Costas', 'Halteres', C.remada, 47, 'Remada Curvada Halt.'),
  e('remada-smith', 'Remada curvada no Smith', 'Costas', 'Máquina', C.remada, 45, 'Remada Smith'),
  e('remada-pendlay', 'Remada Pendlay', 'Costas', 'Barra', C.remada, 45, 'Pendlay'),
  e('remada-baixa-aberta', 'Remada baixa pegada aberta', 'Costas', 'Polia', C.remada, 33, 'Remada Aberta|Remada Sentada Aberta'),
  e('remada-baixa-supinada', 'Remada baixa supinada', 'Costas', 'Polia', C.remada, 48, 'Remada Baixa Supinada|Remada Sentada Supinada'),
  e('remada-baixa-unilateral', 'Remada baixa unilateral', 'Costas', 'Polia', C.remada, 20, 'Remada Unilateral Polia|Remada Polia Unil.'),
  e('remada-polia-alta', 'Remada na polia alta', 'Costas', 'Polia', C.remada, 1, 'Remada Alta Polia Sentado|High Row'),
  e('remada-articulada-unilateral', 'Remada articulada unilateral', 'Costas', 'Máquina', C.remada, 20, 'Remada Máquina Unilateral|Remada Unil. Máquina'),
  e('remada-cavalinho-maquina', 'Remada cavalinho máquina', 'Costas', 'Máquina', C.remada, 28, 'Cavalinho Máquina|T-Bar Máquina|Remada T Máquina'),
  e('remada-apoiada', 'Remada apoiada no banco', 'Costas', 'Halteres', C.remada, 40, 'Remada Apoiada|Remada Banco Inclinado|Remada Peito Apoiado'),
  e('remada-meadows', 'Remada Meadows', 'Costas', 'Barra', C.remada, 13, 'Meadows'),
  e('remada-invertida', 'Remada invertida', 'Costas', 'Peso corporal', C.remada, 35, 'Remada Australiana|Remada Inversa'),
  e('terra-h', 'Levantamento terra com halteres', 'Costas', 'Halteres', C.terra, 2, 'Terra Halteres|Terra Halt.'),
  e('terra-hex', 'Levantamento terra com trap bar', 'Costas', 'Barra', C.terra, 17, 'Terra Hexagonal|Trap Bar|Terra Hex'),
  e('rack-pull', 'Rack pull', 'Costas', 'Barra', C.terra, 7, 'Terra Parcial|Rack Pull'),
  e('encolhimento-barra', 'Encolhimento com barra', 'Costas', 'Barra', C.encolhe, 1, 'Encolhimento Barra'),
  e('encolhimento-smith', 'Encolhimento no Smith', 'Costas', 'Máquina', C.encolhe, 3, 'Encolhimento Smith'),
  e('encolhimento-maquina', 'Encolhimento máquina', 'Costas', 'Máquina', C.encolhe, undefined, 'Encolhimento Máq.'),
  e('encolhimento-polia', 'Encolhimento na polia', 'Costas', 'Polia', C.encolhe, undefined, 'Encolhimento Polia'),
  e('hiperextensao-maquina', 'Lombar máquina', 'Costas', 'Máquina', C.hiper, undefined, 'Extensão Lombar Máquina|Lombar Máq.'),
  e('superman', 'Superman', 'Costas', 'Peso corporal', C.hiper, 29, 'Super Homem'),

  // ---------------- Pernas ----------------
  e('agachamento', 'Agachamento livre', 'Pernas', 'Barra', C.agacha, 6, 'Agachamento|Agach. Livre|Agachamento Barra|Back Squat|Agachamento Livre Barra'),
  e('agachamento-frontal', 'Agachamento frontal', 'Pernas', 'Barra', C.agacha, 8, 'Agach. Frontal|Front Squat'),
  e('agachamento-smith', 'Agachamento no Smith', 'Pernas', 'Máquina', C.agacha, undefined, 'Agachamento Smith|Agach. Smith|Smith'),
  e('goblet', 'Agachamento goblet', 'Pernas', 'Halteres', C.agacha, 37, 'Goblet|Goblet Squat|Agachamento Taça'),
  e('leg-press', 'Leg press', 'Pernas', 'Máquina', C.agacha, 0, 'Leg Press 45|Leg 45|Leg Press 45°|Leg 45°|Leg'),
  e('hack', 'Hack', 'Pernas', 'Máquina', C.agacha, 9, 'Hack Squat|Agachamento Hack|Hack Machine'),
  e('bulgaro', 'Agachamento búlgaro', 'Pernas', 'Halteres', C.afundo, 18, 'Búlgaro|Agach. Búlgaro|Bulgarian'),
  e('afundo', 'Afundo / passada', 'Pernas', 'Halteres', C.afundo, 21, 'Afundo|Passada|Avanço|Lunge'),
  e('extensora', 'Cadeira extensora', 'Pernas', 'Máquina', C.nenhum, undefined, 'Extensora|Cad. Extensora|Extensão de Joelhos|Leg Extension'),
  e('mesa-flexora', 'Mesa flexora', 'Pernas', 'Máquina', C.flexora, 0, 'Flexora Deitada|Mesa Flex.|Flexora|Leg Curl'),
  e('cadeira-flexora', 'Cadeira flexora', 'Pernas', 'Máquina', C.flexora, 0, 'Flexora Sentada|Cad. Flexora|Flexora Sentado'),
  e('stiff', 'Stiff', 'Pernas', 'Barra', C.terra, 23, 'Stiff Barra|Terra Stiff'),
  e('panturrilha-pe', 'Panturrilha em pé', 'Pernas', 'Máquina', C.panturrilha, 18, 'Panturrilha|Gêmeos em Pé|Panturrilha Máquina|Panturrilha em Pé Máquina'),
  e('panturrilha-sentado', 'Panturrilha sentado', 'Pernas', 'Máquina', C.panturrilha, 6, 'Gêmeos Sentado|Panturrilha Sentada|Sóleo'),
  e('leg-press-horizontal', 'Leg press horizontal', 'Pernas', 'Máquina', C.agacha, 0, 'Leg Horizontal|Leg Press Sentado'),
  e('leg-press-unilateral', 'Leg press unilateral', 'Pernas', 'Máquina', C.agacha, 0, 'Leg Unilateral|Leg 45 Unilateral|Leg Press Unil.'),
  e('leg-press-vertical', 'Leg press vertical', 'Pernas', 'Máquina', C.agacha, 0, 'Leg Vertical'),
  e('agachamento-sumo-h', 'Agachamento sumô com halter', 'Pernas', 'Halteres', C.agacha, 69, 'Agachamento Sumô|Sumô Halter|Agach. Sumô'),
  e('agachamento-sumo-barra', 'Agachamento sumô com barra', 'Pernas', 'Barra', C.agacha, 84, 'Sumô Barra'),
  e('agachamento-sumo-smith', 'Agachamento sumô no Smith', 'Pernas', 'Máquina', C.agacha, 69, 'Sumô Smith'),
  e('agachamento-livre-corpo', 'Agachamento com peso corporal', 'Pernas', 'Peso corporal', C.agacha, 100, 'Agachamento Livre sem Peso|Air Squat'),
  e('agachamento-halteres', 'Agachamento com halteres', 'Pernas', 'Halteres', C.agacha, 29, 'Agachamento Halt.'),
  e('agachamento-frontal-h', 'Agachamento frontal com halteres', 'Pernas', 'Halteres', C.agacha, 27, 'Agach. Frontal Halt.'),
  e('agachamento-caixa', 'Agachamento no banco (box)', 'Pernas', 'Barra', C.agacha, 7, 'Box Squat|Agachamento Box'),
  e('agachamento-zercher', 'Agachamento Zercher', 'Pernas', 'Barra', C.agacha, 86, 'Zercher'),
  e('agachamento-pendulo', 'Agachamento pêndulo', 'Pernas', 'Máquina', C.agacha, undefined, 'Pêndulo|Pendulum Squat'),
  e('agachamento-v-squat', 'Agachamento V-squat', 'Pernas', 'Máquina', C.agacha, undefined, 'V-Squat|V Squat|Agachamento Máquina'),
  e('agachamento-belt', 'Agachamento belt squat', 'Pernas', 'Máquina', C.agacha, undefined, 'Belt Squat|Agachamento Cinto'),
  e('agachamento-unilateral', 'Agachamento unilateral (pistol)', 'Pernas', 'Peso corporal', C.agacha, 47, 'Pistol|Agachamento Pistola'),
  e('sissy', 'Sissy squat', 'Pernas', 'Peso corporal', C.agacha, undefined, 'Sissy|Agachamento Sissy'),
  e('afundo-barra', 'Afundo com barra', 'Pernas', 'Barra', C.afundo, 10, 'Passada Barra|Avanço Barra|Afundo Barra'),
  e('afundo-smith', 'Afundo no Smith', 'Pernas', 'Máquina', C.afundo, 13, 'Afundo Smith|Passada Smith|Avanço Smith'),
  e('afundo-estatico', 'Afundo estático com halteres', 'Pernas', 'Halteres', C.agacha, 28, 'Afundo Estático|Split Squat|Agachamento Afundo'),
  e('passada-andando', 'Passada andando', 'Pernas', 'Halteres', C.afundo, 77, 'Passada Caminhando|Avanço Caminhando|Walking Lunge|Passada Alternada'),
  e('afundo-reverso', 'Afundo reverso', 'Pernas', 'Halteres', C.afundo, 82, 'Passada Reversa|Recuo|Avanço para Trás'),
  e('afundo-reverso-barra', 'Afundo reverso com barra', 'Pernas', 'Barra', C.afundo, 11, 'Recuo Barra'),
  e('bulgaro-barra', 'Agachamento búlgaro com barra', 'Pernas', 'Barra', C.afundo, 7, 'Búlgaro Barra'),
  e('bulgaro-smith', 'Agachamento búlgaro no Smith', 'Pernas', 'Máquina', C.afundo, 7, 'Búlgaro Smith'),
  e('passada-lateral', 'Afundo lateral', 'Pernas', 'Halteres', C.afundo, 25, 'Passada Lateral|Avanço Lateral|Side Lunge'),
  e('step-up', 'Subida no banco (step up)', 'Pernas', 'Halteres', C.agacha, 32, 'Step Up|Subida no Step|Subida no Caixote'),
  e('extensora-unilateral', 'Cadeira extensora unilateral', 'Pernas', 'Máquina', C.nenhum, undefined, 'Extensora Unilateral|Extensora Unil.'),
  e('mesa-flexora-unilateral', 'Mesa flexora unilateral', 'Pernas', 'Máquina', C.flexora, 0, 'Flexora Unilateral|Mesa Flexora Unil.'),
  e('cadeira-flexora-unilateral', 'Cadeira flexora unilateral', 'Pernas', 'Máquina', C.flexora, 0, 'Flexora Sentada Unilateral'),
  e('flexora-em-pe', 'Flexora em pé', 'Pernas', 'Máquina', C.flexora, 0, 'Flexora Vertical|Flexora em Pé Unilateral|Flexão de Joelho em Pé'),
  e('flexora-nordica', 'Flexora nórdica', 'Pernas', 'Peso corporal', C.flexora, undefined, 'Nordic Curl|Flexão Nórdica'),
  e('stiff-h', 'Stiff com halteres', 'Pernas', 'Halteres', C.terra, 4, 'Stiff Halteres|Stiff Halt.'),
  e('stiff-unilateral', 'Stiff unilateral', 'Pernas', 'Halteres', C.terra, 14, 'Stiff Unil.|Terra Romeno Unilateral'),
  e('stiff-smith', 'Stiff no Smith', 'Pernas', 'Máquina', C.terra, 1, 'Stiff Smith'),
  e('terra-romeno', 'Levantamento terra romeno', 'Pernas', 'Barra', C.terra, 23, 'Terra Romeno|RDL|Romanian Deadlift'),
  e('terra-sumo', 'Levantamento terra sumô', 'Pernas', 'Barra', C.terra, 15, 'Terra Sumô|Sumo Deadlift'),
  e('bom-dia', 'Bom dia (good morning)', 'Pernas', 'Barra', C.flexora, 2, 'Good Morning|Bom Dia'),
  e('panturrilha-leg', 'Panturrilha no leg press', 'Pernas', 'Máquina', C.panturrilha, undefined, 'Panturrilha Leg|Gêmeos no Leg|Panturrilha Leg 45'),
  e('panturrilha-smith', 'Panturrilha no Smith', 'Pernas', 'Máquina', C.panturrilha, 17, 'Panturrilha Smith|Gêmeos Smith'),
  e('panturrilha-h', 'Panturrilha unilateral com halter', 'Pernas', 'Halteres', C.panturrilha, 16, 'Panturrilha Unilateral|Panturrilha Halter'),
  e('panturrilha-burrinho', 'Panturrilha burrinho', 'Pernas', 'Máquina', C.panturrilha, 4, 'Burrinho|Donkey Calf'),
  e('panturrilha-hack', 'Panturrilha no hack', 'Pernas', 'Máquina', C.panturrilha, 18, 'Panturrilha Hack'),
  e('panturrilha-step', 'Panturrilha no degrau', 'Pernas', 'Peso corporal', C.panturrilha, 18, 'Panturrilha Livre|Panturrilha Step'),

  // ---------------- Glúteos ----------------
  e('elevacao-pelvica', 'Elevação pélvica', 'Glúteos', 'Barra', C.pelvica, 1, 'Elev. Pélvica|Hip Thrust|Elevação Pélvica Barra|Elev. Pélvica Barra'),
  e('abdutora', 'Cadeira abdutora', 'Glúteos', 'Máquina', C.quadril, undefined, 'Abdutora|Abdução Máquina|Cad. Abdutora'),
  e('adutora', 'Cadeira adutora', 'Glúteos', 'Máquina', C.quadril, undefined, 'Adutora|Adução Máquina|Cad. Adutora'),
  e('gluteo-polia', 'Glúteo na polia (coice)', 'Glúteos', 'Polia', C.quadril, 30, 'Coice Polia|Glúteo Polia|Kickback Polia|Extensão de Quadril Polia'),
  e('elevacao-pelvica-maquina', 'Elevação pélvica máquina', 'Glúteos', 'Máquina', C.pelvica, 1, 'Hip Thrust Máquina|Elev. Pélvica Máquina'),
  e('elevacao-pelvica-smith', 'Elevação pélvica no Smith', 'Glúteos', 'Máquina', C.pelvica, 1, 'Hip Thrust Smith|Elev. Pélvica Smith'),
  e('elevacao-pelvica-unilateral', 'Elevação pélvica unilateral', 'Glúteos', 'Peso corporal', C.pelvica, 30, 'Elev. Pélvica Unilateral|Hip Thrust Unilateral'),
  e('elevacao-pelvica-h', 'Elevação pélvica com halter', 'Glúteos', 'Halteres', C.pelvica, 11, 'Elev. Pélvica Halter'),
  e('ponte-gluteo', 'Ponte de glúteo', 'Glúteos', 'Peso corporal', C.pelvica, 11, 'Glute Bridge|Ponte|Elevação de Quadril'),
  e('ponte-gluteo-barra', 'Ponte de glúteo com barra', 'Glúteos', 'Barra', C.pelvica, 0, 'Glute Bridge Barra|Ponte Barra'),
  e('gluteo-maquina', 'Glúteo máquina (4 apoios)', 'Glúteos', 'Máquina', C.quadril, 17, 'Glúteo Máquina|Glúteo 4 Apoios Máquina|Coice Máquina'),
  e('gluteo-4-apoios', 'Glúteo 4 apoios (caneleira)', 'Glúteos', 'Peso corporal', C.quadril, 17, 'Glúteo 4 Apoios|Coice Caneleira|Glúteo Caneleira|Quatro Apoios'),
  e('gluteo-smith', 'Coice no Smith', 'Glúteos', 'Máquina', C.quadril, 17, 'Glúteo Smith|Kickback Smith'),
  e('abducao-polia', 'Abdução na polia', 'Glúteos', 'Polia', C.quadril, 27, 'Abdução Polia|Abdução em Pé Polia'),
  e('abducao-em-pe', 'Abdução em pé (máquina)', 'Glúteos', 'Máquina', C.quadril, 28, 'Abdução em Pé|Glúteo Médio em Pé'),
  e('abducao-deitado', 'Abdução deitado (caneleira)', 'Glúteos', 'Peso corporal', C.quadril, 21, 'Abdução Deitada|Abdução Caneleira|Elevação Lateral de Perna'),
  e('aducao-polia', 'Adução na polia', 'Glúteos', 'Polia', C.quadril, 25, 'Adução Polia'),
  e('abdutora-inclinada', 'Cadeira abdutora inclinada', 'Glúteos', 'Máquina', C.quadril, undefined, 'Abdutora Inclinada|Abdutora Tronco à Frente'),
  e('passada-cruzada', 'Afundo cruzado (reverência)', 'Glúteos', 'Halteres', C.afundo, 86, 'Passada Cruzada|Curtsy Lunge|Reverência'),
  e('hiperextensao-reversa', 'Hiperextensão reversa', 'Glúteos', 'Máquina', C.hiper, 4, 'Hiper Reversa|Extensão de Quadril no Banco'),
  e('kickback-cabo-unilateral', 'Extensão de quadril em pé (máquina)', 'Glúteos', 'Máquina', C.quadril, 30, 'Glúteo em Pé Máquina|Glúteo Graviton'),

  // ---------------- Ombros ----------------
  e('desenvolvimento', 'Desenvolvimento militar', 'Ombros', 'Barra', C.desenv, 14, 'Desenvolvimento Barra|Desenv. Barra|Militar|Desenvolvimento em Pé'),
  e('desenvolvimento-h', 'Desenvolvimento com halteres', 'Ombros', 'Halteres', C.desenv, 17, 'Desenvolvimento Halt.|Desenv. Halt.|Desenvolvimento Sentado Halteres'),
  e('desenvolvimento-maquina', 'Desenvolvimento máquina', 'Ombros', 'Máquina', C.desenv, undefined, 'Desenvolvimento Máq.|Shoulder Press|Desenv. Máquina'),
  e('arnold', 'Desenvolvimento Arnold', 'Ombros', 'Halteres', C.desenv, 1, 'Arnold|Arnold Press'),
  e('elevacao-lateral', 'Elevação lateral', 'Ombros', 'Halteres', C.lateral, 34, 'Elev. Lateral|Elevação Lateral Halteres|Elev. Lat.'),
  e('elevacao-lateral-polia', 'Elevação lateral na polia', 'Ombros', 'Polia', C.lateral, 14, 'Elev. Lateral Polia|Elevação Lateral Unilateral Polia|Elev. Lat. Polia'),
  e('elevacao-frontal', 'Elevação frontal', 'Ombros', 'Halteres', C.desenv, 28, 'Elev. Frontal|Elevação Frontal Halteres|Elev. Front.'),
  e('crucifixo-inverso', 'Crucifixo inverso', 'Ombros', 'Halteres', C.lateral, 3, 'Crucifixo Inverso Halteres|Crucifixo Invertido|Deltoide Posterior Halteres'),
  e('face-pull', 'Face pull', 'Ombros', 'Polia', C.remada, 5, 'Face Pull Corda|Puxada Face'),
  e('desenvolvimento-smith', 'Desenvolvimento no Smith', 'Ombros', 'Máquina', C.desenv, 20, 'Desenvolvimento Smith|Desenv. Smith'),
  e('desenvolvimento-sentado-barra', 'Desenvolvimento sentado com barra', 'Ombros', 'Barra', C.desenv, 16, 'Desenvolvimento Sentado Barra'),
  e('desenvolvimento-nuca', 'Desenvolvimento por trás da nuca', 'Ombros', 'Barra', C.desenv, 16, 'Desenvolvimento Nuca|Desenv. Nuca'),
  e('desenvolvimento-unilateral-h', 'Desenvolvimento unilateral com halter', 'Ombros', 'Halteres', C.desenv, 18, 'Desenvolvimento Unilateral'),
  e('desenvolvimento-articulado', 'Desenvolvimento articulado', 'Ombros', 'Máquina', C.desenv, undefined, 'Desenvolvimento Articulado|Desenv. Articulado'),
  e('push-press', 'Push press', 'Ombros', 'Barra', C.desenv, 3, 'Desenvolvimento com Impulso'),
  e('elevacao-lateral-maquina', 'Elevação lateral máquina', 'Ombros', 'Máquina', C.lateral, undefined, 'Elev. Lateral Máquina|Elevação Lateral Máq.'),
  e('elevacao-lateral-sentado', 'Elevação lateral sentado', 'Ombros', 'Halteres', C.lateral, 24, 'Elev. Lateral Sentado'),
  e('elevacao-lateral-inclinado', 'Elevação lateral inclinada (apoiado)', 'Ombros', 'Halteres', C.lateral, 11, 'Elevação Lateral Inclinada|Elev. Lateral Unilateral'),
  e('elevacao-lateral-deitado', 'Elevação lateral deitado', 'Ombros', 'Halteres', C.lateral, 26, 'Elevação Lateral Deitado de Lado'),
  e('elevacao-frontal-barra', 'Elevação frontal com barra', 'Ombros', 'Barra', C.lateral, 10, 'Elev. Frontal Barra'),
  e('elevacao-frontal-polia', 'Elevação frontal na polia', 'Ombros', 'Polia', C.lateral, 5, 'Elev. Frontal Polia|Elevação Frontal Corda'),
  e('elevacao-frontal-anilha', 'Elevação frontal com anilha', 'Ombros', 'Barra', C.desenv, 23, 'Elev. Frontal Anilha|Elevação Anilha'),
  e('elevacao-frontal-alternada', 'Elevação frontal alternada', 'Ombros', 'Halteres', C.lateral, 10, 'Elev. Frontal Alternada'),
  e('elevacao-y', 'Elevação em Y', 'Ombros', 'Halteres', C.lateral, 9, 'Elevação Y|Y Raise'),
  e('crucifixo-inverso-maquina', 'Crucifixo inverso máquina (voador inverso)', 'Ombros', 'Máquina', C.crucifixo, undefined, 'Voador Inverso|Peck Deck Inverso|Crucifixo Inverso Máquina|Deltoide Posterior Máquina'),
  e('crucifixo-inverso-polia', 'Crucifixo inverso na polia', 'Ombros', 'Polia', C.crucifixo, 6, 'Crucifixo Inverso Polia|Cross Inverso'),
  e('crucifixo-inverso-inclinado', 'Crucifixo inverso no banco inclinado', 'Ombros', 'Halteres', C.crucifixo, 10, 'Crucifixo Inverso Banco'),
  e('remada-alta', 'Remada alta com barra', 'Ombros', 'Barra', C.encolhe, 2, 'Remada Alta|Remada Alta Barra|Upright Row'),
  e('remada-alta-h', 'Remada alta com halteres', 'Ombros', 'Halteres', C.encolhe, 6, 'Remada Alta Halteres|Remada Alta Halt.'),
  e('remada-alta-polia', 'Remada alta na polia', 'Ombros', 'Polia', C.encolhe, 24, 'Remada Alta Polia|Remada Alta Corda'),
  e('remada-alta-smith', 'Remada alta no Smith', 'Ombros', 'Máquina', C.encolhe, 2, 'Remada Alta Smith'),
  e('rotacao-externa', 'Rotação externa na polia', 'Ombros', 'Polia', C.lateral, 0, 'Rotação Externa|Manguito Rotador'),

  // ---------------- Bíceps ----------------
  e('rosca-direta', 'Rosca direta', 'Bíceps', 'Barra', C.rosca, 3, 'Rosca Direta Barra|Rosca Dir.|Rosca Barra Reta'),
  e('rosca-w', 'Rosca com barra W', 'Bíceps', 'Barra', C.rosca, 38, 'Rosca W|Rosca Direta W|Rosca Barra W'),
  e('rosca-alternada', 'Rosca alternada', 'Bíceps', 'Halteres', C.rosca, 0, 'Rosca Alternada Halteres|Rosca Alt.|Rosca Alternada em Pé'),
  e('rosca-martelo', 'Rosca martelo', 'Bíceps', 'Halteres', C.rosca, 16, 'Martelo|Rosca Martelo Halteres|Hammer Curl'),
  e('rosca-scott', 'Rosca Scott', 'Bíceps', 'Barra', C.rosca, 19, 'Scott|Rosca Scott Barra|Rosca Banco Scott'),
  e('rosca-polia', 'Rosca na polia', 'Bíceps', 'Polia', C.rosca, 8, 'Rosca Polia|Rosca Direta Polia|Rosca Cabo'),
  e('rosca-inclinada', 'Rosca inclinada', 'Bíceps', 'Halteres', C.rosca, 2, 'Rosca Inclinada Halteres|Rosca Banco Inclinado'),
  e('rosca-concentrada', 'Rosca concentrada', 'Bíceps', 'Halteres', C.rosca, 44, 'Concentrada|Rosca Concentrada Halter'),
  e('rosca-scott-h', 'Rosca Scott unilateral com halter', 'Bíceps', 'Halteres', C.rosca, 26, 'Scott Halter|Scott Unilateral'),
  e('rosca-scott-maquina', 'Rosca Scott máquina', 'Bíceps', 'Máquina', C.rosca, undefined, 'Scott Máquina|Rosca Máquina|Bíceps Máquina'),
  e('rosca-scott-polia', 'Rosca Scott na polia', 'Bíceps', 'Polia', C.rosca, 28, 'Scott Polia'),
  e('rosca-martelo-corda', 'Rosca martelo na corda', 'Bíceps', 'Polia', C.rosca, 9, 'Martelo Corda|Rosca Corda|Rosca Martelo Polia'),
  e('rosca-martelo-cruzada', 'Rosca martelo cruzada', 'Bíceps', 'Halteres', C.rosca, 12, 'Martelo Cruzado|Rosca Cross Body'),
  e('rosca-martelo-alternada', 'Rosca martelo alternada', 'Bíceps', 'Halteres', C.rosca, 16, 'Martelo Alternado'),
  e('rosca-simultanea', 'Rosca simultânea com halteres', 'Bíceps', 'Halteres', C.rosca, 37, 'Rosca Simultânea|Rosca Direta Halteres'),
  e('rosca-alternada-sentado', 'Rosca alternada sentado', 'Bíceps', 'Halteres', C.rosca, 32, 'Rosca Alternada Sentada'),
  e('rosca-inclinada-alternada', 'Rosca inclinada alternada', 'Bíceps', 'Halteres', C.rosca, 2, 'Rosca Inclinada Alt.'),
  e('rosca-21', 'Rosca 21', 'Bíceps', 'Barra', C.rosca, 3, 'Rosca 21|21'),
  e('rosca-spider', 'Rosca spider', 'Bíceps', 'Barra', C.rosca, undefined, 'Spider Curl|Rosca Aranha'),
  e('rosca-bayesian', 'Rosca na polia por trás (bayesian)', 'Bíceps', 'Polia', C.rosca, 7, 'Bayesian|Rosca Bayesian|Rosca Polia Unilateral'),
  e('rosca-polia-unilateral', 'Rosca unilateral na polia', 'Bíceps', 'Polia', C.rosca, 8, 'Rosca Unilateral Polia'),
  e('rosca-concentrada-polia', 'Rosca concentrada na polia', 'Bíceps', 'Polia', C.rosca, 25, 'Concentrada Polia'),
  e('rosca-w-fechada', 'Rosca W pegada fechada', 'Bíceps', 'Barra', C.rosca, 11, 'Rosca W Fechada'),
  e('rosca-w-aberta', 'Rosca W pegada aberta', 'Bíceps', 'Barra', C.rosca, 43, 'Rosca W Aberta'),
  e('rosca-zottman', 'Rosca Zottman', 'Bíceps', 'Halteres', C.rosca, 45, 'Zottman'),
  e('rosca-arrastada', 'Rosca arrastada (drag curl)', 'Bíceps', 'Barra', C.rosca, 3, 'Drag Curl|Rosca Arrastada'),

  // ---------------- Tríceps ----------------
  e('triceps-corda', 'Tríceps corda', 'Tríceps', 'Polia', C.triceps, 19, 'Tríceps Polia Corda|Tríc. Corda|Tríceps na Corda|Pushdown Corda'),
  e('triceps-pulley', 'Tríceps pulley (barra)', 'Tríceps', 'Polia', C.triceps, 17, 'Tríceps Pulley|Tríceps Polia|Tríceps Barra Reta|Tríc. Pulley|Pushdown'),
  e('triceps-testa', 'Tríceps testa', 'Tríceps', 'Barra', C.triceps, 13, 'Testa|Tríceps Testa Barra W|Tríc. Testa|Skull Crusher'),
  e('triceps-frances', 'Tríceps francês', 'Tríceps', 'Halteres', C.triceps, 25, 'Francês|Tríceps Francês Halter|Tríc. Francês|Tríceps Nuca'),
  e('triceps-coice', 'Tríceps coice na polia', 'Tríceps', 'Polia', C.triceps, 3, 'Coice Polia|Tríceps Coice Polia|Kickback Polia Tríceps'),
  e('mergulho-banco', 'Mergulho no banco', 'Tríceps', 'Peso corporal', C.triceps, 0, 'Tríceps Banco|Mergulho Banco|Bench Dip'),
  e('triceps-pulley-inverso', 'Tríceps pulley pegada inversa', 'Tríceps', 'Polia', C.triceps, 18, 'Tríceps Inverso|Tríceps Supinado|Pulley Inverso'),
  e('triceps-pulley-v', 'Tríceps pulley barra V', 'Tríceps', 'Polia', C.triceps, 39, 'Tríceps V|Tríceps Barra V'),
  e('triceps-unilateral-polia', 'Tríceps unilateral na polia', 'Tríceps', 'Polia', C.triceps, 39, 'Tríceps Unilateral|Tríceps Pegada Inversa Unilateral'),
  e('triceps-frances-polia', 'Tríceps francês na polia', 'Tríceps', 'Polia', C.triceps, 5, 'Tríceps Francês Polia|Tríceps Francês Corda|Tríceps Overhead Polia|Tríceps Testa Polia em Pé'),
  e('triceps-frances-unilateral', 'Tríceps francês unilateral', 'Tríceps', 'Halteres', C.triceps, 24, 'Francês Unilateral|Tríceps Nuca Unilateral'),
  e('triceps-frances-w', 'Tríceps francês com barra W', 'Tríceps', 'Barra', C.triceps, 22, 'Francês Barra W|Tríceps Francês Barra'),
  e('triceps-testa-h', 'Tríceps testa com halteres', 'Tríceps', 'Halteres', C.triceps, 7, 'Testa Halteres|Tríceps Testa Halt.'),
  e('triceps-testa-polia', 'Tríceps testa na polia', 'Tríceps', 'Polia', C.triceps, 4, 'Testa Polia'),
  e('triceps-testa-inclinado', 'Tríceps testa no banco inclinado', 'Tríceps', 'Barra', C.triceps, 11, 'Testa Inclinado'),
  e('triceps-coice-h', 'Tríceps coice com halter', 'Tríceps', 'Halteres', C.triceps, 6, 'Coice Halter|Tríceps Coice|Kickback'),
  e('triceps-maquina', 'Tríceps máquina', 'Tríceps', 'Máquina', C.triceps, undefined, 'Tríceps Máq.|Tríceps Articulado'),
  e('mergulho-maquina', 'Mergulho máquina (paralela)', 'Tríceps', 'Máquina', C.triceps, 2, 'Paralela Máquina|Dips Máquina|Mergulho Assistido'),
  e('supino-fechado', 'Supino pegada fechada', 'Tríceps', 'Barra', C.supino, 4, 'Supino Fechado|Supino Pegada Fechada|Close Grip'),
  e('flexao-diamante', 'Flexão diamante', 'Tríceps', 'Peso corporal', C.flexao, 15, 'Flexão Fechada|Flexão Diamante'),

  // ---------------- Abdômen ----------------
  e('abdominal', 'Abdominal', 'Abdômen', 'Peso corporal', C.abd, 83, 'Abdominal Supra|Abd. Supra|Abdominal Reto|Crunch|Abd.'),
  e('abdominal-polia', 'Abdominal na polia', 'Abdômen', 'Polia', C.abd, 1, 'Abd. Polia|Abdominal Polia Ajoelhado|Abdominal Corda'),
  e('elevacao-pernas', 'Elevação de pernas na barra', 'Abdômen', 'Peso corporal', C.pernas, 1, 'Elevação de Pernas|Elev. Pernas Barra|Abdominal na Barra'),
  e('prancha', 'Prancha (reps = segundos)', 'Abdômen', 'Peso corporal', C.prancha, 43, 'Prancha|Prancha Isométrica|Plank'),
  e('russian-twist', 'Russian twist', 'Abdômen', 'Peso corporal', C.core, 46, 'Giro Russo|Rotação Russa'),
  e('abdominal-infra', 'Abdominal infra', 'Abdômen', 'Peso corporal', C.abd, 46, 'Infra|Abd. Infra|Abdominal Reverso'),
  e('abdominal-maquina', 'Abdominal máquina', 'Abdômen', 'Máquina', C.abd, undefined, 'Abd. Máquina|Abdominal Máq.'),
  e('abdominal-bicicleta', 'Abdominal bicicleta', 'Abdômen', 'Peso corporal', C.abd, 0, 'Bicicleta|Abd. Bicicleta'),
  e('abdominal-obliquo', 'Abdominal oblíquo', 'Abdômen', 'Peso corporal', C.abd, 11, 'Oblíquo|Abd. Oblíquo|Abdominal Cruzado'),
  e('abdominal-obliquo-polia', 'Abdominal oblíquo na polia', 'Abdômen', 'Polia', C.abd, 31, 'Oblíquo Polia'),
  e('abdominal-polia-em-pe', 'Abdominal na polia em pé', 'Abdômen', 'Polia', C.abd, 64, 'Abdominal Polia em Pé'),
  e('abdominal-remador', 'Abdominal remador', 'Abdômen', 'Peso corporal', C.situp, 2, 'Remador|Abd. Remador'),
  e('abdominal-canivete', 'Abdominal canivete (V-up)', 'Abdômen', 'Peso corporal', C.situp, 31, 'Canivete|V-Up|Abd. Canivete'),
  e('abdominal-declinado', 'Abdominal declinado', 'Abdômen', 'Peso corporal', C.situp, 37, 'Abd. Declinado|Abdominal Banco Declinado'),
  e('abdominal-tesoura', 'Abdominal tesoura', 'Abdômen', 'Peso corporal', C.abd, 13, 'Tesoura|Flutter Kick|Tesourinha'),
  e('roda-abdominal', 'Roda abdominal', 'Abdômen', 'Peso corporal', C.core, 18, 'Rodinha|Ab Wheel|Roda'),
  e('prancha-lateral', 'Prancha lateral (reps = segundos)', 'Abdômen', 'Peso corporal', C.prancha, 66, 'Prancha Lateral|Side Plank'),
  e('prancha-alta', 'Prancha alta (reps = segundos)', 'Abdômen', 'Peso corporal', C.prancha, 92, 'Prancha Braços Estendidos'),
  e('elevacao-joelhos', 'Elevação de joelhos na barra', 'Abdômen', 'Peso corporal', C.pernas, 0, 'Elevação de Joelhos|Elev. Joelhos'),
  e('elevacao-pernas-paralela', 'Elevação de pernas no apoio (capitão)', 'Abdômen', 'Peso corporal', C.pernas, 0, 'Capitão|Elevação de Pernas no Apoio|Elevação de Pernas na Paralela'),
  e('elevacao-pernas-deitado', 'Elevação de pernas deitado', 'Abdômen', 'Peso corporal', C.pernas, 8, 'Elevação de Pernas no Solo|Abdominal Infra Solo'),
  e('toes-to-bar', 'Pés na barra (toes to bar)', 'Abdômen', 'Peso corporal', C.abd, 81, 'Toes to Bar|T2B'),
  e('escalador', 'Escalador (mountain climber)', 'Abdômen', 'Peso corporal', C.prancha, 34, 'Mountain Climber|Escalador|Alpinista'),
  e('dead-bug', 'Dead bug', 'Abdômen', 'Peso corporal', C.quadril, 1, 'Inseto Morto|Dead Bug'),
  e('flexao-lateral-tronco', 'Flexão lateral de tronco', 'Abdômen', 'Halteres', C.core, 8, 'Flexão Lateral|Oblíquo com Halter|Side Bend'),
  e('lenhador', 'Lenhador na polia', 'Abdômen', 'Polia', C.chop, 2, 'Lenhador|Woodchopper|Wood Chop'),
  e('pallof', 'Pallof press', 'Abdômen', 'Polia', C.core, 6, 'Pallof|Anti-rotação'),
  e('abdominal-infra-banco', 'Abdominal infra no banco', 'Abdômen', 'Peso corporal', C.abd, 48, 'Infra Banco|Abdominal Infra Banco'),

  // ---------------- Antebraço ----------------
  e('rosca-punho', 'Rosca punho com barra', 'Antebraço', 'Barra', C.rosca, 5, 'Rosca Punho|Flexão de Punho|Rosca de Punho'),
  e('rosca-punho-h', 'Rosca punho com halteres', 'Antebraço', 'Halteres', C.rosca, 18, 'Rosca Punho Halter'),
  e('rosca-punho-inversa', 'Rosca punho inversa', 'Antebraço', 'Barra', C.rosca, 4, 'Extensão de Punho|Rosca Punho Invertida'),
  e('rosca-punho-inversa-h', 'Rosca punho inversa com halteres', 'Antebraço', 'Halteres', C.rosca, 17, 'Extensão de Punho Halter'),
  e('rosca-inversa', 'Rosca inversa', 'Antebraço', 'Barra', C.rosca, 31, 'Rosca Inversa Barra|Rosca Pronada|Rosca Invertida'),
  e('rosca-inversa-w', 'Rosca inversa com barra W', 'Antebraço', 'Barra', C.rosca, 29, 'Rosca Inversa W'),
  e('rosca-inversa-polia', 'Rosca inversa na polia', 'Antebraço', 'Polia', C.rosca, 8, 'Rosca Inversa Polia|Rosca Pronada Polia'),
  e('farmer-walk', 'Caminhada do fazendeiro', 'Antebraço', 'Halteres', C.carry, 1, 'Farmer Walk|Farmer|Caminhada com Halteres'),
  e('pegada-estatica', 'Pegada estática na barra (reps = segundos)', 'Antebraço', 'Barra', C.carry, 0, 'Isometria de Pegada|Bar Hold|Suspensão na Barra'),
  e('rolo-punho', 'Rolo de punho', 'Antebraço', 'Peso corporal', C.nenhum, undefined, 'Wrist Roller|Rolinho'),
]

export const novoExercicio = (nome: string, grupo: Grupo, equip: Equip): Exercicio =>
  ({ id: 'meu-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), nome, grupo, equip, passo: PASSO[equip], cat: C.nenhum })

// ---------- busca por nome (ficha da academia, print, digitação) ----------

const ABREV: Record<string, string> = {
  sup: 'supino', inc: 'inclinado', incl: 'inclinado', dec: 'declinado', decl: 'declinado', halt: 'halteres', halter: 'halteres', hal: 'halteres',
  elev: 'elevacao', lat: 'lateral', front: 'frontal', tric: 'triceps', bic: 'biceps', desenv: 'desenvolvimento', desenvol: 'desenvolvimento',
  agach: 'agachamento', agac: 'agachamento', cad: 'cadeira', abd: 'abdominal', unil: 'unilateral', uni: 'unilateral', flex: 'flexora',
  ext: 'extensora', maq: 'maquina', pel: 'pelvica', pelv: 'pelvica', rem: 'remada', pux: 'puxada', curv: 'curvada', alt: 'alternada',
  barr: 'barra', pol: 'polia', pegada: '', pgd: '', c: '', '45o': '45',
}
const VAZIAS = new Set(['com', 'de', 'do', 'da', 'no', 'na', 'em', 'e', 'a', 'o', 'para', 'por', 'pegada', 'c', 'x', 'exercicio'])
// "Puxada alta" e "Pulley frente" e afins: sinônimos de palavra inteira
const SINONIMOS: Record<string, string> = { avanco: 'afundo', passada: 'afundo', pulley: 'puxada', gemeos: 'panturrilha', voador: 'peck', biceps: 'rosca' }

const EQUIP_PALAVRA: Record<string, Equip> = {
  maquina: 'Máquina', articulado: 'Máquina', articulada: 'Máquina', hammer: 'Máquina', smith: 'Máquina',
  polia: 'Polia', cabo: 'Polia', corda: 'Polia', crossover: 'Polia', cross: 'Polia', halteres: 'Halteres', barra: 'Barra',
}

/** minúsculas, sem acento nem pontuação */
export const normalizar = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[°º]/g, 'o').replace(/[^a-z0-9]+/g, ' ').trim()

function tokens(s: string): string[] {
  return normalizar(s).split(' ').map((t) => ABREV[t] ?? t).map((t) => SINONIMOS[t] ?? t).filter((t) => t && !VAZIAS.has(t))
}

/** Parecido entre dois conjuntos de palavras (0..1); prefixo de 3+ letras conta meio ponto. */
function parecido(a: string[], b: string[]): number {
  if (!a.length || !b.length) return 0
  let comum = 0
  const usados = new Set<number>()
  for (const x of a) {
    let melhor = 0, qual = -1
    b.forEach((y, i) => {
      if (usados.has(i)) return
      const v = x === y ? 1 : (x.length >= 3 && y.length >= 3 && (x.startsWith(y) || y.startsWith(x))) ? 0.8 : 0
      if (v > melhor) { melhor = v; qual = i }
    })
    if (qual >= 0) { usados.add(qual); comum += melhor }
  }
  return (2 * comum) / (a.length + b.length)
}

/**
 * Acha o exercício pelo nome como aparece em fichas ("Supino Inc. Halt.", "Leg 45", "Puxada Alta"):
 * nome ou apelido igual (sem acento/caixa/pontuação), depois mesmas palavras, depois parecido.
 */
export function buscarExercicioPorNome(lista: Exercicio[], termo: string): Exercicio | null {
  const n = normalizar(termo)
  if (!n) return null
  const nomes = (x: Exercicio) => [x.nome, ...(x.apelidos ?? [])]
  for (const x of lista) if (nomes(x).some((y) => normalizar(y) === n)) return x
  const t = tokens(termo)
  const chave = (ts: string[]) => [...ts].sort().join(' ')
  const k = chave(t)
  for (const x of lista) if (nomes(x).some((y) => chave(tokens(y)) === k)) return x
  // equipamento citado no texto ("máquina", "polia", "halter"…) desempata e pesa contra o resto
  const dica = t.map((w) => EQUIP_PALAVRA[w]).find(Boolean)
  let melhor: Exercicio | null = null, nota = 0
  for (const x of lista) {
    for (const y of nomes(x)) {
      const v = parecido(t, tokens(y)) * (dica && x.equip !== dica ? 0.85 : 1)
      if (v > nota) { nota = v; melhor = x }
    }
  }
  return nota >= 0.66 ? melhor : null
}
