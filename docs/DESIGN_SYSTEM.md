# ViewSync — Design System

Especificação visual, arquitetural e de microcopy oficial do ecossistema **ViewSync** (Transmissor Desktop e Viewer Web), construída sobre **Material Design 3 Expressive** para operação 100% offline em rede local (LAN).

---

## 1. Identidade, Nomenclatura e Microcopy

### Marca
- O nome do produto é sempre **`ViewSync`** — sem travessões decorativos, emojis ou subtítulos pendurados no título principal (evitar formatos como `ViewSync — Sala de Transmissão`, `ViewSync Studio` ou `ViewSync 🖥️🚀`).
- Em metadados, cabeçalhos e telas iniciais, usar apenas **`ViewSync`** (ou contexto funcional direto quando estritamente necessário na navegação interna).

### Glossário Obrigatório
Toda a interface, documentação, mensagens de status e logs voltados ao usuário devem adotar exclusivamente os termos abaixo:

| Termo oficial | Significado na interface |
|---|---|
| **Anfitrião** | Usuário que inicia a sessão e compartilha a tela no aplicativo desktop |
| **Participante** | Usuário conectado pelo navegador para visualizar a transmissão |
| **Sessão** | Transmissão ativa na rede local, identificada por endereço/PIN |
| **Captura de tela** | Quadro ou imagem capturada da tela transmitida |

### Termos Proibidos
Não utilizar jargões restritos a um único contexto (como ambiente escolar) ou termos imprecisos na UI:
- *Professor* → usar **Anfitrião**
- *Aluno* → usar **Participante**
- *Turma* / *Aula* → usar **Sessão** (ou **Sala** apenas quando se referir à configuração de **Modo da Sala**: *Padrão* / *Institucional*)
- *Salvar Slide* → usar **Captura de tela** (ex.: *Capturar tela* / *Salvar captura*)

### Regras de Microcopy
- **Texto curto e escaneável:** Rótulos de botões com 1 a 3 palavras no máximo (ex.: `Iniciar sessão`, `Entrar`, `Levantar mão`, `Tela cheia`).
- **Direto ao ponto:** Mensagens de estado devem informar ação ou condição sem rodeios (ex.: `Aguardando anfitrião`, `PIN incorreto`, `Reconectando...`).
- **Consistência:** Um único termo por conceito em todo o Anfitrião e no Viewer Web.

---

## 2. Tipografia

O ViewSync empacota todas as fontes localmente para funcionar **100% offline**, sem requisições externas a CDNs.

### Famílias Tipográficas
- **`Google Sans Flex`** (`/fonts/GoogleSansFlex.ttf` no Viewer; `./assets/fonts/GoogleSansFlex.ttf` no Anfitrião): fonte variável (`font-weight: 1 1000`), licença **SIL OFL 1.1**, aplicada em toda a interface (`--font-body`).
- **`Fira Code`** (`@fontsource/fira-code` pesos `400` e `600`): fonte monoespaçada (`--font-mono`) reservada para códigos de acesso/PIN, endereços IP/mDNS (`viewsync.local:3000`), matrículas e métricas de rede/vídeo ao vivo (FPS, resolução, bitrate, latência).

### Escala Tipográfica M3

| Papel | Tamanho | Altura de linha / Peso | Uso típico |
|---|---|---|---|
| **Title Large** | `22px` | `28px` (`leading-7`), peso `400` | Títulos de gavetas laterais (`SideDrawer`) e painéis principais |
| **Title Medium** | `16px` | `24px`, peso `600`–`700` | Títulos de modais, cabeçalho da sessão e cartões |
| **Body Medium** | `14px` | `20px`, peso `400` | Corpo de texto padrão, mensagens de chat e descrições |
| **Label Medium** | `12px` | `16px`, peso `500`–`600` | Rótulos de botões, badges de estado, legendas e campos em desktop |
| **Input Mobile (obrigatório)** | **`>= 16px`** | `20px`–`24px`, peso `400` | Todos os `<input>`, `<select>` e `<textarea>` em viewports mobile (`text-[16px] sm:text-xs`) para **bloquear o auto-zoom do Safari/iOS** |

---

## 3. Tokens de Cor Material 3 (Claro / Escuro / Automático)

A paleta segue o sistema tonal do **Material Design 3**, com suporte aos modos **Claro (`light`)**, **Escuro (`dark`)** e **Automático (`auto`)**.

