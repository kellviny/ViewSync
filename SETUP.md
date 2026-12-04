# 🚀 Guia de Setup e Build — ViewSync

Passo a passo completo e prático para configurar o ambiente de desenvolvimento e **gerar os executáveis/instaladores unificados (Build)** no seu computador em qualquer sistema operacional (**Windows**, **macOS** ou **Linux**).

---

## 📋 1. Pré-requisitos por Sistema Operacional

Instale as dependências essenciais de acordo com a sua máquina antes de começar:

### 🪟 Windows
1. **Node.js (v20+)**: Baixe a versão LTS em [nodejs.org](https://nodejs.org/).
2. **Visual Studio Build Tools (C++)**: Necessário para compilar o módulo nativo do *Mediasoup*.
   - Baixe o instalador em: [Visual Studio Downloads](https://visualstudio.microsoft.com/downloads/) (procure por *Build Tools para Visual Studio*).
   - Durante a instalação, marque a opção: **"Desenvolvimento para desktop com C++"** (*Desktop development with C++*).
3. **Python (3.x)**: Geralmente instalado automaticamente junto com as Build Tools do VS.

### 🍎 macOS (Apple Silicon M1/M2/M3/M4 ou Intel)
1. **Node.js (v20+)**: Via Homebrew (`brew install node`) ou pelo site oficial.
2. **Xcode Command Line Tools**:
   ```bash
   xcode-select --install
   ```
3. **Python 3**: Padrão do macOS ou via `brew install python`.

### 🐧 Linux (Ubuntu / Debian / Pop!_OS)
1. **Node.js (v20+)**:
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
   sudo apt-get install -y nodejs
   ```
2. **Ferramentas de compilação C++ e Python**:
   ```bash
   sudo apt-get install -y build-essential python3 python3-pip
   ```

---

## 📥 2. Clonando o Repositório e Instalando Dependências

Abra o terminal na pasta do projeto e instale todas as dependências do monorepo:

```bash
# 1. Clonar o projeto (se ainda não tiver clonado)
git clone https://github.com/kellviny/ViewSync.git
cd ViewSync

# 2. Instalar dependências de todos os workspaces (raiz, shared-types, desktop e viewer-web)
npm ci

# 3. Compilar o pacote de tipos compartilhados
npm run build --workspace=@mirror/shared-types
```
> 💡 *Caso ocorra algum conflito de dependências antigas, use:* `npm install --legacy-peer-deps`

---

## ⚙️ 3. Compilação dos Módulos Nativos (Mediasoup SFU)

O **Mediasoup** requer um executável *worker* compilado em C++ para a arquitetura exata do seu processador e versão do Electron:

```bash
# Entrar na pasta do desktop e compilar para o Electron da sua máquina
cd apps/desktop-transmissor
npm run rebuild:native
cd ../..
```
*Esse processo leva cerca de 1 a 2 minutos e compilará o binário nativo com sucesso.*

---

## 💻 4. Rodando em Modo de Desenvolvimento (Dev)

Você pode rodar toda a aplicação unificada com um único comando na raiz do projeto (a escolha entre **Modo Padrão** e **Modo Institucional** é feita diretamente na interface do app):

```bash
# Inicia o app desktop unificado em modo de desenvolvimento
npm run dev

# Aliases opcionais mantidos por conveniência:
npm run dev:normal
npm run dev:inst
```

*O comando iniciará o servidor de desenvolvimento Vite, compilará o Electron, anunciará `http://viewsync.local:3000` via mDNS e abrirá a janela do **ViewSync** automaticamente.*

---

## 📦 5. Como Gerar o Build (Executáveis e Instaladores Unificados)

Os comandos abaixo realizam o fluxo completo:
1. Compila e gera o export estático do **Viewer Web** (`apps/viewer-web/out`).
2. Compila os arquivos TypeScript e empacota o **Transmissor Electron** em `app.asar` otimizado (com compressão máxima e `asarUnpack` apenas do binário `mediasoup-worker`).
3. Gera os instaladores unificados e metadados de **Auto-Update** dentro da pasta **`apps/desktop-transmissor/release/`**.

---

### 🪟 Build no Windows

Execute na **raiz do projeto**:

```bash
# Gera o Instalador NSIS (.exe + .blockmap + latest.yml) E o Executável Portátil (.exe)
npm run build:win
```

📁 **Arquivos gerados em `apps/desktop-transmissor/release/`:**
* **`ViewSync-Setup-1.1.4-win-x64.exe`**: Instalador NSIS unificado do Windows com atalhos na Área de Trabalho/Menu Iniciar e suporte a **Auto-Update diferencial** (`electron-updater`).
* **`ViewSync-Setup-1.1.4-win-x64.exe.blockmap`** e **`latest.yml`**: Metadados usados pelo `electron-updater` para baixar apenas os blocos alterados entre versões.
* **`ViewSync-Portable-1.1.4-win-x64.exe`**: Versão portátil autossuficiente (roda sem instalar e notifica quando há nova versão no GitHub Releases).
* **`win-unpacked/ViewSync.exe`**: Versão descompactada para testes imediatos.

---

### 🍎 Build no macOS

Execute na **raiz do projeto** em uma máquina Mac:

```bash
# Para Macs com Apple Silicon (M1, M2, M3, M4 - ARM64)
npm run build:mac:arm64

# Para Macs com processador Intel (x64)
npm run build:mac:x64

# Build unificado padrão macOS (todas as arquiteturas configuradas)
npm run build:mac

# Build rápido local em diretório + assinatura ad-hoc (Apple Silicon)
npm run build:mac:fast
```

📁 **Arquivos gerados em `apps/desktop-transmissor/release/`:**
* **`ViewSync-1.1.4-mac-arm64.dmg`**: Imagem de disco unificada para Macs Apple Silicon.
* **`ViewSync-1.1.4-mac-x64.dmg`**: Imagem de disco unificada para Macs Intel.

#### 🔐 Permissões exigidas pelo macOS

O macOS não aplica as permissões abaixo ao processo que já está em execução — o ViewSync observa a concessão e **se reinicia sozinho** quando ela chega:

* **Gravação de Tela** — Ajustes do Sistema › Privacidade e Segurança › Gravação de Tela.
* **Rede Local** (macOS 15+) — Ajustes do Sistema › Privacidade e Segurança › Rede Local.

#### 📶 Nome da rede (SSID)

`airport` foi removido no macOS 14.4 e o SSID passou a exigir autorização de **Serviços de Localização**; sem ela o sistema devolve `<redacted>`. A detecção tenta `ipconfig getsummary` e `networksetup -getairportnetwork` e, se ambas forem bloqueadas, mostra o nome amigável da porta de hardware (**Wi-Fi**, **Ethernet**) em vez de `en0`. A detecção de **troca de rede** compara os IPs das interfaces a cada 2s.

#### 💻 Instalando o DMG em outro Mac

O identificador do app é **`com.kellviny.viewsync`**. DMGs gerados sem certificado **Developer ID** (incluindo os do GitHub Actions) são bloqueados pelo Gatekeeper. Depois de arrastar o app para *Aplicativos*:

```bash
xattr -dr com.apple.quarantine /Applications/ViewSync.app
```

Se a máquina já tinha uma versão anterior com assinatura ad-hoc diferente:
1. Apague a versão antiga: `rm -rf /Applications/ViewSync.app`
2. Instale a nova a partir do DMG.
3. Limpe a permissão antiga: `tccutil reset ScreenCapture com.kellviny.viewsync`
4. Abra o app, autorize em *Ajustes do Sistema › Privacidade e Segurança › Gravação de Tela* e deixe que ele se reinicie sozinho.

#### ☁️ Build pelo GitHub Actions

`.github/workflows/build-windows.yml` e `.github/workflows/build-mac.yml` geram e publicam os artefatos unificados automaticamente em tags `v*` ou manualmente via **Actions › Run workflow**.

---

### 🐧 Build no Linux

Execute na **raiz do projeto** em uma distribuição Linux:

```bash
npm run build:linux
```

📁 **Arquivos gerados em `apps/desktop-transmissor/release/`:**
* **`ViewSync-1.1.4.AppImage`** / **`view-sync-desktop_1.1.4_amd64.deb`**

---

## 🛠️ 6. Resolução de Problemas (Troubleshooting)

### ❌ Erro: "Visual Studio C++ build tools not found" (Windows)
* **Causa:** O compilador C++ da Microsoft não foi instalado.
* **Solução:** Baixe o *Build Tools para Visual Studio*, execute o instalador e marque **"Desenvolvimento para desktop com C++"**.

### ❌ Erro: "Mediasoup worker failed to exit / ABI mismatch"
* **Causa:** O worker nativo foi compilado para outra versão do Node/Electron ou foi corrompido.
* **Solução:**
  ```bash
  cd apps/desktop-transmissor
  npm run clean:native
  cd ../..
  ```

### ❌ Porta 3000 ocupada
* **Comportamento automático:** Se a porta `3000` já estiver em uso na máquina, o ViewSync faz fallback automático para a porta `8080` (ou uma porta livre) e atualiza o QR Code e o endereço `viewsync.local` automaticamente.
* **Para liberar processos antigos manualmente no Windows:**
  ```powershell
  Get-Process | Where-Object { $_.ProcessName -like "*electron*" -or $_.ProcessName -like "*node*" } | Stop-Process -Force
  ```
* **macOS / Linux:**
  ```bash
  lsof -ti:3000 | xargs kill -9
  ```

---

## 🎯 Resumo dos Comandos Úteis

| Comando | Descrição |
|---|---|
| `npm run dev` | Inicia o app desktop unificado em modo de desenvolvimento |
| `npm run build:win` | Gera `ViewSync-Setup` (`.exe` + `.blockmap` + `latest.yml`) e `ViewSync-Portable` para Windows |
| `npm run build:mac:arm64` | Gera o `.dmg` unificado para macOS Apple Silicon |
| `npm run build:mac:x64` | Gera o `.dmg` unificado para macOS Intel |
| `npm run build:mac:fast` | Gera o `.app` descompactado e assina ad-hoc rapidamente no macOS |
| `npm run build:linux` | Gera `.AppImage` e `.deb` para Linux |
| `npm run check:docs` | Verifica sincronização das versões e artefatos nos arquivos `.md` |
| `npm run typecheck --workspace=view-sync-desktop` | Valida todos os tipos TypeScript |

---

Desenvolvido por **Kellviny** • 2026
