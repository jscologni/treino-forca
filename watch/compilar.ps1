# Compila o app do relógio (Carga) para o Forerunner 165.
# Precisa do Connect IQ SDK, instalado pelo SDK Manager da Garmin (developer.garmin.com/connect-iq/sdk).
#   .\compilar.ps1            -> gera bin\Carga.prg
#   .\compilar.ps1 -Simular   -> abre no simulador da Garmin
param([switch]$Simular, [switch]$SemPasta, [string]$Aparelho = 'fr165')

$cfg = Join-Path $env:APPDATA 'Garmin\ConnectIQ\current-sdk.cfg'
if (Test-Path $cfg) { $sdk = (Get-Content $cfg -Raw).Trim() }
else { # SDK baixado mas não marcado como ativo: usa o mais novo
    $sdk = Get-ChildItem (Join-Path $env:APPDATA 'Garmin\ConnectIQ\Sdks') -Directory -ErrorAction SilentlyContinue | Sort-Object LastWriteTime | Select-Object -Last 1 -ExpandProperty FullName
}
if (-not $sdk) {
    Write-Host 'Connect IQ SDK não encontrado. Abra o SDK Manager, entre com a conta Garmin, baixe o SDK mais novo e o aparelho Forerunner 165.'
    exit 1
}
# caminho curto (sem o acento de "Área de Trabalho", que o monkeyc.bat não entende)
$aqui = (New-Object -ComObject Scripting.FileSystemObject).GetFolder($PSScriptRoot).ShortPath
$chave = Join-Path $aqui 'developer_key.der'
$saida = Join-Path $aqui 'bin\Carga.prg'
New-Item -ItemType Directory -Force (Join-Path $aqui 'bin') | Out-Null

& (Join-Path $sdk 'bin\monkeyc.bat') -d $Aparelho -f (Join-Path $aqui 'monkey.jungle') -o $saida -y $chave -w
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Write-Host "Pronto: $saida"

if ($Simular) {
    Start-Process (Join-Path $sdk 'bin\connectiq.bat')
    Start-Sleep -Seconds 4
    & (Join-Path $sdk 'bin\monkeydo.bat') $saida $Aparelho
} else {
    Write-Host 'Para instalar: ligue o relógio no USB, abra "Forerunner 165 > Internal Storage > GARMIN > APPS" no Explorer e copie o Carga.prg para lá.'
    if (-not $SemPasta) { explorer.exe (Join-Path $aqui 'bin') }
}
