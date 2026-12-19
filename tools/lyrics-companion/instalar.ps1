# Instalador del companero de transcripcion de letras de KumbiaTag.
# Crea el entorno virtual local (.venv) e instala requirements.txt.
# Uso: powershell -ExecutionPolicy Bypass -File .\instalar.ps1

$ErrorActionPreference = "Continue"
Set-Location -LiteralPath $PSScriptRoot

Write-Host "== Comprobando Python ==" -ForegroundColor Cyan
$python = Get-Command python -ErrorAction SilentlyContinue
if (-not $python) {
    Write-Host "ERROR: no se encontro 'python' en el PATH. Instala Python 3.10 o superior (recomendado 3.12) desde https://www.python.org/downloads/ y vuelve a ejecutar este script." -ForegroundColor Red
    exit 1
}
$versionText = & python --version 2>&1
Write-Host "Python detectado: $versionText"
$versionMatch = [regex]::Match("$versionText", "(\d+)\.(\d+)")
if (-not $versionMatch.Success) {
    Write-Host "ERROR: no se pudo interpretar la version de Python ($versionText)." -ForegroundColor Red
    exit 1
}
$major = [int]$versionMatch.Groups[1].Value
$minor = [int]$versionMatch.Groups[2].Value
if ($major -lt 3 -or ($major -eq 3 -and $minor -lt 10)) {
    Write-Host "ERROR: se requiere Python 3.10 o superior (detectado $versionText)." -ForegroundColor Red
    exit 1
}

Write-Host "== Comprobando FFmpeg ==" -ForegroundColor Cyan
$ffmpeg = Get-Command ffmpeg -ErrorAction SilentlyContinue
if (-not $ffmpeg) {
    Write-Host "ERROR: no se encontro FFmpeg en el PATH." -ForegroundColor Red
    Write-Host "Como instalarlo en Windows (elige una opcion):"
    Write-Host "  1. winget install Gyan.FFmpeg"
    Write-Host "  2. Descarga la build desde https://www.gyan.dev/ffmpeg/builds/, descomprimi y agrega la carpeta 'bin' al PATH."
    Write-Host "Despues de instalarlo, cierra y abre la terminal y vuelve a ejecutar .\instalar.ps1"
    exit 1
}
$ffmpegText = (& ffmpeg -version 2>&1 | Select-Object -First 1)
if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: 'ffmpeg -version' fallo. Revisa la instalacion de FFmpeg en el PATH." -ForegroundColor Red
    exit 1
}
Write-Host "FFmpeg detectado: $ffmpegText"

Write-Host "== Preparando entorno virtual ==" -ForegroundColor Cyan
if (-not (Test-Path -LiteralPath ".venv\Scripts\python.exe")) {
    Write-Host "Creando .venv..."
    & python -m venv .venv
    if ($LASTEXITCODE -ne 0) {
        Write-Host "ERROR: no se pudo crear el entorno virtual." -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "El entorno virtual .venv ya existe; se reutiliza."
}

$venvPython = Join-Path $PSScriptRoot ".venv\Scripts\python.exe"

Write-Host "== Instalando dependencias de requirements.txt ==" -ForegroundColor Cyan
Write-Host "Puede tardar varios minutos (torch, torchaudio, demucs, faster-whisper...)."
& $venvPython -m pip install --upgrade pip
& $venvPython -m pip install -r requirements.txt
if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: fallo la instalacion de dependencias." -ForegroundColor Red
    exit 1
}

Write-Host "== Comprobando CUDA (torch.cuda.is_available()) ==" -ForegroundColor Cyan
$cudaCheck = & $venvPython -c "import torch; print('CUDA_AVAILABLE=' + str(torch.cuda.is_available())); print('TORCH_VERSION=' + torch.__version__)" 2>&1
$cudaCheck | ForEach-Object { Write-Host $_ }
if ($cudaCheck -match "CUDA_AVAILABLE=True") {
    Write-Host "Listo: PyTorch detecta una GPU CUDA. La transcripcion usara la GPU." -ForegroundColor Green
} else {
    Write-Host "AVISO: PyTorch no detecta una GPU CUDA disponible. El companero funcionara solo con CPU y sera mucho mas lento; revisa el driver NVIDIA y que la tarjeta sea compatible con CUDA 12.8." -ForegroundColor Yellow
}

Write-Host ""
Write-Host "Instalacion terminada. Prueba el lanzador:" -ForegroundColor Green
Write-Host "  .\procesar_letras.cmd ""E:\Musica\Cumbia Peruana\Carpeta de ejemplo"" --solo-listar"
Write-Host "La primera ejecucion real descargara los modelos de Whisper y Demucs (varios GB)."
