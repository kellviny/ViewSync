import fs from 'node:fs'
import path from 'node:path'

const rootDir = process.cwd()
const rootPkgPath = path.join(rootDir, 'package.json')
const readmePath = path.join(rootDir, 'README.md')
const setupPath = path.join(rootDir, 'SETUP.md')
const desktopReadmePath = path.join(rootDir, 'apps/desktop-transmissor/README.md')
const viewerReadmePath = path.join(rootDir, 'apps/viewer-web/README.md')
const roadmapPath = path.join(rootDir, 'docs/ROADMAP_BACKLOG.md')

const rootPkg = JSON.parse(fs.readFileSync(rootPkgPath, 'utf8'))
const currentVersion = rootPkg.version

console.log(`🔍 Verificando sincronização da documentação (.md) para a versão ${currentVersion}...`)

let hasErrors = false
const errors = []

function checkFile(filePath, fileName, checks) {
  if (!fs.existsSync(filePath)) {
    errors.push(`❌ Arquivo não encontrado: ${fileName}`)
    hasErrors = true
    return
  }

  const content = fs.readFileSync(filePath, 'utf8')
  for (const { desc, test } of checks) {
    if (!test(content)) {
      errors.push(`❌ [${fileName}] Falha na verificação: ${desc}`)
      hasErrors = true
    }
  }
}

// 1. README.md Checks
checkFile(readmePath, 'README.md', [
  {
    desc: `Badge de versão deve conter a versão atual (${currentVersion})`,
    test: (c) => c.includes(`version-${currentVersion}-blue.svg`),
  },
  {
    desc: 'Deve conter comando unificado de desenvolvimento (npm run dev)',
    test: (c) => c.includes('npm run dev'),
  },
  {
    desc: 'Deve conter comandos unificados de build Windows e macOS (npm run build:win / npm run build:mac:arm64)',
    test: (c) => c.includes('npm run build:win') && c.includes('npm run build:mac:arm64'),
  },
  {
    desc: `Nomes unificados dos artefatos devem conter a versão atual (${currentVersion})`,
    test: (c) =>
      c.includes(`ViewSync-Setup-${currentVersion}-win-x64.exe`) &&
      c.includes(`ViewSync-Portable-${currentVersion}-win-x64.exe`) &&
      c.includes(`ViewSync-${currentVersion}-mac-arm64.dmg`),
  },
  {
    desc: 'Deve documentar mDNS (viewsync.local:3000) e Auto-Update',
    test: (c) => c.includes('viewsync.local:3000') && c.includes('Auto-Update'),
  },
])

// 2. SETUP.md Checks
checkFile(setupPath, 'SETUP.md', [
  {
    desc: 'Deve conter instruções para Windows, macOS e Linux',
    test: (c) => c.includes('Windows') && c.includes('macOS') && c.includes('Linux'),
  },
  {
    desc: 'Deve conter seção de rebuild nativo do Mediasoup',
    test: (c) => c.includes('npm run rebuild:native'),
  },
  {
    desc: 'Deve conter os comandos unificados de build multi-plataforma',
    test: (c) =>
      c.includes('npm run build:win') &&
      c.includes('npm run build:mac:arm64') &&
      c.includes('npm run build:linux'),
  },
  {
    desc: `Artefatos unificados de release devem refletir a versão atual (${currentVersion})`,
    test: (c) =>
      c.includes(`ViewSync-Setup-${currentVersion}-win-x64.exe`) &&
      c.includes(`ViewSync-Portable-${currentVersion}-win-x64.exe`) &&
      c.includes(`ViewSync-${currentVersion}-mac-arm64.dmg`),
  },
  {
    desc: 'Deve documentar viewsync.local e Auto-Update',
    test: (c) => c.includes('viewsync.local') && c.includes('Auto-Update'),
  },
])

// 3. apps/desktop-transmissor/README.md Checks
checkFile(desktopReadmePath, 'apps/desktop-transmissor/README.md', [
  {
    desc: 'Deve documentar a porta padrão 3000, mDNS viewsync.local:3000 e Auto-Update',
    test: (c) =>
      c.includes('3000') && c.includes('viewsync.local:3000') && c.includes('Auto-Update'),
  },
  {
    desc: 'Deve conter comandos unificados de build multi-plataforma',
    test: (c) =>
      c.includes('npm run build:win') &&
      c.includes('npm run build:mac:arm64') &&
      c.includes('npm run build:linux'),
  },
  {
    desc: 'Deve documentar empacotamento ASAR com asarUnpack',
    test: (c) => c.includes('"asar": true') && c.includes('asarUnpack'),
  },
])

// 4. apps/viewer-web/README.md Checks
checkFile(viewerReadmePath, 'apps/viewer-web/README.md', [
  {
    desc: 'Deve documentar o Viewer Web, a porta 3000 e viewsync.local:3000',
    test: (c) =>
      c.includes('Viewer Web') && c.includes('3000') && c.includes('viewsync.local:3000'),
  },
])

// 5. docs/ROADMAP_BACKLOG.md Checks
checkFile(roadmapPath, 'docs/ROADMAP_BACKLOG.md', [
  {
    desc: 'Deve documentar as 4 Fases e os itens de Backlog B1–B6 (#1 a #14)',
    test: (c) =>
      c.includes('Fase 1') &&
      c.includes('Fase 2') &&
      c.includes('Fase 3') &&
      c.includes('Fase 4') &&
      c.includes('B1') &&
      c.includes('B6') &&
      c.includes('#1') &&
      c.includes('#14'),
  },
])

if (hasErrors) {
  console.error('\n⚠️ Foram encontradas inconsistências na documentação:')
  for (const err of errors) {
    console.error(`  ${err}`)
  }
  process.exit(1)
} else {
  console.log('\n✅ Todos os arquivos .md estão consistentes, atualizados e sincronizados!')
  process.exit(0)
}
