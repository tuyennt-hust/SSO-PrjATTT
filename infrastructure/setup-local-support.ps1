$labOperator = [Security.Principal.WindowsIdentity]::GetCurrent().User
$labSystem = [Security.Principal.SecurityIdentifier]::new('S-1-5-18')
$labRequiredVariables = @(
    'LAB_DB_PASSWORD', 'LAB_ADMIN_PASSWORD', 'LAB_STUDENT_CLIENT_SECRET',
    'LAB_ELEARNING_CLIENT_SECRET', 'LAB_LIBRARY_CLIENT_SECRET', 'LAB_STUDENT_PASSWORD',
    'LAB_TEACHER_PASSWORD', 'LAB_APP_ADMIN_PASSWORD'
)
$labHostnames = @('idp', 'student', 'elearning', 'library', 'visualizer') | ForEach-Object { "$_.hust-sso.test" }
$labTlsFiles = @('lab-ca.key', 'lab-ca.crt', 'gateway.key', 'gateway.crt')

function Get-LabOpenSSL {
    $command = Get-Command openssl.exe -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($command) { return $command.Source }
    $gitBin = Split-Path -Parent (Get-Command git.exe -CommandType Application).Source
    $path = Join-Path (Split-Path -Parent $gitBin) 'usr\bin\openssl.exe'
    if (-not (Test-Path -LiteralPath $path -PathType Leaf)) {
        throw 'OpenSSL was not found. Use the bundled OpenSSL from Git for Windows or put openssl.exe on PATH.'
    }
    return $path
}

function Set-LabPrivateAcl($acl, [Security.AccessControl.InheritanceFlags]$inheritance) {
    $acl.SetOwner($labOperator)
    $acl.SetAccessRuleProtection($true, $false)
    foreach ($principal in @($labOperator, $labSystem)) {
        $acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new(
            $principal, 'FullControl', $inheritance, 'None', 'Allow'))
    }
}

function Assert-LabPrivatePath([string]$path, [switch]$RequireProtectedAcl) {
    $item = Get-Item -LiteralPath $path -Force
    if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) {
        throw 'A private lab path must not be a link or junction.'
    }
    $acl = Get-Acl -LiteralPath $path
    $rules = @($acl.GetAccessRules($true, $true, [Security.Principal.SecurityIdentifier]))
    $invalidRules = @($rules | Where-Object {
        $_.AccessControlType -ne 'Allow' -or
        $_.IdentityReference -notin @($labOperator, $labSystem) -or
        $_.FileSystemRights -ne 'FullControl' -or
        ($RequireProtectedAcl -and $_.IsInherited)
    })
    if ($acl.GetOwner([Security.Principal.SecurityIdentifier]) -ne $labOperator -or
        $rules.Count -ne 2 -or @($rules.IdentityReference.Value | Sort-Object -Unique).Count -ne 2 -or
        $invalidRules.Count -gt 0 -or ($RequireProtectedAcl -and -not $acl.AreAccessRulesProtected)) {
        throw "Lab path has an unsafe ACL or owner: $($item.Name)."
    }
}

function New-PrivateTlsDirectory([string]$path) {
    $acl = [Security.AccessControl.DirectorySecurity]::new()
    Set-LabPrivateAcl $acl 'ContainerInherit,ObjectInherit'
    [IO.Directory]::CreateDirectory($path, $acl) | Out-Null
    Assert-LabPrivatePath $path -RequireProtectedAcl
}

function Assert-LabEnvironmentValues([string]$path) {
    $seen = [Collections.Generic.Dictionary[string,bool]]::new([StringComparer]::Ordinal)
    foreach ($line in Get-Content -Encoding UTF8 -LiteralPath $path) {
        if ($line -match '^\s*(?:#.*)?$') { continue }
        $match = [regex]::Match($line, '^\s*(?:export\s+)?(?<name>[A-Za-z_][A-Za-z0-9_]*)\s*=(?<value>.*)$')
        if (-not $match.Success) { throw 'The local .env contains a malformed assignment.' }
        $name = $match.Groups['name'].Value
        if ($seen.ContainsKey($name)) { throw 'The local .env contains a duplicate assignment.' }
        $value = $match.Groups['value'].Value.Trim()
        $singleQuoted = $value.StartsWith("'")
        if ($value -match '^["'']') {
            $quoted = [regex]::Match($value, '^(?<quote>["''])(?<value>(?:\\.|(?!\k<quote>).)*)\k<quote>\s*(?:#.*)?$')
            if (-not $quoted.Success) { throw 'The local .env contains a malformed assignment.' }
            $value = $quoted.Groups['value'].Value
        } else {
            $value = ($value -split '\s+#', 2)[0]
            if ($match.Groups['value'].Value -match '^\s+#') { $value = '' }
        }
        if ($name -cin $labRequiredVariables -and -not $singleQuoted -and $value.Contains('$')) {
            throw "A required credential must be literal: $name. Use single quotes for a literal dollar sign."
        }
        $seen[$name] = -not [string]::IsNullOrWhiteSpace($value)
    }
    foreach ($name in $labRequiredVariables) {
        if (-not $seen.ContainsKey($name) -or -not $seen[$name]) {
            throw "The local .env is missing a required variable or value: $name."
        }
    }
}

