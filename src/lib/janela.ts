// Janelas do próprio app no lugar de alert/confirm/prompt do navegador.
// Fila simples fora do React: qualquer lugar chama `await confirmar(...)` e o <Janelas/> do App mostra.

export type Tom = 'ok' | 'erro' | 'perigo' | 'info'
type Opcoes = { titulo?: string; ok?: string; cancelar?: string; tom?: Tom }
type OpcoesTexto = Opcoes & { dica?: string; validar?: (v: string) => string | null; tipoCampo?: 'text' | 'url' }

export type Pedido =
  | (Opcoes & { tipo: 'aviso'; msg: string; responder: (r: void) => void })
  | (Opcoes & { tipo: 'confirmar'; msg: string; responder: (r: boolean) => void })
  | (OpcoesTexto & { tipo: 'texto'; msg: string; valor: string; responder: (r: string | null) => void })

let fila: Pedido[] = []
const ouvintes = new Set<() => void>()
const avisa = () => ouvintes.forEach((f) => f())

export const ouvirJanelas = (f: () => void) => { ouvintes.add(f); return () => { ouvintes.delete(f) } }
export const janelaAtual = (): Pedido | null => fila[0] ?? null

function pedir<T>(p: Record<string, unknown>): Promise<T> {
  return new Promise<T>((res) => {
    const pedido = { ...p, responder: (r: T) => { fila = fila.filter((x) => x !== pedido); avisa(); res(r) } } as unknown as Pedido
    fila = [...fila, pedido]
    avisa()
  })
}

/** Aviso com um botão só. */
export const avisar = (msg: string, o: Opcoes = {}) => pedir<void>({ tipo: 'aviso', msg, ...o })
/** Sim/não. Resolve `true` só se tocar no botão principal. */
export const confirmar = (msg: string, o: Opcoes = {}) => pedir<boolean>({ tipo: 'confirmar', msg, ...o })
/** Pede um texto. Resolve `null` se cancelar. */
export const perguntar = (msg: string, valor = '', o: OpcoesTexto = {}) => pedir<string | null>({ tipo: 'texto', msg, valor, ...o })
