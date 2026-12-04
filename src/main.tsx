import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import App from './App.tsx'
import { confirmar } from './lib/janela.ts'
import './index.css'

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)

// versão nova publicada: pergunta com a janela do app; e confere de novo sempre que o app volta para a tela
const atualizar = registerSW({
  onNeedRefresh: async () => {
    if (await confirmar('Tem uma versão nova do Carga. Atualizar agora? O treino em andamento não se perde.', { titulo: 'Versão nova', ok: 'Atualizar', cancelar: 'Depois', tom: 'info' })) atualizar(true)
  },
  onRegisteredSW: (_url, reg) => {
    if (reg) document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}) })
  },
})
