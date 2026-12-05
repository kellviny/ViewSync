import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'ViewSync — Sala de Aula Digital',
  description: 'Sistema de transmissão de tela para educação em rede local',
  icons: { icon: '/logo.ico' },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className="h-full">
      <body className="min-h-full bg-vs-surface-dim text-vs-text-primary antialiased overflow-x-hidden">
        {children}
      </body>
    </html>
  )
}
