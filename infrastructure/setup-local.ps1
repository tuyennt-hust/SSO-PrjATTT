[CmdletBinding()]
param([switch]$PrepareRotation)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'setup-local-support.ps1')
$root = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path $root '.env'
$secrets = Join-Path $root 'secrets'
$tlsName = if ($PrepareRotation) { 'tls-next' } else { 'tls' }
$tls = Join-Path $secrets $tlsName
$opensslPath = Get-LabOpenSSL

function Invoke-OpenSSL {
    & $opensslPath @args | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "OpenSSL failed: $($args[0])" }
}

if (-not (Test-Path -LiteralPath $secrets)) {
    [IO.Directory]::CreateDirectory($secrets) | Out-Null
}
if ((Get-Item -LiteralPath $secrets -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) {
    throw 'The secrets directory must not be a link or junction.'
}
if (-not (Test-Path -LiteralPath $tls)) { New-PrivateTlsDirectory $tls }
if (-not (Test-Path -LiteralPath $tls -PathType Container)) { throw 'The TLS path must be a directory.' }
Assert-LabPrivatePath $tls -RequireProtectedAcl
$existingTls = @($labTlsFiles | Where-Object { Test-Path -LiteralPath (Join-Path $tls $_) })
if ($existingTls.Count -eq 0) {
    $stage = Join-Path $tls ([Guid]::NewGuid().ToString('N'))
    New-PrivateTlsDirectory $stage
    $published = @()
    Push-Location -LiteralPath $stage
    try {
        Invoke-OpenSSL req -x509 -newkey rsa:3072 -noenc -sha256 -days 365 -subj '/CN=HUST SSO Lab Local CA' -addext 'basicConstraints=critical,CA:TRUE,pathlen:0' -addext 'keyUsage=critical,keyCertSign,cRLSign' -keyout lab-ca.key -out lab-ca.crt
        Invoke-OpenSSL req -new -newkey rsa:2048 -noenc -sha256 -subj '/CN=idp.hust-sso.test' -keyout gateway.key -out gateway.csr
        $subjectAltNames = ($labHostnames | ForEach-Object { "DNS:$_" }) -join ','
        @"
basicConstraints=critical,CA:FALSE
keyUsage=critical,digitalSignature,keyEncipherment
extendedKeyUsage=serverAuth
subjectAltName=$subjectAltNames
"@ | Set-Content -Encoding Ascii -LiteralPath 'gateway.ext'
        Invoke-OpenSSL x509 -req -in gateway.csr -CA lab-ca.crt -CAkey lab-ca.key -CAcreateserial -out gateway.crt -days 90 -sha256 -extfile gateway.ext
        Assert-LabTlsMaterial $stage $opensslPath
        foreach ($name in $labTlsFiles) {
            [IO.File]::Move((Join-Path $stage $name), (Join-Path $tls $name))
            $published += $name
        }
    } catch {
        foreach ($name in $published) {
            [IO.File]::Move((Join-Path $tls $name), (Join-Path $stage $name))
        }
        throw
    } finally {
        Pop-Location
        foreach ($name in ($labTlsFiles + @('gateway.csr', 'gateway.ext', 'lab-ca.srl'))) {
            $generatedFile = Join-Path $stage $name
            if (Test-Path -LiteralPath $generatedFile -PathType Leaf) {
                Remove-Item -LiteralPath $generatedFile
            }
        }
        [IO.Directory]::Delete($stage)
    }
}
Assert-LabTlsMaterial $tls $opensslPath

if ($PrepareRotation) {
    Write-Output 'Protected replacement TLS set is ready in secrets/tls-next. Active TLS and .env were not changed.'
    return
}

Initialize-LabEnvironment $envFile (Join-Path $root '.env.example')

Write-Output 'Local .env and TLS files are ready. No system trust or hosts settings were changed.'
