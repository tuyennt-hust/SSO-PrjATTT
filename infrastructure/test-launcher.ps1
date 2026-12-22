# Offline orchestration test. Copy only the launcher into an isolated fixture.
$ErrorActionPreference='Stop'
$tempRoot=(Resolve-Path -LiteralPath ([IO.Path]::GetTempPath())).Path
$fixtureId=[guid]::NewGuid().ToString()
$fixture=Join-Path $tempRoot $fixtureId
New-Item -ItemType Directory -Path $fixture | Out-Null
try {
New-Item -ItemType Directory "$fixture/infrastructure","$fixture/visualizer/dist" | Out-Null
$source=Get-Content -Raw "$PSScriptRoot/../SSO-Lab.ps1"
$source.Replace('[Net.Dns]::GetHostAddresses($site)',"@('127.0.0.1')") |
    Set-Content "$fixture/SSO-Lab.ps1" -Encoding ASCII
@'
$labRequiredVariables=@()
$labHostnames=@('localhost')
function Assert-LabPrivatePath {}
function Assert-LabEnvironmentValues {}
function Get-LabOpenSSL {}
function Assert-LabTlsMaterial {}
'@ | Set-Content "$fixture/infrastructure/setup-local-support.ps1"
Set-Content "$fixture/visualizer/dist/index.html" 'test'
Set-Content "$fixture/.env" '# fixture'
$trace=[Collections.Generic.List[string]]::new()
$responses=[Collections.Generic.Queue[string]]::new()
$responses.Enqueue('502')
function docker {
    $global:LASTEXITCODE=0
    if ($args[0] -eq 'image') { return 'image-id' }
    if ($args -contains '--images') { return 'fixture-image' }
    if ($args -contains 'port') { return '127.0.0.1:443' }
    if ($args -contains 'up' -or $args -contains 'stop') {
        $trace.Add("$($args[4]) $($args[5])")
    }
}
# Use real Git in this fixture so the ZIP path cannot silently depend on .git.
Set-Content "$fixture/.gitignore" @('node_modules/','dist/')
Set-Content "$fixture/visualizer/source.js" 'source'
function npm.cmd { $global:LASTEXITCODE=0 }
function node { $global:LASTEXITCODE=0 }
function curl.exe {
    $global:LASTEXITCODE=0
    if ($responses.Count) { $responses.Dequeue() }
    elseif ($args[-1] -like '*/login') { '302' }
    elseif ($args[-1] -like '*/session') { '401' }
    else { '200' }
}
foreach ($action in 'Status','Build','Start','Start','Doctor','Restart','Stop') {
    & "$fixture/SSO-Lab.ps1" $action
}
if (Test-Path -LiteralPath "$fixture/.git") { throw 'ZIP directory modified.' }
if (!(Select-String -Quiet -LiteralPath "$fixture/local-data/build.sha256" -SimpleMatch 'visualizer/source.js ')) {
    throw 'ZIP source missing from fingerprint.'
}
$up='docker-compose.yml up,applications/docker-compose.apps.yml up'
$stop='applications/docker-compose.apps.yml stop,docker-compose.yml stop'
if (($trace -join ',') -ne "$up,$up,$stop,$up,$stop") { throw 'Unexpected service order.' }
Add-Content "$fixture/visualizer/dist/index.html" 'changed'
try { & "$fixture/SSO-Lab.ps1" Restart; throw 'Stale build accepted.' }
catch { if ($_.Exception.Message -notlike 'Start cancelled*') { throw } }
if ($trace.Count -ne 10) { throw 'Stopped despite stale build.' }
Add-Content "$fixture/.env" 'LAB_VISUALIZER_DIST=external'
try { & "$fixture/SSO-Lab.ps1" Build; throw 'External mount accepted.' }
catch { if ($_.Exception.Message -notlike 'Use default integrated mounts*') { throw } }
Write-Host 'PASS launcher fixture'
} finally {
    $item=Get-Item -LiteralPath $fixture
    if ($item.FullName -eq (Join-Path $tempRoot $fixtureId) -and
        !($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
        Remove-Item -LiteralPath $item.FullName -Recurse -Force
    }
}