function Write-ProtectedLabEnvironment([string]$path, [scriptblock]$writeContent) {
    $stage = $path + '.' + [Guid]::NewGuid().ToString('N') + '.tmp'
    $created = $false
    $acl = [Security.AccessControl.FileSecurity]::new()
    Set-LabPrivateAcl $acl 'None'
    try {
        $stream = [IO.FileStream]::new($stage, [IO.FileMode]::CreateNew,
            [Security.AccessControl.FileSystemRights]::Write, [IO.FileShare]::None, 4096,
            [IO.FileOptions]::None, $acl)
        $created = $true
        try {
            $writer = [IO.StreamWriter]::new($stream, [Text.UTF8Encoding]::new($false), 4096, $true)
            try { & $writeContent $writer } finally { $writer.Dispose() }
            $stream.Flush($true)
        } finally { $stream.Dispose() }
        Assert-LabPrivatePath $stage -RequireProtectedAcl
        Assert-LabEnvironmentValues $stage
        try {
            [IO.File]::Move($stage, $path)
            $created = $false
        } catch [IO.IOException] {
            if (Test-Path -LiteralPath $path) { throw 'The .env destination already exists. The existing file was preserved.' }
            throw
        }
    } finally {
        if ($created) { [IO.File]::Delete($stage) }
    }
}

function Initialize-LabEnvironment([string]$path, [string]$template) {
    if (-not (Test-Path -LiteralPath $path)) {
        $lines = Get-Content -Encoding UTF8 -LiteralPath $template
        $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
        try {
            Write-ProtectedLabEnvironment $path {
                param($writer)
                foreach ($line in $lines) {
                    if ($line -match '^(LAB_[A-Z_]+)=$' -and $Matches[1] -in $labRequiredVariables) {
                        $name = $Matches[1]
                        $bytes = New-Object byte[] 32
                        try {
                            $rng.GetBytes($bytes)
                            $writer.WriteLine("$name=$([BitConverter]::ToString($bytes).Replace('-', '').ToLowerInvariant())")
                        } finally { [Array]::Clear($bytes, 0, $bytes.Length) }
                    } else {
                        $writer.WriteLine($line)
                    }
                }
            }
        } finally { $rng.Dispose() }
    }
    if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { throw 'The .env destination is not a regular file.' }
    Assert-LabPrivatePath $path -RequireProtectedAcl
    Assert-LabEnvironmentValues $path
}

function Get-LabMatchedPublicKey([string]$certificate, [string]$key, [string]$openssl) {
    $certificatePublicKey = (& $openssl x509 -in $certificate -noout -pubkey) -join ''
    if ($LASTEXITCODE -ne 0 -or -not $certificatePublicKey) { throw 'Could not read the TLS certificate public key.' }
    $privatePublicKey = (& $openssl pkey -in $key -passin pass: -pubout) -join ''
    if ($LASTEXITCODE -ne 0 -or $certificatePublicKey -cne $privatePublicKey) {
        throw "TLS key does not match its certificate: $(Split-Path -Leaf $certificate)."
    }
    return $certificatePublicKey
}

function Assert-LabTlsMaterial([string]$directory, [string]$openssl) {
    Assert-LabPrivatePath $directory -RequireProtectedAcl
    foreach ($name in $labTlsFiles) {
        $path = Join-Path $directory $name
        if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { throw "Missing regular TLS file: $name." }
        Assert-LabPrivatePath $path
    }
    $caCertificate = Join-Path $directory 'lab-ca.crt'
    $gatewayCertificate = Join-Path $directory 'gateway.crt'
    $caPublicKey = Get-LabMatchedPublicKey $caCertificate (Join-Path $directory 'lab-ca.key') $openssl
    $gatewayPublicKey = Get-LabMatchedPublicKey $gatewayCertificate (Join-Path $directory 'gateway.key') $openssl
    if ($caPublicKey -ceq $gatewayPublicKey) { throw 'The CA and gateway must use separate keys.' }
    foreach ($hostname in $labHostnames) {
        & $openssl verify -check_ss_sig -purpose sslserver -CAfile $caCertificate -verify_hostname $hostname $gatewayCertificate | Out-Null
        if ($LASTEXITCODE -ne 0) { throw "TLS verification failed for $hostname." }
    }
}
