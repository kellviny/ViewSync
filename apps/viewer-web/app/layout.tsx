import type { Metadata, Viewport } from 'next'
import './globals.css'

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F8FAFD' },
    { media: '(prefers-color-scheme: dark)', color: '#1B1B1B' },
  ],
}

export const metadata: Metadata = {
  title: 'ViewSync — Sala de Transmissão',
  description: 'Sistema de transmissão de tela em rede local',
  icons: { icon: '/logo.ico' },
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'ViewSync',
  },
}

const themePrePaintScript = `(() => {
  try {
    var mode = localStorage.getItem('vs_theme_mode');
    if (mode !== 'light' && mode !== 'dark' && mode !== 'auto') mode = 'auto';
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    var resolved = mode === 'auto' ? (prefersDark ? 'dark' : 'light') : mode;
    document.documentElement.dataset.theme = resolved;
  } catch (e) {
    document.documentElement.dataset.theme = 'dark';
  }
})();`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className="h-full" suppressHydrationWarning>
      <head>
        <link
          rel="preload"
          href="/fonts/GoogleSansFlex.ttf"
          as="font"
          type="font/ttf"
          crossOrigin="anonymous"
        />
        <script dangerouslySetInnerHTML={{ __html: themePrePaintScript }} />
      </head>
      <body className="min-h-full bg-m3-bg text-m3-on-surface antialiased overflow-x-hidden">
        {children}
      </body>
    </html>
  )
}
