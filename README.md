# ViewSync

[![Version](https://img.shields.io/badge/version-1.8.0-blue.svg)](package.json)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-lightgrey.svg)]()

**ViewSync** is a high-performance, ultra-low latency screen sharing system designed for educational institutions, classrooms, and enterprise environments. It uses a **Selective Forwarding Unit (SFU)** architecture powered by **Mediasoup** to broadcast high-framerate screens within a local network (LAN) from a host presenter to multiple concurrent viewers with zero cloud dependencies.

---

## 🌟 Key Features

- **⚡ Ultra-Low Latency Streaming**: WebRTC + Mediasoup SFU with hardware-accelerated screen capture and direct LAN routing.
- **🎯 Zero-Latency Catch-up**: Smart buffer synchronization on the viewer client to eliminate video lag accumulation over time.
- **🔄 Continuous Network Monitoring**: Real-time Wi-Fi/Ethernet/IP change detection that instantly broadcasts new network endpoints to connected clients without needing a restart.
- **🌐 Multi-Interface, mDNS & QR Code Access**: Automatic detection of all available network interfaces, friendly **`viewsync.local:3000`** address (with automatic fallback to port **`8080`**), and interactive QR codes for quick participant connection.
- **🎨 Material 3 Expressive UI**: Offline **Google Sans Flex** + **Fira Code** typography with **Auto / Light / Dark** themes (`vs_theme_mode` / `vs_host_theme_mode`) and a dedicated dark stage (`#0E0E0E`) — see [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md).
- **🔒 PIN & Access Control**: Secure room protection with optional PIN codes, admin management, and participant moderation.
- **🔋 Smart Bandwidth & Resource Management**: Automatic pause/resume when viewer tabs lose focus, minimizing host and client resource consumption.
- **📦 Dual Packaging**: Windows NSIS Installer and single-file Portable standalone executable, plus macOS DMG support.

---

## 📥 Download dos Instaladores (Releases Oficiais)

Baixe a versão mais recente pronta para uso (gerada automaticamente pelo GitHub Actions):

### 🪟 Windows (x64)

| Tipo | Link de Download | Descrição |
|---|---|---|
| **Instalador (Setup)** | [⬇️ Baixar Setup](https://github.com/kellviny/ViewSync/releases/latest/download/ViewSync-Setup-1.8.0-win-x64.exe) | Instalador único com atalhos na Área de Trabalho e Menu Iniciar |
| **Portátil (Portable)** | [⬇️ Baixar Portable](https://github.com/kellviny/ViewSync/releases/latest/download/ViewSync-Portable-1.8.0-win-x64.exe) | Executável único que roda sem precisar instalar |

### 🍎 macOS

| Processador | Link de Download | Observação |
|---|---|---|
| **Apple Silicon (M1/M2/M3/M4)** | [⬇️ Baixar DMG (arm64)](https://github.com/kellviny/ViewSync/releases/latest/download/ViewSync-1.8.0-mac-arm64.dmg) | Imagem de disco (.dmg) para chips M-series |
| **Intel (x64)** | [⬇️ Baixar DMG (x64)](https://github.com/kellviny/ViewSync/releases/latest/download/ViewSync-1.8.0-mac-x64.dmg) | Imagem de disco (.dmg) para processadores Intel |

> 💡 **Modo da Sala unificado:** O mesmo instalador inclui os modos **Padrão** (só nome + senha opcional) e **Institucional** (matrícula + nome), selecionáveis diretamente dentro do aplicativo antes de iniciar a sessão. Os participantes acessam via `http://viewsync.local:3000` (ou IP da LAN, com fallback automático para a porta `8080`).
>
> **Todas as Releases:** Acesse [github.com/kellviny/ViewSync/releases](https://github.com/kellviny/ViewSync/releases) para notas de lançamento, histórico e arquivos adicionais.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Core & Monorepo** | Node.js (v18+), TypeScript, NPM Workspaces |
| **Media & Signaling** | Mediasoup (SFU), WebRTC, Socket.IO, Express |
| **Desktop Host (Transmissor)** | Electron 30, Vite, React 19, Tailwind CSS, Material 3 Expressive |
| **Web Client (Viewer)** | Next.js (SSG / Static Export), React 19, Lucide Icons, Material 3 Expressive |
| **Design System** | [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md) (`Google Sans Flex`, `Fira Code`, Auto/Claro/Escuro) |

---

## 🏗️ Architecture

```
 ┌────────────────────────┐
 │   Presenter Desktop    │
 │ (Electron Host + SFU)  │
 └───────────┬────────────┘
             │ WebSockets (Signaling) & WebRTC (Mediasoup SFU)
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

1. **Host (Desktop Transmissor)**: Captures screen/audio via Electron desktop capturer and serves as both the HTTP signaling server and Mediasoup SFU.
2. **Viewer (Web App)**: Static web application served directly from the host over LAN, supporting modern browsers on laptops, tablets, and phones.

---

## 🚀 Getting Started

### Prerequisites

- **Node.js**: v18 or later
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

# 2. Build the static viewer client
npm run build --workspace=viewer-web

# 3. Compile Mediasoup native modules for Electron
cd apps/desktop-transmissor
npm run rebuild:native
cd ../..

# 4. Start the desktop application in dev mode (choose Standard or Institutional inside the UI)
npm run dev
```

---

## 📦 Building & Packaging

### Windows

```bash
# Build NSIS Installer + Portable Executable
npm run build:win
```
Outputs in `apps/desktop-transmissor/release/`:
- `ViewSync-Setup-1.8.0-win-x64.exe` (NSIS Installer)
- `ViewSync-Portable-1.8.0-win-x64.exe` (Standalone Portable)

O workflow `.github/workflows/build-windows.yml` gera os mesmos executáveis no GitHub Actions — automaticamente em tags `v*` ou manualmente em **Actions › Build Windows Releases › Run workflow**.

### macOS

```bash
# Universal / current host architecture
npm run build:mac

# Apple Silicon (M1/M2/M3/M4)
npm run build:mac:arm64

# Intel (x64)
npm run build:mac:x64
```

Saídas em `apps/desktop-transmissor/release/`:
- `ViewSync-1.8.0-mac-arm64.dmg`
- `ViewSync-1.8.0-mac-x64.dmg`

O workflow `.github/workflows/build-mac.yml` gera os mesmos DMGs no GitHub
Actions — automaticamente em tags `v*` ou manualmente em **Actions › Build
macOS Releases › Run workflow** (com opção de incluir ou não o build Intel).

#### Permissões do macOS

Na primeira execução o macOS pede duas autorizações e **não** as aplica ao
processo que já está rodando — era por isso que o app só funcionava depois de
fechar e abrir de novo:

| Permissão | Onde autorizar | Sintoma quando falta |
|---|---|---|
| **Gravação de Tela** | Ajustes › Privacidade e Segurança › Gravação de Tela | Miniaturas/preview em preto |
| **Rede Local** | Ajustes › Privacidade e Segurança › Rede Local | Participantes não abrem o endereço da sessão |

O app agora detecta a concessão em tempo real e **se reinicia sozinho**, sem
intervenção manual.

#### Nome da rede (SSID) no macOS

O binário `airport` foi removido no macOS 14.4 e, do Sonoma em diante, o SSID só
é revelado a apps autorizados em **Serviços de Localização** — sem isso o sistema
devolve `<redacted>`. A detecção tenta `ipconfig getsummary` e depois
`networksetup -getairportnetwork`; quando nenhuma responde, exibe o nome
amigável da porta de hardware (**Wi-Fi**, **Ethernet**) em vez do device cru
(`en0`). A troca de rede continua sendo detectada em qualquer caso, porque o
monitor compara os IPs das interfaces, não o SSID.

---

## 📄 License

Developed by **Kellviny** • 2026
