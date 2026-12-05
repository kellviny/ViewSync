import type { Metadata, Viewport } from 'next'
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/inter/700.css'
import '@fontsource/fira-code/400.css'
import '@fontsource/fira-code/500.css'
import './globals.css'

export const metadata: Metadata = {
  title: 'ViewSync — Sala de Aula Local',
  description: 'Transmissão de tela em tempo real e baixa latência para salas de aula em rede local',
  icons: { icon: '/logo.ico' },
}

export const viewport: Viewport = {
  themeColor: '#131314',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className="h-full">
      <body className="min-h-full antialiased">
        {children}
      </body>
    </html>
  )
}