| Token CSS | Modo Escuro (`[data-theme="dark"]`) | Modo Claro (`[data-theme="light"]`) | Uso |
|---|---|---|---|
| `--m3-bg` | `#1B1B1B` | `#F8FAFD` | Fundo base da janela e moldura externa |
| `--m3-surface` | `#131314` | `#FFFFFF` | Superfície primária de painéis, gavetas e modais |
| `--m3-surface-container` | `#1E1F20` | `#F0F4F9` | Cartões internos, campos e blocos agrupados |
| `--m3-surface-container-high` | `#282A2C` | `#E9EEF6` | Controles elevados, dock e foco de inputs |
| `--m3-surface-container-highest` | `#333537` | `#DDE3EA` | Estados de destaque tonal e hover em superfícies |
| `--m3-on-surface` | `#E3E3E3` | `#1F1F1F` | Texto principal e ícones de alta ênfase |
| `--m3-on-surface-variant` | `#C4C7C5` | `#444746` | Texto secundário, rótulos e placeholders |
| `--m3-outline-variant` | `#444746` | `#C4C7C5` | Divisórias discretas e contornos de inputs |
| `--m3-primary` | `#A8C7FA` | `#0B57D0` | Ação principal, foco de teclado (`focus-visible`) e realce ativo |
| `--m3-on-primary` | `#062E6F` | `#FFFFFF` | Texto/ícone sobre `--m3-primary` |
| `--m3-primary-container` | `#0842A0` | `#D3E3FD` | Container tonal de ação primária |
| `--m3-on-primary-container` | `#D3E3FD` | `#041E49` | Conteúdo sobre `--m3-primary-container` |
| `--m3-secondary-container` | `#004A77` | `#C2E7FF` | Estado selecionado de botões/abas e sinalização de mão levantada |
| `--m3-on-secondary-container` | `#C2E7FF` | `#001D35` | Conteúdo sobre `--m3-secondary-container` (incluindo badges/fila de mão levantada) |
| `--m3-tertiary` | `#6DD58C` | `#146C2E` | Indicador de transmissão ao vivo (`AO VIVO`) |
| `--m3-tertiary-container` | `#0F5223` | `#C4EED0` | Badge tonal positivo/ativo |
| `--m3-on-tertiary-container` | `#C4EED0` | `#072711` | Conteúdo sobre `--m3-tertiary-container` |
| `--m3-warning-container` | `#5C4300` | `#FFDF99` | Container de alerta e avisos (nunca usar para mão levantada) |
| `--m3-error-container` | `#8C1D18` | `#F9DEDC` | Container de erro e validação crítica |
| `--m3-danger` | `#DC362E` | `#DC362E` | Botão destrutivo (encerrar sessão, desconectar) |
| `--m3-stage` | `#0E0E0E` | `#0E0E0E` | **Palco de vídeo (sempre escuro em ambos os temas)** |

### Regras Visuais Estritas
1. **Palco sempre escuro (`#0E0E0E`):** Independentemente de o usuário escolher tema Claro ou Escuro, o container do vídeo (`--m3-stage`) permanece `#0E0E0E` para garantir contraste e conforto visual na leitura de telas compartilhadas.
2. **Proibição de estética "AI Glow", Glassmorphism pesado e `backdrop-blur` sobre vídeo:** É terminantemente proibido usar auras translúcidas, glows coloridos/neon atrás de cards, gradientes decorativos difusos ou `backdrop-filter: blur(...)` (`backdrop-blur-*`) em superfícies estruturais ou overlays de modais sobre fluxos de vídeo WebRTC ao vivo. Todas as superfícies são **sólidas e opacas** (backdrops de modais usam apenas `bg-black/60`).
3. **Mão levantada exclusivamente na paleta azul M3:** Todos os indicadores de **Mão levantada** (fila no anfitrião, contadores, botões e badges em participantes) devem usar exclusivamente `--m3-secondary-container` e `--m3-on-secondary-container`, nunca tons amarelos/âmbar (`--m3-warning-container`).

---

## 4. Superfícies, Formas e Movimento (M3 Expressive)

### Hierarquia Tonal Sólida
- A separação entre áreas da interface é feita pelo contraste entre níveis de superfície (`--m3-bg` → `--m3-surface` → `--m3-surface-container` → `--m3-surface-container-high`), evitando o excesso de bordas visuais (como `border-white/10`).
- Contornos (`--m3-outline-variant`) são reservados a campos de entrada, seletores e separadores pontuais.

### Raios de Borda Padrão

| Contexto | Raio | Token / Classe |
|---|---|---|
| Palco de vídeo e gavetas laterais / *bottom sheet* | `28px` | `rounded-[28px]` (`.vs-side-drawer`) |
| Cards estruturais e palco em mobile | `16px` | `rounded-2xl` |
| Avisos, inputs, selects e subcards | `12px` | `rounded-xl` (`.vs-input`, `.vs-select`) |
| Cápsulas, badges e botões de barra padrão | `9999px` | `rounded-full` |

### Shape Morph
- Botões de pílula padrão (`rounded-full`) utilizam `.transition-m3` (apenas propriedades compositadas na GPU: `background-color`, `color`, `border-color`, `opacity`, `transform`) e **permanecem circulares ao clicar**.
- **Nunca** aplicar alteração de `border-radius` em `:active` e **nunca** interpolar `border-radius` a partir de `9999px` (evita botões piscando/ficando quadrados ao pressionar).
- Quando um controle de alternância com estado persistente (como abas ou segmented buttons) aplicar **Shape Morph** (`.m3-shape-morph`), usar raios explícitos em pixels (ex.: `rounded-[20px]` ↔ `rounded-[14px]` ou `22px` → `14px`) com desaceleração padrão sem overshoot (`cubic-bezier(0.2, 0, 0, 1)`, `180ms`):
  - No estado selecionado, o controle combina o shape morph com `--m3-secondary-container` e `--m3-on-secondary-container`.

