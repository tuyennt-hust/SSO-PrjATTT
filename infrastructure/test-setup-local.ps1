[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'setup-local-support.ps1')

$root = Split-Path -Parent $PSScriptRoot
$fixture = Join-Path ([IO.Path]::GetTempPath()) ('hust-sso-setup-test-' + [guid]::NewGuid().ToString('N'))
New-PrivateTlsDirectory $fixture
$envPath = Join-Path $fixture '.env'
$template = Join-Path $fixture '.env.example'
$mockLines = @($labRequiredVariables | ForEach-Object { "$_=synthetic-value" })

function Assert-Rejected([scriptblock]$action, [string]$expectedMessage) {
    try { & $action } catch {
        if ($_.Exception.Message -like $expectedMessage) { return }
        throw
    }
    throw 'Expected the fixture to be rejected.'
}

function Assert-NoEnvStaging {
    if (@(Get-ChildItem -LiteralPath $fixture -Force -Filter '.env.*.tmp').Count) {
        throw 'An environment staging file leaked.'
    }
}

try {
    [IO.File]::WriteAllLines($template, @($labRequiredVariables | ForEach-Object { "$_=" }))
    Initialize-LabEnvironment $envPath $template
    $validHash = (Get-FileHash -LiteralPath $envPath).Hash
    Initialize-LabEnvironment $envPath $template
    if ((Get-FileHash -LiteralPath $envPath).Hash -cne $validHash) { throw 'Rerun changed the environment.' }
    'PASS new protected environment and byte-identical rerun'

    [IO.File]::WriteAllLines($envPath, $mockLines[0..($mockLines.Count - 2)])
    $invalidHash = (Get-FileHash -LiteralPath $envPath).Hash
    Assert-Rejected { Initialize-LabEnvironment $envPath $template } '*required variable*'
    if ((Get-FileHash -LiteralPath $envPath).Hash -cne $invalidHash) { throw 'Existing partial file changed.' }
    [IO.File]::WriteAllLines($envPath, $mockLines + @('invalid fixture line'))
    Assert-Rejected { Initialize-LabEnvironment $envPath $template } '*malformed assignment*'
    [IO.File]::WriteAllLines($envPath, @('LAB_DB_PASSWORD=${HUST_SSO_TEST_UNDEFINED}') + $mockLines[1..($mockLines.Count - 1)])
    Assert-Rejected { Initialize-LabEnvironment $envPath $template } '*must be literal*'
    [IO.File]::WriteAllLines($envPath, @('LAB_DB_PASSWORD=''${HUST_SSO_TEST_UNDEFINED}''') + $mockLines[1..($mockLines.Count - 1)])
    Initialize-LabEnvironment $envPath $template
    'PASS missing variable, invalid existing file, literal credentials and preservation'

    [IO.File]::WriteAllLines($envPath, $mockLines)
    $acl = Get-Acl -LiteralPath $envPath
    $broad = [Security.Principal.SecurityIdentifier]::new('S-1-1-0')
    $acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($broad, 'Read', 'Allow'))
    [IO.File]::SetAccessControl($envPath, $acl)
    $wideHash = (Get-FileHash -LiteralPath $envPath).Hash
    Assert-Rejected { Initialize-LabEnvironment $envPath $template } '*unsafe ACL*'
    if ((Get-FileHash -LiteralPath $envPath).Hash -cne $wideHash) { throw 'Existing broad file changed.' }
    [IO.File]::Delete($envPath)
    'PASS broad ACL rejected'

    Assert-Rejected {
        Write-ProtectedLabEnvironment $envPath {
            param($writer)
            $writer.WriteLine($mockLines[0])
            throw 'simulated interruption'
        }
    } '*simulated interruption*'
    if (Test-Path -LiteralPath $envPath) { throw 'An interrupted write was published.' }
    Assert-NoEnvStaging
    Assert-Rejected {
        Write-ProtectedLabEnvironment $envPath {
            param($writer)
            foreach ($line in $mockLines) { $writer.WriteLine($line) }
            [IO.File]::WriteAllText($envPath, 'destination-sentinel')
        }
    } '*destination already exists*'
    if ([IO.File]::ReadAllText($envPath) -cne 'destination-sentinel') { throw 'Existing target was overwritten.' }
    Assert-NoEnvStaging
    'PASS interrupted write, target collision and staging cleanup'

    $tls = Join-Path $fixture 'tls'
    New-PrivateTlsDirectory $tls
    $publicCa = Join-Path $root 'secrets/tls/lab-ca.crt'
    $publicLeaf = Join-Path $root 'secrets/tls/gateway.crt'
    $key = Join-Path $tls 'lab-ca.key'
    $openssl = Get-LabOpenSSL
    Assert-Rejected { Assert-LabTlsMaterial $tls $openssl } '*missing regular TLS file*'
    [IO.File]::Copy($publicCa, (Join-Path $tls 'lab-ca.crt'))
    [IO.File]::Copy($publicLeaf, (Join-Path $tls 'gateway.crt'))
    $ErrorActionPreference = 'Continue'
    $null = & $openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out $key 2>$null
    $keyExit = $LASTEXITCODE
    $ErrorActionPreference = 'Stop'
    if ($keyExit -ne 0) { throw 'Could not generate an unrelated synthetic test key.' }
    [IO.File]::Copy($key, (Join-Path $tls 'gateway.key'))
    Assert-Rejected { Assert-LabTlsMaterial $tls $openssl } '*key does not match*'
    Assert-Rejected { $null = Get-LabMatchedPublicKey $publicLeaf $key $openssl } '*key does not match*'
    'PASS TLS missing file and both certificate/key mismatch checks'

    $syntheticCertificate = Join-Path $tls 'lab-ca.crt'
    $ErrorActionPreference = 'Continue'
    $null = & $openssl req -x509 -new -key $key -days 1 -subj '/CN=synthetic-fixture' -addext 'basicConstraints=critical,CA:FALSE' -out $syntheticCertificate 2>$null
    $certExit = $LASTEXITCODE
    $ErrorActionPreference = 'Stop'
    if ($certExit -ne 0) { throw 'Could not generate a synthetic leaf certificate.' }
    [IO.File]::Copy($syntheticCertificate, (Join-Path $tls 'gateway.crt'), $true)
    Assert-Rejected { Assert-LabTlsMaterial $tls $openssl } '*must use separate keys*'
    'PASS reused signing and gateway key rejected'
} finally {
    # This directory was created by this test with a fresh name and a private ACL.
    $resolved = (Resolve-Path -LiteralPath $fixture).ProviderPath
    $tempRoot = [IO.Path]::GetFullPath([IO.Path]::GetTempPath()).TrimEnd('\')
    if ((Split-Path -Parent $resolved) -ieq $tempRoot -and
        (Split-Path -Leaf $resolved) -match '^hust-sso-setup-test-[0-9a-f]{32}$') {
        Remove-Item -LiteralPath $resolved -Recurse -Force
    }
}
