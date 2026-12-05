!ifndef BUILD_UNINSTALLER
  !macro UninstallLegacyApp REG_KEY
    ; Tenta primeiro em HKCU (instalacao por usuario)
    ReadRegStr $0 HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${REG_KEY}" "QuietUninstallString"
    ${If} $0 != ""
      ExecWait '$0'
    ${Else}
      ReadRegStr $0 HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${REG_KEY}" "UninstallString"
      ${If} $0 != ""
        ExecWait '$0 /S'
      ${EndIf}
    ${EndIf}

    ; Tenta tambem em HKLM (instalacao para todos os usuarios)
    ReadRegStr $0 HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\${REG_KEY}" "QuietUninstallString"
    ${If} $0 != ""
      ExecWait '$0'
    ${Else}
      ReadRegStr $0 HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\${REG_KEY}" "UninstallString"
      ${If} $0 != ""
        ExecWait '$0 /S'
      ${EndIf}
    ${EndIf}
  !macroend

  !macro customInit
    ; Remove versoes antigas do app Electron com appIds legados antes de instalar o ViewSync atual
    ; com.viewsync.studio -> 80bbff7a-b0dd-5ad7-ac83-1fc07039a96b
    !insertmacro UninstallLegacyApp "80bbff7a-b0dd-5ad7-ac83-1fc07039a96b"
    ; com.professoriallen.lanview -> d1767c76-e559-569f-8e8b-3be3057b5f37
    !insertmacro UninstallLegacyApp "d1767c76-e559-569f-8e8b-3be3057b5f37"
    ; com.kellviny.lanview -> 89030ecf-cd6b-5695-943f-bfbf300e49cc
    !insertmacro UninstallLegacyApp "89030ecf-cd6b-5695-943f-bfbf300e49cc"
  !macroend
!endif
