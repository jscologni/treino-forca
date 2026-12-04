import { useRef } from 'react'
import { Download, Upload } from 'lucide-react'
import { metaDoAno } from '../lib/calc.ts'
import { avisar, confirmar } from '../lib/janela.ts'
import { exportar, importar, mudar, useEstado } from '../lib/store.ts'
import { Num } from '../ui.tsx'

export function Ajustes() {
  const e = useEstado()
  const p = e.perfil
  const arq = useRef<HTMLInputElement>(null)
  const perfil = (x: Partial<typeof p>) => mudar((s) => ({ ...s, perfil: { ...s.perfil, ...x } }))
  const m = metaDoAno(e.sessoes, p.metaAno)
  return (
    <main className="ajustes">
      <h1 className="titulo">Ajustes</h1>

      <h2 className="secao">Você</h2>
      <div className="caixa pilha">
        <div className="linha-num"><span>Peso (kg)</span><Num rotulo="peso" valor={p.peso} passo={0.5} min={30} mudar={(n) => perfil({ peso: n })} /></div>
        <div className="linha-num"><span>Altura (cm)</span><Num rotulo="altura" valor={p.altura} passo={1} min={100} mudar={(n) => perfil({ altura: n })} /></div>
      </div>

      <h2 className="secao">Metas</h2>
      <div className="caixa pilha">
        <div className="linha-num"><span>Treinos no ano</span><Num rotulo="meta de treinos no ano" valor={p.metaAno} passo={5} min={0} mudar={(n) => perfil({ metaAno: n })} /></div>
        <p className="nota">Conta de 1º de janeiro a 31 de dezembro e recomeça todo ano. Em {m.ano}: {m.feitos} {m.feitos === 1 ? 'treino feito' : 'treinos feitos'}.{p.metaAno === 0 ? ' Com 0, a meta não aparece.' : ''}</p>
      </div>

      <h2 className="secao">Backup</h2>
      <p className="nota">Os dados ficam só neste celular. Exporte de vez em quando.</p>
      <div className="dupla">
        <button className="btn fantasma" onClick={exportar}><Download size={18} /> Exportar</button>
        <button className="btn fantasma" onClick={() => arq.current?.click()}><Upload size={18} /> Importar</button>
      </div>
      <input ref={arq} type="file" accept="application/json,.json" hidden onChange={async (x) => {
        const f = x.target.files?.[0]
        x.target.value = ''
        if (!f || !(await confirmar('Tudo o que está no app agora será trocado pelo conteúdo do backup.', { titulo: 'Importar backup?', ok: 'Importar' }))) return
        try { importar(await f.text()); avisar('Treinos, rotinas e ajustes do arquivo já estão no app.', { titulo: 'Backup importado', tom: 'ok' }) } catch (err) { avisar((err as Error).message, { titulo: 'Não deu para importar', tom: 'erro' }) }
      }} />
      <p className="nota">Versão de {__VERSAO__}</p>
    </main>
  )
}
