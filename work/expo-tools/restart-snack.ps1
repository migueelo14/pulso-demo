# Reinicia de forma segura el proceso de Snack (share-preview.cjs).
$ErrorActionPreference = 'Stop'

# Rutas basadas en el directorio del propio script.
$scriptDir = if ($PSScriptRoot) { $PSScriptRoot } else { Split-Path -Parent $MyInvocation.MyCommand.Path }
$pidFile = Join-Path $scriptDir 'snack.pid'
$logFile = Join-Path $scriptDir 'snack.log'
$errorLogFile = Join-Path $scriptDir 'snack-error.log'
$nodeScript = Join-Path $scriptDir 'share-preview.cjs'
$projectRoot = (Resolve-Path (Join-Path $scriptDir '..')).Path

# 1) Leer el PID actual desde snack.pid.
if (-not (Test-Path -LiteralPath $pidFile)) {
    throw "No se encontró el archivo de PID: $pidFile"
}
$pidText = (Get-Content -LiteralPath $pidFile -Raw).Trim()
$oldPid = 0
if (-not [int]::TryParse($pidText, [ref]$oldPid)) {
    throw "El contenido de snack.pid no es un PID válido: '$pidText'"
}

# 2) Comprobar que el PID existe y que es share-preview.cjs; si no, abortar sin matar nada.
$oldProcess = Get-CimInstance Win32_Process -Filter "ProcessId = $oldPid" -ErrorAction SilentlyContinue
if ($null -eq $oldProcess) {
    throw "No existe ningún proceso con PID $oldPid; no se mata nada."
}
if ([string]::IsNullOrEmpty($oldProcess.CommandLine) -or $oldProcess.CommandLine -notlike '*share-preview.cjs*') {
    throw "El PID $oldPid no corresponde a share-preview.cjs (CommandLine: $($oldProcess.CommandLine)); no se mata nada."
}

# 3) Detener el proceso anterior y esperar 1 segundo.
Stop-Process -Id $oldPid -ErrorAction Stop
Start-Sleep -Seconds 1

# 4) Arrancar de nuevo node share-preview.cjs desde la raíz del proyecto
#    (ruta completa al script, porque el WorkingDirectory no es expo-tools),
#    con salida a snack.log, errores a snack-error.log y ventana oculta.
$newProcess = Start-Process -FilePath 'node' -ArgumentList $nodeScript -WorkingDirectory $projectRoot -RedirectStandardOutput $logFile -RedirectStandardError $errorLogFile -WindowStyle Hidden -PassThru

# 5) Guardar el nuevo PID en snack.pid.
Set-Content -LiteralPath $pidFile -Value $newProcess.Id

# 6) Esperar hasta 20 segundos a que snack.log contenga una URL exp:// y mostrarla.
$deadline = (Get-Date).AddSeconds(20)
$url = $null
while ((Get-Date) -lt $deadline -and -not $url) {
    if (Test-Path -LiteralPath $logFile) {
        $logContent = Get-Content -LiteralPath $logFile -Raw -ErrorAction SilentlyContinue
        if ($logContent -match 'exp://[^\s"'']+') {
            $url = $Matches[0]
        }
    }
    if (-not $url) {
        Start-Sleep -Milliseconds 500
    }
}

if ($url) {
    Write-Host $url
} else {
    throw "No apareció ninguna URL exp:// en snack.log en 20 segundos. Revisa snack-error.log (nuevo PID: $($newProcess.Id))."
}
