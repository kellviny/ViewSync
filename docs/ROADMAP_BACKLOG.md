# 🗺️ Roadmap & Backlog Oficial — ViewSync v2.0

Este documento consolida o planejamento evolutivo do **ViewSync** estruturado em **4 Fases de Entrega** e **6 Épicos de Backlog Pós-v2.0 (`B1`–`B6`)**, rastreados diretamente nas Issues oficiais do repositório ([github.com/kellviny/ViewSync/issues](https://github.com/kellviny/ViewSync/issues)).

---

## 🚀 Visão Geral das Fases

| Fase | Foco Principal | Issues |
|---|---|---|
| **Fase 1** | Fundação Unificada, Build ASAR Slim, Auto-Update Diferencial e mDNS (`viewsync.local`) | `#1`, `#2`, `#3` |
| **Fase 2** | Design System Material 3 Offline + Novas Interfaces (Aluno Google Meet, Estúdio Desktop e `/admin`) | `#4`, `#5` |
| **Fase 3** | Interatividade em Sala: Chat Duplo, Levantar a Mão, Arquivos LAN e Kit Salvar | `#6`, `#7` |
| **Fase 4** | Dashboard de Métricas/Moderação ao Vivo e Relatórios Pós-Aula (`.CSV` Excel + `.TXT`) | `#14` |
| **Backlog** | Evoluções futuras pós-v2.0 (`B1` a `B6`) | `#8`–`#13` |

---

## 🏗️ Fase 1 — Fundação, Build Otimizado, Auto-Update e mDNS

Objetivo: eliminar a duplicação de instaladores, reduzir drasticamente o tamanho e o tempo de instalação do pacote, habilitar atualizações automáticas e simplificar o acesso dos alunos na rede local.

- **[#1](https://github.com/kellviny/ViewSync/issues/1) — [Fase 1 / Épico 1.1] Unificação do Instalador (Modo Padrão & Institucional dentro do App)**
  - Único aplicativo `ViewSync` substituindo builds separados (`Padrao` vs `Institucional`).
  - Seletor de modo em tempo de execução no Estúdio do Professor sincronizado via Socket.IO com o Viewer Web (`RoomState.roomMode`), com persistência local da preferência.

- **[#2](https://github.com/kellviny/ViewSync/issues/2) — [Fase 1 / Épico 1.2] Otimização de Download/Instalação (ASAR + Mediasoup Slim) e Auto-Update**
  - Empacotamento `asar: true` com `compression: "maximum"`, `asarUnpack` restrito ao binário `mediasoup-worker` e limpeza de fontes C++/headers/testes/mapas em `node_modules`.
  - Integração com `electron-updater` + GitHub Releases (`latest.yml` e `.blockmap` com `differentialPackage: true`), permitindo download e instalação diferencial no Windows Setup e redirecionamento assistido nas versões Portable e macOS.

- **[#3](https://github.com/kellviny/ViewSync/issues/3) — [Fase 1 / Épico 1.3] Acesso Duplo na LAN: Domínio Local mDNS (`viewsync.local`) + IP Simultâneo**
  - Anúncio automático do hostname `viewsync.local` na LAN via mDNS/Bonjour (`bonjour-service`) em paralelo aos IPs locais e QR Code.
  - Resolução automática de porta (`3000` preferencial com fallback transparente para `8080`).

---

## 🎨 Fase 2 — Design System Material 3 Google & Novas Interfaces

Objetivo: elevar a experiência visual e ergonômica tanto do aluno quanto do professor com componentes acessíveis, responsivos e 100% offline baseados no Material Design 3.

- **[#4](https://github.com/kellviny/ViewSync/issues/4) — [Fase 2 / Épico 2.1 & 2.2] Design System Material 3 Offline + Nova Interface do Aluno (Estilo Google Meet)**
  - Tokens de cor, tipografia local e superfície Material 3 funcionando integralmente offline na LAN.
  - Experiência de visualização estilo Google Meet com palco imersivo, barra de controles inferior, zoom/pinça, tela cheia e indicadores claros de qualidade/conexão.

- **[#5](https://github.com/kellviny/ViewSync/issues/5) — [Fase 2 / Épico 2.3] Novo Estúdio do Professor (Desktop) e Painel Remoto Mobile (`/admin`) em Material 3**
  - Redesign do Estúdio Desktop para operação rápida em sala de aula (seleção de tela/janela, QR Code destacado, troca de modo, status de rede e atualização).
  - Evolução do painel remoto `/admin` em Material 3 para controle pelo celular do professor na mesma LAN.

---

## 💬 Fase 3 — Interatividade em Sala: Chat, Mão Levantada, Arquivos e Notas

Objetivo: transformar a transmissão passiva em uma sala de aula interativa completa operando 100% na rede local, sem depender de internet.

- **[#6](https://github.com/kellviny/ViewSync/issues/6) — [Fase 3 / Épico 3.1 & 3.2] Chat Duplo (Turma + Direto com Professor), Pin de Mensagem e Levantar a Mão**
  - Canal público da turma e canal privado direto com o professor, com opção de fixar avisos importantes (Pin) e pausar/limpar chat.
  - Fila ordenada de "Levantar a Mão" com alerta discreto para o professor atender dúvidas em ordem de chegada.

- **[#7](https://github.com/kellviny/ViewSync/issues/7) — [Fase 3 / Épico 3.3 & 3.4] Compartilhamento de Arquivos LAN (Prof -> Aluno) e Kit Salvar no Navegador**
  - Envio instantâneo de materiais de aula (slides, PDFs, listas de exercícios, códigos) do computador do professor para todos os alunos na velocidade da LAN.
  - "Kit Salvar no Navegador": captura de snapshots nítidos da tela transmitida + bloco de anotações pessoais do aluno exportáveis ao fim da aula.

---

## 📊 Fase 4 — Métricas ao Vivo, Moderação e Relatórios Pós-Aula

Objetivo: oferecer visibilidade em tempo real da participação da turma e automatizar o registro de presença/engajamento ao encerrar a sessão.

- **[#14](https://github.com/kellviny/ViewSync/issues/14) — [Fase 4 / Épico 4.1 & 4.2] Dashboard de Métricas/Moderação ao Vivo e Relatório Pós-Aula (`.CSV` Excel + `.TXT`)**
  - Painel em tempo real com lista de participantes, tempo conectado, status de foco/recepção e ações de moderação.
  - Exportação automática/sob demanda de relatórios pós-aula em `.CSV` (compatível com Excel/UTF-8 BOM, ideal para chamada no Modo Institucional) e resumo legível em `.TXT`.

---

## 🧭 Backlog de Evoluções Futuras Pós-v2.0 (`B1`–`B6`)

Itens planejados para ciclos posteriores à conclusão das 4 fases principais:

| Código | Issue | Título e Escopo Resumido |
|---|---|---|
| **B1** | [#8](https://github.com/kellviny/ViewSync/issues/8) | **Caixa de Entrega de Atividades (Upload reverso Aluno -> Professor na LAN)** — Recebimento organizado de exercícios/arquivos dos alunos em pasta local do professor com limites de tamanho e tipo. |
| **B2** | [#9](https://github.com/kellviny/ViewSync/issues/9) | **Transmissão Opcional de Áudio do Sistema / Microfone via WebRTC SFU** — Trilha de áudio Opus opcional no Mediasoup para exibição de vídeos educativos ou voz do apresentador. |
| **B3** | [#10](https://github.com/kellviny/ViewSync/issues/10) | **Enquetes Relâmpago / Quiz em Tempo Real na Sala** — Perguntas rápidas de múltipla escolha disparadas pelo professor com apuração instantânea na tela. |
| **B4** | [#11](https://github.com/kellviny/ViewSync/issues/11) | **Ponteiro Laser e Anotações Temporárias sobre a Tela Transmitida** — Destaque visual do cursor e marcações rápidas durante explicações ao vivo. |
| **B5** | [#12](https://github.com/kellviny/ViewSync/issues/12) | **Histórico Local Persistente de Relatórios de Aulas Anteriores no Host** — Consulta e reexportação de relatórios de sessões passadas diretamente no aplicativo desktop. |
| **B6** | [#13](https://github.com/kellviny/ViewSync/issues/13) | **Assinatura Digital Oficial (Code Signing Windows SmartScreen & Apple Notarization)** — Certificados OV/EV Windows e Apple Developer ID + Notarization para instalação sem alertas de segurança e Auto-Update nativo no macOS. |
