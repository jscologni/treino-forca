import { useRef, useState } from 'react'
import { Bluetooth, Download, Heart, KeyRound, Upload } from 'lucide-react'
import { lerChaveGemini, modeloGemini, salvarChaveGemini } from '../lib/importarPrint.ts'
import { conectar, desconectar, temBluetooth, useFC } from '../lib/fc.ts'
import { avisar, confirmar } from '../lib/janela.ts'
import { exportar, importar, mudar, useEstado } from '../lib/store.ts'
import { Num } from '../ui.tsx'

/** Botão/indicador da FC ao vivo. */
export function ChipFC() {
  const fc = useFC()
  if (!temBluetooth()) return null
  if (fc.status === 'ligado') return <button className="chip-fc on" onClick={async () => { if (await confirmar(`A FC deixa de chegar do ${fc.nome}.`, { titulo: 'Desconectar?', ok: 'Desconectar', tom: 'info' })) desconectar() }}><Heart size={16} fill="currentColor" /> {fc.bpm ?? '--'}</button>
  if (fc.status === 'conectando' || fc.status === 'caiu') return <span className="chip-fc espera"><Heart size={16} /> {fc.status === 'caiu' ? 'religando…' : '…'}</span>
  return <button className="chip-fc" onClick={() => conectar().catch((e) => { if (e.name !== 'NotFoundError') avisar(`${e.message}

Confira se o relógio está em Transmitir FC e perto do celular.`, { titulo: 'Não conectou', tom: 'erro' }) })}><Bluetooth size={16} /> FC</button>
}

/** Chave da API do Gemini: fica numa chave própria do localStorage, fora do backup. */
function ChaveGemini() {
  const [salva, setSalva] = useState(lerChaveGemini)
  const [txt, setTxt] = useState('')
  return (
    <>
      <h2 className="secao">Importar ficha por print (IA)</h2>
      <div className="caixa pilha">
        <p className="nota">Lê a ficha do app da academia a partir de prints (Treinar › Importar print da ficha) com o Gemini do Google, no plano gratuito.</p>
        <ol className="passos">
          <li>Abra <b>aistudio.google.com</b> e entre com sua conta Google.</li>
          <li>Toque em <b>Get API key</b> › <b>Create API key</b> (não pede cartão).</li>
          <li>Copie a chave e cole abaixo.</li>
        </ol>
        {salva ? (
          <div className="linha-num"><span><KeyRound size={16} /> Chave salva (…{salva.slice(-4)})</span>
            <button className="btn perigo pequeno" onClick={async () => { if (await confirmar('Para importar prints de novo, vai precisar colar a chave outra vez.', { titulo: 'Apagar a chave?', ok: 'Apagar' })) { salvarChaveGemini(''); setSalva('') } }}>Apagar</button>
          </div>
        ) : (
          <>
            <input className="campo-texto" type="password" autoComplete="off" placeholder="Cole a chave da API do Gemini" value={txt} onChange={(x) => setTxt(x.target.value)} />
            <button className="btn fantasma pequeno" disabled={!txt.trim()} onClick={() => { salvarChaveGemini(txt); setSalva(lerChaveGemini()); setTxt('') }}>Salvar chave</button>
          </>
        )}
        <p className="nota">A chave fica só neste celular e não vai no backup exportado. Os prints são enviados ao Google só para a leitura. Modelo: {modeloGemini()} (troca sozinho quando o Google aposenta um).</p>
      </div>
    </>
  )
}

export function Ajustes() {
  const e = useEstado()
  const p = e.perfil
  const arq = useRef<HTMLInputElement>(null)
  const perfil = (x: Partial<typeof p>) => mudar((s) => ({ ...s, perfil: { ...s.perfil, ...x } }))
  return (
    <main className="ajustes">
      <h1 className="titulo">Ajustes</h1>

      <h2 className="secao">Frequência cardíaca do Garmin</h2>
      <div className="caixa">
        {temBluetooth() ? (
          <>
            <div className="linha-num"><span>Conexão</span><ChipFC /></div>
            <ol className="passos">
              <li>No Forerunner 165: <b>Configurações › Sensores e acessórios › FC do pulso › Transmitir FC</b> (o nome pode variar um pouco com a versão). Se também for gravar uma atividade no relógio, ligue <i>Transmitir durante a atividade</i> no mesmo menu.</li>
              <li>Aqui, toque em <b>FC</b> e escolha o relógio na lista.</li>
              <li>Mantenha o app aberto na tela durante o treino (ele deixa a tela acesa sozinho).</li>
            </ol>
          </>
        ) : <p>Este navegador não tem Bluetooth. Use o <b>Chrome no Android</b> para ler a FC do relógio.</p>}
      </div>

      <h2 className="secao">Você (para calorias)</h2>
      <div className="caixa pilha">
        <div className="linha-num"><span>Peso (kg)</span><Num rotulo="peso" valor={p.peso} passo={0.5} min={30} mudar={(n) => perfil({ peso: n })} /></div>
        <div className="linha-num"><span>Idade</span><Num rotulo="idade" valor={p.idade} passo={1} min={12} mudar={(n) => perfil({ idade: n })} /></div>
        <div className="linha-num"><span>Sexo</span>
          <div className="chips">{(['M', 'F'] as const).map((x) => <button key={x} className={'chip' + (p.sexo === x ? ' on' : '')} onClick={() => perfil({ sexo: x })}>{x === 'M' ? 'Masculino' : 'Feminino'}</button>)}</div>
        </div>
        <div className="linha-num"><span>Descanso padrão (s)</span><Num rotulo="descanso padrão" valor={p.descanso} passo={15} mudar={(n) => perfil({ descanso: n })} /></div>
      </div>

      <h2 className="secao">Levar o treino para o Garmin Connect</h2>
      <div className="caixa">
        <ol className="passos">
          <li>No fim do treino (ou em Histórico), toque em <b>Baixar .FIT</b>.</li>
          <li>No computador, abra <b>connect.garmin.com</b> › ícone de nuvem <b>Importar dados</b> e envie o arquivo.</li>
          <li>Ele entra como <b>Musculação</b> com as séries, reps e cargas certas, a FC e as calorias.</li>
        </ol>
        <p className="nota"><b>Se também gravou no relógio</b> (app Carga ou Musculação do Garmin), escolha uma das duas e apague a outra, senão tempo e calorias contam em dobro. A do <b>relógio</b> entra na carga de treino, no Body Battery e na recuperação — a Garmin não calcula isso para arquivo importado. A do <b>.FIT do celular</b> tem a lista de exercícios, cargas e reps conferidas. Na dúvida, fique com a do relógio e use este app como o registro das cargas.</p>
      </div>

      <ChaveGemini />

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
      <p className="nota">{e.sessoes.length} treinos salvos · {e.rotinas.length} rotinas · {e.meus.length} exercícios criados por você</p>
      <p className="nota">Versão de {__VERSAO__}</p>
    </main>
  )
}
