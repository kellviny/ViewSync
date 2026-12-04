# ViewSync — Transmissor Desktop

Aplicação **Electron** unificada usada pelo apresentador/professor para capturar e transmitir a tela em tempo real via WebRTC/Mediasoup para qualquer navegador na rede local, com alternância integrada entre **Modo Padrão** e **Modo Institucional**, descoberta mDNS (`viewsync.local`) e **Auto-Update**.

---

## Visão Geral

```
┌─────────────────────────────┐       LAN        ┌──────────────────────────────┐
│     ViewSync (Electron)     │ ───────────────► │       Viewer (Browser)       │
│  ┌──────────┐  ┌──────────┐ │                  │ http://viewsync.local:3000   │
│  │ React UI │  │ Mediasoup│ │  Socket.IO +     │ ou http://<IP>:3000          │
│  │(Renderer)│  │  Server  │ │  WebRTC (UDP)    └──────────────────────────────┘
│  └──────────┘  └──────────┘ │
└─────────────────────────────┘
```

O aplicativo inicializa um **servidor HTTP interno** (porta padrão `3000`, com fallback automático para `8080` caso ocupada) que:

- Anuncia o domínio local **`viewsync.local`** via mDNS/Bonjour (`bonjour-service`) simultaneamente aos IPs da LAN
- Expõe sinalização WebRTC via **Socket.IO**
- Publica o vídeo usando **Mediasoup** (SFU — Selective Forwarding Unit)
- Serve o cliente Viewer estático em `/` e o painel remoto em `/admin`
- Aceita múltiplos espectadores simultâneos sem re-encoding

---

## Arquitetura do Projeto

O projeto segue princípios de **Domain-Driven Design (DDD)** separados em camadas:

```
src/
├── domain/             # Modelos e contratos de negócio puros
│   └── models/         # DesktopSource, RoomState, ServerInfo, StreamConfig
│
├── application/        # Casos de uso e portas (interfaces)
│   ├── ports/          # DesktopSourcesPort, ProducerPort, SignalingPort, ...
│   └── usecases/       # refreshSources, startStream, stopStream, switchSource
│
├── infrastructure/     # Implementações concretas (Electron, mediasoup-client)
│   ├── clipboard/      # ClipboardAdapter (navigator.clipboard)
│   ├── desktop/        # ElectronDesktopSourcesAdapter (IPC → desktopCapturer)
│   ├── signaling/      # SocketIOSignalingAdapter (socket.io-client)
│   ├── streaming/      # MediasoupProducerAdapter (mediasoup-client)
│   └── types/          # window.d.ts — declarações globais do preload e Auto-Update
│
├── app/
│   └── compositionRoot.ts  # Monta todas as dependências (DI manual)
│
└── presentation/       # React UI
    ├── components/     # Header, Seletor de Modo, QR Code, Auto-Update, ...
    ├── hooks/          # useTransmissorController (orquestra toda a UI)
    └── pages/          # TransmissorPage

electron/
├── main.ts             # Main process: resolução de porta, Auto-Update, janela e fork
├── main/
│   ├── autoUpdater.ts  # AutoUpdaterService (electron-updater + GitHub Releases)
│   ├── serverProcess.ts# Resolução de porta (3000 -> 8080) e ciclo de vida do fork
│   ├── ipcHandlers.ts  # Handlers IPC principais
│   └── macPermissions.ts
├── preload.ts          # Bridge segura via contextBridge (window.mirrorAPI)
└── server.ts           # Servidor HTTP + mDNS + Socket.IO + Mediasoup (forked process)
```

---

## Fluxo do Electron

```
app.whenReady()
  │
  ├─ registerIpcHandlers()   ← registra canais IPC (fontes de tela, porta ativa, permissões)
  ├─ initializeAutoUpdater() ← configura electron-updater e checagem silenciosa em 5s
  ├─ serverProcess.start()   ← resolve porta livre (3000/8080) e fork(dist-electron/server.js)
  └─ openMainWindow()        ← BrowserWindow com preload.js e SIGNALING_PORT já definida
```

---

## Fluxo de IPC (Main ↔ Renderer)

| Canal IPC | Direção | Descrição |
|---|---|---|
| `get-desktop-sources` | Renderer → Main | Lista janelas/telas via `desktopCapturer` |
| `get-signaling-port` | Renderer → Main | Retorna a porta ativa do servidor (`3000` ou fallback `8080`) |
| `get-update-status` | Renderer → Main | Retorna o estado atual do `AutoUpdaterService` |
| `check-for-updates` | Renderer → Main | Verifica novas versões no GitHub Releases |
| `download-update` | Renderer → Main | Baixa atualização diferencial (NSIS) ou abre página de release |
| `quit-and-install-update` | Renderer → Main | Reinicia instalando a nova versão (NSIS) |
| `open-external-url` | Renderer → Main | Abre links `http://` ou `https://` externos com segurança |
| `updater:status` | Main → Renderer | Evento broadcast de progresso e estado de atualização |

---

## Desenvolvimento

### Iniciando em modo dev (pela raiz do monorepo):

```bash
npm run dev
```

*(Aliases `npm run dev:normal` e `npm run dev:inst` também continuam disponíveis.)*

---

## Build, ASAR Slim e Empacotamento

Para gerar os instaladores unificados de produção:

```bash
# Windows (Gera ViewSync-Setup + .blockmap + latest.yml + ViewSync-Portable)
npm run build:win

# macOS Apple Silicon (M1/M2/M3/M4 - DMG)
npm run build:mac:arm64

# macOS Intel (DMG)
npm run build:mac:x64

# Linux (AppImage e .deb)
npm run build:linux
```

Os artefatos finais são gerados na pasta `apps/desktop-transmissor/release/`.

### Empacotamento ASAR + Mediasoup Slim

O `package.json` utiliza **`"asar": true`** com `"compression": "maximum"` e exclusão automática de fontes C++, cabeçalhos e objetos intermediários do Mediasoup, reduzindo drasticamente o tamanho do instalador e acelerando a instalação no Windows Defender. O binário nativo `mediasoup-worker` é extraído automaticamente via **`"asarUnpack"`** para execução direta pelo processo filho.

---

## Verificação de Tipos

```bash
npm run typecheck
```

Deve retornar **sem erros**.

---

## Módulos Nativos (Mediasoup)

Após instalar dependências ou mudar a versão do Electron:

```bash
# Recompilar o Mediasoup para o ABI do Electron atual
npm run rebuild:native

# Se o worker estiver corrompido, limpa e recompila
npm run clean:native
```

---

## Troubleshooting

### ❌ Mediasoup falha ao iniciar com código de saída não-zero
**Causa:** Worker nativo compilado para ABI incorreto.  
**Solução:** `npm run rebuild:native`

### ❌ Tela preta ao iniciar a transmissão (macOS)
**Causa:** Permissão de captura de tela ainda não concedida.  
**Solução:** Ir em *Ajustes do Sistema → Privacidade e Segurança → Gravação de Tela* e autorizar o ViewSync.

### ❌ Viewer não conecta na rede local
**Causa:** Firewall bloqueando a porta TCP `3000` (ou `8080`), UDP `5353` (mDNS) ou portas UDP `40000–41000` (WebRTC).  
**Solução:** Liberar as portas no firewall do sistema e garantir que ambos os dispositivos estejam na mesma sub-rede LAN (sem Client Isolation no roteador). Caso o mDNS (`viewsync.local:3000`) seja filtrado pela rede corporativa, utilize o endereço `http://<IP>:3000` exibido no aplicativo.

---

## Autor

Desenvolvido por **Kellviny** · © 2026 ViewSync
