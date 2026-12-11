<#
.SYNOPSIS
    Descarga el Visual C++ Redistributable 2015-2022 (x64) oficial de Microsoft
    que el instalador de KumbiaTag incorpora (ver src-tauri/windows/hooks.nsh).

.DESCRIPTION
    El archivo (~25 MB) NO se versiona en git: este script lo baja a
    src-tauri/resources/vc_redist.x64.exe y verifica que la firma digital sea
    de Microsoft Corporation. Ejecutar antes de `npm run tauri build` en una
    máquina limpia. Si el archivo ya existe, no hace nada.
#>
$ErrorActionPreference = 'Stop'

$destino = Join-Path $PSScriptRoot '..\src-tauri\resources\vc_redist.x64.exe'
if (Test-Path $destino) {
    Write-Host "Ya existe: $destino"
    exit 0
}

New-Item -ItemType Directory -Force -Path (Split-Path $destino) | Out-Null
Invoke-WebRequest -Uri 'https://aka.ms/vs/17/release/vc_redist.x64.exe' -OutFile $destino -TimeoutSec 300

$firma = Get-AuthenticodeSignature $destino
if ($firma.Status -ne 'Valid' -or $firma.SignerCertificate.Subject -notlike '*Microsoft Corporation*') {
    Remove-Item $destino -Force
    throw "La firma de vc_redist.x64.exe no es válida o no es de Microsoft. Archivo eliminado."
}

Write-Host "OK: $destino ($(Get-Item $destino | Select-Object -ExpandProperty Length) bytes, firma de Microsoft verificada)"
