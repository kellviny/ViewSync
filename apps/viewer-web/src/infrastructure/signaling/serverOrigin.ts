export const getServerOrigin = (): string => {
  if (typeof window === 'undefined') return 'http://localhost:3000'
  const { protocol, hostname, port, origin } = window.location
  // Em produção (servido pelo Electron na porta 3000 ou fallback 8080), usa a mesma origem.
  // Em dev isolado (Next.js na porta 80/3001), aponta para o signaling na porta 3000.
  return port === '3001' || port === '80' || !port
    ? `${protocol}//${hostname}:3000`
    : origin
}
