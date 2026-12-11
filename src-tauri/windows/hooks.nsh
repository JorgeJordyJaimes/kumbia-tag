; Dependencias del instalador de KumbiaTag.
; WebView2 lo gestiona la plantilla de Tauri (downloadBootstrapper silencioso:
; comprueba si el runtime está presente y lo instala si falta). Este hook se
; encarga del Visual C++ Redistributable 2015-2022 (x64) con el mismo criterio:
; si ya está instalado (registro), no toca nada; si falta, lo instala durante
; la instalación de la app y limpia los temporales.

!macro NSIS_HOOK_PREINSTALL
  DetailPrint "Comprobando dependencias (WebView2 y Visual C++ Redistributable)..."
!macroend

!macro NSIS_HOOK_POSTINSTALL
  ReadRegDWord $0 HKLM "SOFTWARE\Microsoft\VisualStudio\14.0\VC\Runtimes\x64" "Installed"
  ${If} $0 == 1
    DetailPrint "Visual C++ Redistributable ya estaba instalado"
    Delete "$INSTDIR\resources\vc_redist.x64.exe"
    Goto kumbia_vcredist_done
  ${EndIf}

  ${If} ${FileExists} "$INSTDIR\resources\vc_redist.x64.exe"
    DetailPrint "Instalando Visual C++ Redistributable..."
    CopyFiles "$INSTDIR\resources\vc_redist.x64.exe" "$TEMP\vc_redist.x64.exe"
    ExecWait `"$TEMP\vc_redist.x64.exe" /install /quiet /norestart` $0
    ${If} $0 == 0
      DetailPrint "Visual C++ Redistributable instalado correctamente"
    ${Else}
      MessageBox MB_ICONEXCLAMATION "No se pudo instalar Visual C++ Redistributable (código $0). Es posible que la aplicación no arranque; ejecútala de nuevo o instálalo manualmente desde el instalador de la aplicación."
    ${EndIf}
    Delete "$TEMP\vc_redist.x64.exe"
    Delete "$INSTDIR\resources\vc_redist.x64.exe"
  ${EndIf}

  kumbia_vcredist_done:
!macroend
