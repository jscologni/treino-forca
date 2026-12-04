import { useEffect, useState } from 'react'
import { Copy, Download, Share2 } from 'lucide-react'
import { metaDoAno } from '../lib/calc.ts'
import { gerarFigurinha, type EstiloFigurinha } from '../lib/figurinha.ts'
import { avisar } from '../lib/janela.ts'
import { baixar, useEstado } from '../lib/store.ts'
import { Sheet } from '../ui.tsx'

const ESTILOS: Array<[EstiloFigurinha, string]> = [['blocos', 'Sequência'], ['anel', 'Anel'], ['selo', 'Placar']]

/** Figurinha da meta do ano sem fundo, para colar na foto do treino (Stories etc.). */
export function Figurinha({ aberto, fechar }: { aberto: boolean; fechar: () => void }) {
  const e = useEstado()
  const m = metaDoAno(e.sessoes, e.perfil.metaAno)
  const [estilo, setEstilo] = useState<EstiloFigurinha>('blocos')
  const [png, setPng] = useState<{ blob: Blob; url: string } | null>(null)

  useEffect(() => {
    if (!aberto || m.meta <= 0) return
    let vivo = true, url = ''
    gerarFigurinha(estilo, m.feitos, m.meta).then((blob) => {
      url = URL.createObjectURL(blob)
      if (vivo) setPng({ blob, url }); else URL.revokeObjectURL(url)
    })
    return () => { vivo = false; if (url) URL.revokeObjectURL(url) }
  }, [aberto, estilo, m.feitos, m.meta])

  const nome = `figurinha-meta-${m.feitos}-de-${m.meta}.png`
  const arquivo = () => new File([png!.blob], nome, { type: 'image/png' })
  const podeCompartilhar = !!png && !!navigator.canShare?.({ files: [arquivo()] })
  const podeCopiar = typeof ClipboardItem !== 'undefined' && !!navigator.clipboard?.write

  return (
    <Sheet aberto={aberto} fechar={fechar} titulo="Figurinha da meta">
      <div className="pilha">
        {m.meta <= 0 ? <p className="nota">Defina a meta de treinos do ano em Ajustes › Metas.</p> : (
          <>
            <div className="chips" role="tablist">
              {ESTILOS.map(([id, txt]) => <button key={id} role="tab" aria-selected={estilo === id} className={'chip' + (estilo === id ? ' on' : '')} onClick={() => setEstilo(id)}>{txt}</button>)}
            </div>
            <div className="fig-previa">{png && <img src={png.url} alt={`Figurinha: ${m.feitos} de ${m.meta} treinos`} />}</div>
            <p className="nota">Sem fundo: o xadrez é só para mostrar a transparência. No Instagram, copie aqui e, no Story com a sua foto, toque em colar (ou adicione pela galeria a imagem baixada).</p>
            {podeCopiar && <button className="btn" disabled={!png} onClick={async () => {
              try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': png!.blob })]); avisar('Agora é só colar no Story ou na foto.', { titulo: 'Figurinha copiada', tom: 'ok' }) } catch { avisar('Este celular não deixou copiar a imagem. Use Baixar ou Compartilhar.', { titulo: 'Não copiou', tom: 'erro' }) }
            }}><Copy size={18} /> Copiar figurinha</button>}
            <div className="dupla">
              {podeCompartilhar && <button className="btn fantasma" onClick={() => navigator.share({ files: [arquivo()] }).catch(() => {})}><Share2 size={18} /> Compartilhar</button>}
              <button className="btn fantasma" disabled={!png} onClick={() => baixar(png!.blob, nome)}><Download size={18} /> Baixar</button>
            </div>
          </>
        )}
      </div>
    </Sheet>
  )
}
