# ViewSync Viewer Web

O **Viewer Web** é a aplicação cliente do ViewSync desenvolvida em **Next.js** e **React**. Ela é executada diretamente no navegador dos participantes (laptops, celulares, tablets, smart TVs) para receber a transmissão da tela via WebRTC em tempo real com ultrabaixa latência.

---

## 🌟 Funcionalidades

- **⚡ Ultrabaixa Latência**: Conexão WebRTC direta com o SFU (*Mediasoup*) rodando no computador do anfitrião.
- **🎯 Sincronização Inteligente (Zero Latency Catch-up)**: Monitora constantemente o atraso de buffer e ajusta dinamicamente a taxa de reprodução de vídeo para eliminar qualquer *drift* de atraso.
- **🎨 Material 3 Expressive & Temas**: Interface com tipografia offline **Google Sans Flex** + **Fira Code**, suporte aos modos **Auto / Claro / Escuro**, palco sempre escuro (`#0E0E0E`) e layout responsivo com *Navigation Rail* e *bottom sheet* — ver [`docs/DESIGN_SYSTEM.md`](../../docs/DESIGN_SYSTEM.md).
- **🔋 Otimização de Recursos**: Pausa o consumo de mídia automaticamente caso a aba seja minimizada ou perca o foco, economizando bateria e tráfego na rede local.
- **🔒 Autenticação por PIN**: Suporte a sessões protegidas com código de acesso.

---

## 🛠️ Tecnologias

- **Framework:** Next.js (com Static Export / SSG para pasta `out/`)
- **UI:** React 19, Tailwind CSS, Lucide Icons
- **Mídia:** `mediasoup-client`, `socket.io-client`

---

## 🚀 Desenvolvimento e Build

### Modo de Desenvolvimento Isolado (Web)

```bash
# Na raiz do monorepo
npm run dev --workspace=viewer-web

# Ou entrando na pasta
cd apps/viewer-web
npm run dev
```

Acesse em: `http://localhost:3000`

### Build para Produção (Export Estático)

```bash
# Na raiz do monorepo
npm run build --workspace=viewer-web
```

*Os arquivos estáticos (HTML/CSS/JS) são gerados na pasta `apps/viewer-web/out/`. Essa pasta é empacotada junto com o aplicativo desktop do Electron e servida automaticamente na porta **`3000`** da rede local (`http://viewsync.local:3000`, com fallback automático para a porta **`8080`**).*

---

Desenvolvido por **Kellviny** • 2026

