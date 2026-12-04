# ViewSync 🖥️🚀

[![Version](https://img.shields.io/badge/version-1.1.4-blue.svg)](package.json)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-lightgrey.svg)]()

**ViewSync** is a high-performance, ultra-low latency screen sharing system designed for educational institutions, classrooms, and enterprise environments. It uses a **Selective Forwarding Unit (SFU)** architecture powered by **Mediasoup** to broadcast high-framerate screens within a local network (LAN) from a host presenter to multiple concurrent viewers with zero cloud dependencies.

---

## 🌟 Key Features

- **⚡ Ultra-Low Latency Streaming**: WebRTC + Mediasoup SFU with hardware-accelerated screen capture and direct LAN routing.
- **🎯 Zero-Latency Catch-up**: Smart buffer synchronization on the viewer client to eliminate video lag accumulation over time.
- **🌐 Dual LAN Discovery (`viewsync.local` + IP)**: Built-in mDNS/Bonjour responder (`http://viewsync.local:3000`) alongside direct LAN IPs and QR Codes for instant student access.
- **🏛️ Unified App Modes**: Switch seamlessly between **Modo Padrão** (open access / optional PIN) and **Modo Institucional** (student name + enrollment validation) directly inside a single installer.
- **🔄 Differential Auto-Update**: Built-in `electron-updater` integration with differential `.blockmap` updates on Windows Setup and one-click release alerts for Portable/macOS builds.
- **📡 Continuous Network Monitoring & Port Fallback**: Real-time Wi-Fi/Ethernet/IP change detection and automatic port resolution (`3000` with fallback to `8080`).
- **📦 Slim ASAR Packaging**: Optimized `app.asar` bundle with unpacked native Mediasoup worker for fast installation and startup.

---

## 📥 Download dos Instaladores (Releases Oficiais)

Baixe o instalador unificado mais recente pronto para uso (gerado automaticamente pelo GitHub Actions — escolha entre **Modo Padrão** e **Modo Institucional** diretamente dentro do aplicativo):

### 🪟 Windows (x64)

| Tipo | Link de Download | Descrição |
|---|---|---|
| **Instalador (Setup)** | [⬇️ Baixar ViewSync Setup](https://github.com/kellviny/ViewSync/releases/latest/download/ViewSync-Setup-1.1.4-win-x64.exe) | Instalador NSIS com atalhos e **Auto-Update diferencial** automático |
| **Portátil (Portable)** | [⬇️ Baixar ViewSync Portable](https://github.com/kellviny/ViewSync/releases/latest/download/ViewSync-Portable-1.1.4-win-x64.exe) | Executável único que roda sem instalar (avisa sobre novas versões) |

### 🍎 macOS

| Processador | Link de Download | Observação |
|---|---|---|
| **Apple Silicon (M1/M2/M3/M4)** | [⬇️ Baixar DMG (arm64)](https://github.com/kellviny/ViewSync/releases/latest/download/ViewSync-1.1.4-mac-arm64.dmg) | Imagem de disco (`.dmg`) unificada para chips M-series |
| **Intel (x64)** | [⬇️ Baixar DMG (x64)](https://github.com/kellviny/ViewSync/releases/latest/download/ViewSync-1.1.4-mac-x64.dmg) | Imagem de disco (`.dmg`) unificada para processadores Intel |

> 💡 **Todas as Releases:** Acesse [github.com/kellviny/ViewSync/releases](https://github.com/kellviny/ViewSync/releases) para notas de lançamento, histórico e arquivos adicionais. Para o planejamento evolutivo completo, consulte [docs/ROADMAP_BACKLOG.md](docs/ROADMAP_BACKLOG.md).

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Core & Monorepo** | Node.js (v20+), TypeScript, NPM Workspaces |
| **Media, Signaling & mDNS** | Mediasoup (SFU), WebRTC, Socket.IO, Express, `bonjour-service` |
| **Desktop Host (Transmissor)** | Electron 30, `electron-updater`, Vite, React 19, Tailwind CSS |
| **Web Client (Viewer)** | Next.js (SSG / Static Export), React 19, Lucide Icons |

---

## 🏗️ Architecture

```
 ┌────────────────────────┐
 │   Presenter Desktop    │
 │ (Electron Host + SFU)  │
 └───────────┬────────────┘
             │ WebSockets (Signaling :3000), mDNS (viewsync.local) & WebRTC (Mediasoup SFU)
   ┌─────────┴─────────┐
   │    Local Area     │
   │   Network (LAN)   │
   └──┬─────────────┬──┘
      │             │
┌─────▼─────┐ ┌─────▼─────┐
│  Viewer 1 │ │  Viewer N │
│ (Browser) │ │ (Browser) │
└───────────┘ └───────────┘
```

1. **Host (Desktop Transmissor)**: Captures screen via Electron `desktopCapturer`, publishes `viewsync.local` over mDNS, manages Auto-Updates, and runs the HTTP signaling server (`:3000`, fallback `:8080`) + Mediasoup SFU in an isolated child process.
2. **Viewer (Web App)**: Static web application served directly from the host over LAN (`http://viewsync.local:3000` or `http://<IP>:3000`), supporting modern browsers on laptops, tablets, and phones.

---

## 🚀 Getting Started

### Prerequisites

- **Node.js**: v20 or later
- **C++ Build Tools**: Required for compiling native Mediasoup worker binaries:
  - **Windows**: Visual Studio C++ Build Tools (*Desktop development with C++*)
  - **macOS**: `xcode-select --install`
  - **Linux**: `build-essential` and `python3`

For detailed environment setup, refer to [SETUP.md](SETUP.md).

---

### Quick Start (Development)

```bash
# 1. Install all dependencies
npm ci

# 2. Build shared types and static viewer client
npm run build --workspace=@mirror/shared-types
npm run build --workspace=viewer-web

# 3. Compile Mediasoup native modules for Electron
cd apps/desktop-transmissor
npm run rebuild:native
cd ../..

# 4. Start the unified desktop application in dev mode
npm run dev
```

*(Aliases `npm run dev:normal` and `npm run dev:inst` remain available for convenience.)*

---

## 📦 Building & Packaging

### Windows

```bash
# Build unified NSIS Installer + Portable Executable + Auto-Update metadata
npm run build:win
```

Outputs in `apps/desktop-transmissor/release/`:
- `ViewSync-Setup-1.1.4-win-x64.exe` + `.blockmap` + `latest.yml` (NSIS Installer with Differential Auto-Update)
- `ViewSync-Portable-1.1.4-win-x64.exe` (Standalone Portable)

O workflow `.github/workflows/build-windows.yml` gera e publica os executáveis, `.blockmap` e `latest.yml` no GitHub Actions — automaticamente em tags `v*` ou manualmente em **Actions › Build Windows Releases › Run workflow**.

### macOS

```bash
# Apple Silicon (M1/M2/M3/M4)
npm run build:mac:arm64

# Intel (x64)
npm run build:mac:x64

# Fast local directory build + ad-hoc codesign (Apple Silicon)
npm run build:mac:fast
```

Saídas em `apps/desktop-transmissor/release/`:
- `ViewSync-1.1.4-mac-arm64.dmg`
- `ViewSync-1.1.4-mac-x64.dmg`

O workflow `.github/workflows/build-mac.yml` gera os DMGs unificados no GitHub Actions — automaticamente em tags `v*` ou manualmente em **Actions › Build macOS Releases › Run workflow** (com opção para incluir o build Intel).

#### Permissões do macOS

Na primeira execução o macOS pede duas autorizações e **não** as aplica ao processo que já está rodando:

| Permissão | Onde autorizar | Sintoma quando falta |
|---|---|---|
| **Gravação de Tela** | Ajustes › Privacidade e Segurança › Gravação de Tela | Miniaturas/preview em preto |
| **Rede Local** | Ajustes › Privacidade e Segurança › Rede Local | Alunos não abrem o endereço da sala |

O app detecta a concessão em tempo real e **se reinicia sozinho**, sem intervenção manual.

#### Nome da rede (SSID) no macOS

O binário `airport` foi removido no macOS 14.4 e, do Sonoma em diante, o SSID só é revelado a apps autorizados em **Serviços de Localização** — sem isso o sistema devolve `<redacted>`. A detecção tenta `ipconfig getsummary` e depois `networksetup -getairportnetwork`; quando nenhuma responde, exibe o nome amigável da porta de hardware (**Wi-Fi**, **Ethernet**) em vez do device cru (`en0`). A troca de rede continua sendo detectada em qualquer caso, porque o monitor compara os IPs das interfaces, não o SSID.

---

## 📄 License

Developed by **Kellviny** • 2026