### State Layer
- Todo elemento interativo utiliza a camada de estado `.m3-state-layer` (overlay com `background-color: currentColor` e `border-radius: inherit` sem alterar o preenchimento base):
  - **Hover (`:hover:not(:disabled)`):** opacidade **`8%`** (`0.08`)
  - **Active / Press (`:active:not(:disabled)`):** opacidade **`12%`** (`0.12`)
- Foco visível por teclado (`:focus-visible`) obrigatório com `outline: 2px solid var(--m3-primary)` e `outline-offset: 2px`.

### Curvas de Movimento, Performance 60fps e Acessibilidade
- **Desaceleração padrão M3 (sem overshoot):** `cubic-bezier(0.2, 0, 0, 1)` (`140ms`–`200ms`) para todas as transições, entradas de modais e morphing de forma.
- **Proibição de `transition: all` / `transition-all` e curvas overshoot:** Nunca usar `transition: all` nem curvas com overshoot (`cubic-bezier(0.42, 1.67, ...)` / `0.38, 1.21, ...`). Animar somente propriedades seguras de GPU (`transform`, `opacity`, `background-color`, `color`, `border-color`) ou propriedades específicas como `transition-[width]`.
- **Movimento reduzido (`prefers-reduced-motion: reduce`):** reduz automaticamente `animation-duration` e `transition-duration` para `0.01ms` em toda a árvore de elementos.

---

## 5. Padrões de Layout

### Viewer (Participante)
- **Palco emoldurado:** O vídeo ocupa um palco escuro (`--m3-stage`) cercado por respiro externo de **`16px`** no desktop e **`8px`** no mobile (`<= 600px`).
- **Barra fixa externa em 3 colunas (`.vs-control-bar`):** Altura fixa fora do vídeo (`80px` + `safe-area-inset-bottom` no desktop; `72px` no mobile em pé), organizada em `1fr auto 1fr`:
  - **Esquerda:** Identidade/status da sessão e indicador `AO VIVO`.
  - **Centro:** Ações principais do participante (levantar mão, captura de tela, áudio/mudo, tela cheia).
  - **Direita:** Abertura de gavetas (chat, anotações, participantes), seletor de tema e configurações.
- **Painel lateral responsivo (`.vs-side-drawer`):**
  - **Desktop (`> 860px`):** Lado a lado com o palco em largura fixa de **`360px`** (`grid-template-columns: minmax(0, 1fr) 360px`).
  - **Tablet (`601px`–`860px`):** Gaveta sobreposta à direita com até `360px`.
  - **Mobile em pé (`<= 600px` e altura `>= 501px`):** *Bottom sheet* com altura máxima de `88dvh` e cantos superiores de `28px`.
  - **Mobile deitado (`max-height: 500px` e `orientation: landscape`):** Barra convertida em **Navigation Rail vertical de `64px`** à direita do palco.
- **Tela cheia estilo YouTube:** Em modo fullscreen, os controles sobrepostos exibem gradiente sutil apenas na base e se ocultam automaticamente após **`2,5s`** (`2500ms`) de inatividade, reaparecendo ao mover o ponteiro ou tocar na tela.

### Anfitrião (Desktop Transmissor)
- **Grade sólida de 12 colunas (`7 + 5`):** Layout inspirado no padrão LanView:
  - **7 colunas (`lg:col-span-7`):** Preview da transmissão, seletor de fonte de vídeo/áudio e controles rápidos (iniciar/encerrar sessão, troca instantânea de tela, modo da sala, proteção por PIN).
  - **5 colunas (`lg:col-span-5`):** Painel de participantes conectados, fila de mãos levantadas, chat ao vivo e compartilhamento de endereço/QR Code.
- **Métricas ao vivo:** Bloco dedicado em `Fira Code` exibindo FPS, resolução, taxa de bits, participantes ativos e endereço ativo (`viewsync.local:3000` / IP LAN).
- **Modais tonais:** Histórico de sessões, configurações e QR Code em janelas sólidas (`--m3-surface`), centradas, sem blur decorativo.

---

## 6. Persistência de Tema

O tema suporta três estados — **`auto`**, **`light`** e **`dark`** — e é persistido localmente no navegador/Electron sem causar *flash* visual na inicialização:

- **Viewer Web:** chave `vs_theme_mode` no `localStorage` (script síncrono inline no `<head>` em `apps/viewer-web/app/layout.tsx`).
- **Anfitrião Desktop:** chave `vs_host_theme_mode` no `localStorage` (script síncrono inline no `<head>` em `apps/desktop-transmissor/index.html`).

Fluxo de resolução pré-render:
1. Lê a chave correspondente no `localStorage` (`'auto' | 'light' | 'dark'`, padrão `'auto'`).
2. Quando `'auto'`, consulta `window.matchMedia('(prefers-color-scheme: dark)').matches`.
3. Define imediatamente `document.documentElement.dataset.theme` (`'dark'` ou `'light'`) antes da primeira pintura do DOM.
