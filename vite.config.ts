import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const BASE = '/treino-forca/'

export default defineConfig({
  base: BASE,
  // aparece em Ajustes: dá para saber se o celular já pegou a versão nova
  define: { __VERSAO__: JSON.stringify(new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })) },
  // a pasta tem acento ("Área de Trabalho"); o atalho curto do Windows confunde a checagem de caminho do Vite
  server: { fs: { strict: false } },
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt', // pergunta antes de atualizar (não recarrega no meio do treino)
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Carga · treino de força',
        short_name: 'Carga',
        description: 'Treino de força com séries certas, FC do Garmin e exportação para o Garmin Connect.',
        lang: 'pt-BR',
        start_url: BASE,
        scope: BASE,
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#111214',
        theme_color: '#111214',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        navigateFallback: `${BASE}index.html`,
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // o leitor de prints (~6 MB) não entra no pacote inicial: baixa na 1ª leitura e fica guardado
        globIgnores: ['ocr/**'],
        runtimeCaching: [
          {
            urlPattern: /\/treino-forca\/ocr\//, // literal: a função vai para o service worker, onde BASE não existe
            handler: 'CacheFirst',
            options: { cacheName: 'leitor-prints', expiration: { maxEntries: 10 } },
          },
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/,
            handler: 'CacheFirst',
            options: { cacheName: 'fontes', expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 } },
          },
        ],
      },
    }),
  ],
})
