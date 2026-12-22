[CmdletBinding()]
param(
    [Parameter(Position=0)]
    [ValidateSet('Start','Stop','Restart','Status','Doctor','Build')]
    [string]$Action='Status',
    [ValidateRange(10,900)][int]$Timeout=300,
    [ValidateRange(1,65535)][int]$GatewayPort=443
)
$ErrorActionPreference='Stop'
Push-Location -LiteralPath $PSScriptRoot
$infra=@('compose','--env-file','.env','-f','docker-compose.yml')
$apps=@('compose','--env-file','.env','-f','applications/docker-compose.apps.yml')
$services=@('postgres','keycloak','gateway')
$rps=@('student-portal','elearning','digital-library')
$stamp='local-data/build.sha256'

function Invoke-LabCommand($program,[string[]]$arguments,$hint) {
    $ErrorActionPreference='Continue'
    $result=& $program @arguments 2>$null
    if ($LASTEXITCODE) { throw $hint }
    return $result
}
function Invoke-LabCompose($project,[string[]]$options) {
    Invoke-LabCommand docker ($project+$options) "Compose $($options[0]) failed ($($project[-1])). Check Docker, .env, mounts and service health."
}
function Get-LabState($project,$names) {
    Invoke-LabCompose $project (@('ps','-a','--format','{{.Service}} {{.State}} {{.Health}}')+$names)
}
function Stop-LabServices {
    Invoke-LabCompose $apps (@('stop')+$rps) | Out-Null
    Invoke-LabCompose $infra (@('stop')+$services) | Out-Null
}
function Test-LabEndpoint($url,$expected) {
    $deadline=[DateTime]::UtcNow.AddSeconds($Timeout)
    do {
        $remaining=[Math]::Max(1,[int]($deadline-[DateTime]::UtcNow).TotalSeconds)
        $limit=[Math]::Min(8,$remaining)
        $code=Invoke-LabCommand curl.exe @('-s','--cacert','secrets/tls/lab-ca.crt','--ssl-revoke-best-effort','--noproxy','*','--connect-to',":443:127.0.0.1:$GatewayPort",'--max-time',"$limit",'-o','NUL','-w','%{http_code}',$url) "Check DNS, CA trust and HTTPS for $url"
        if ($code -notin '502','503','504' -or $Action -eq 'Doctor') { break }
        Start-Sleep -Seconds 1
    } while ([DateTime]::UtcNow -lt $deadline)
    if ($code -ne $expected) { throw "$url returned $code (expected $expected). Check gateway and mounts." }
    Write-Host "$code $url"
}
function Get-LabImageId($name) {
    $image=Invoke-LabCompose $apps @('config','--images',$name)
    if (!$image -or @($image).Count -ne 1) { throw "Expected one Compose image for $name." }
    Invoke-LabCommand docker @('image','inspect','--format','{{.Id}}',$image) "Missing $name image. Run Build."
}
function Get-LabFingerprint {
    $list=@('-c','core.quotepath=false','ls-files','--cached','--others','--exclude-standard','--','applications','shared','visualizer','.dockerignore','docker-compose.yml','infrastructure/nginx','identity-provider/themes','identity-provider/realm')
    if (Test-Path -LiteralPath (Join-Path $PSScriptRoot '.git')) {
        $paths=@(Invoke-LabCommand git $list 'Check Git checkout.')
    } else {
        # ZIP extraction: read project ignore rules without touching a parent checkout.
        $tempGit=Join-Path ([IO.Path]::GetTempPath()) ([guid]::NewGuid().ToString())
        New-Item -ItemType Directory -Path $tempGit | Out-Null
        try {
            Invoke-LabCommand git @('init','--quiet','--bare',$tempGit) 'Check Git and TEMP permissions.' | Out-Null
            $options=@("--git-dir=$tempGit","--work-tree=$PSScriptRoot")
            $paths=@(Invoke-LabCommand git ($options+$list) 'Cannot enumerate ZIP sources.')
        } finally {
            Remove-Item -LiteralPath $tempGit -Recurse -Force
        }
    }
    $paths+=@(Get-ChildItem visualizer/dist -File -Recurse | ForEach-Object { Resolve-Path $_.FullName -Relative })
    foreach ($path in $paths | Sort-Object -Unique) {
        if ($path -notmatch '\.(md|ps1)$') { "$path $((Get-FileHash -LiteralPath $path).Hash)" }
    }
    foreach ($rp in $rps) {
        Get-LabImageId $rp
    }
}
function Assert-LabContainers {
    foreach ($project in $infra,$apps) {
        $names=if ($project[-1] -eq 'docker-compose.yml') { $services } else { $rps }
        $hashes=Invoke-LabCompose $project (@('config','--hash','*')+$names)
        foreach ($name in $names) {
            $id=Invoke-LabCompose $project @('ps','-a','-q',$name)
            if (!$id) { continue }
            $labels=Invoke-LabCommand docker @('inspect','--format','{{json .Config.Labels}}',$id) "Check $name labels."
            $hash=($labels | ConvertFrom-Json).'com.docker.compose.config-hash'
            if ("$name $hash" -notin $hashes) {
                throw "Compose configuration differs for $name. Check overrides and mounts before manual reconciliation."
            }
            if ($name -in $rps) {
                $running=Invoke-LabCommand docker @('inspect','--format','{{.Image}}',$id) "Check $name container."
                $built=Get-LabImageId $name
                if ($running -ne $built) { throw "Old $name container. Review mounts before replacing this BFF." }
            }
        }
    }
}
function Build-LabBundles {
    foreach ($folder in 'shared/frontend-components','visualizer') {
        Invoke-LabCommand npm.cmd @('--prefix',$folder,'ci','--no-audit') "npm ci failed in $folder. Check registry and lockfile." | Out-Null
    }
    # Visualizer prebuild rebuilds the linked shared UI before Vite resolves it.
    Invoke-LabCommand npm.cmd @('--prefix','visualizer','run','build','--ignore-scripts=false') 'Check TypeScript and Vite in shared UI and Visualizer.' | Out-Null
    Invoke-LabCompose $apps @('build') | Out-Null
    New-Item -ItemType Directory -Force local-data | Out-Null
    Get-LabFingerprint | Set-Content $stamp -Encoding UTF8
}
try {
    . ./infrastructure/setup-local-support.ps1
    $envPath=Join-Path $PSScriptRoot '.env'
    if (!(Test-Path -LiteralPath $envPath -PathType Leaf)) { throw 'Missing .env. See README for setup-local and audit preparation.' }
    if ($env:COMPOSE_PROJECT_NAME -or (Select-String -Quiet -LiteralPath $envPath -Pattern '^\s*(export\s+)?COMPOSE_PROJECT_NAME\s*=')) {
        throw 'Use the project names declared in Compose.'
    }
    $labRequiredVariables+='LAB_AUDIT_READER_SECRET'
    foreach ($key in $labRequiredVariables) {
        if (Test-Path "Env:$key") { throw "Remove the process override for $key and use .env." }
    }
    foreach ($tool in 'docker','curl.exe','git') {
        if (!(Get-Command $tool -ErrorAction SilentlyContinue)) { throw "Install $tool and check PATH." }
    }
    Invoke-LabCommand docker @('info','--format','{{.ServerVersion}}') 'Start Docker Desktop (Linux containers).' | Out-Null
    foreach ($project in $infra,$apps) { Invoke-LabCompose $project @('config','--quiet') | Out-Null }
    if ($Action -eq 'Stop') { Stop-LabServices; return }
    $state=@(Get-LabState $infra $services) + @(Get-LabState $apps $rps)
    $state | ForEach-Object { Write-Host $_ }
    foreach ($site in $labHostnames) { Write-Host "https://$site" }
    if ($Action -eq 'Status') {
        if (!$state) { Write-Host 'No lab containers.' }
        return
    }
    Assert-LabPrivatePath $envPath -RequireProtectedAcl
    Assert-LabEnvironmentValues $envPath
    $external=$env:LAB_VISUALIZER_DIST -or $env:LAB_CA_CERT_PATH -or $env:LAB_EDGE_NETWORK -or
        (Select-String -Quiet -LiteralPath $envPath -Pattern '^\s*(export\s+)?(LAB_VISUALIZER_DIST|LAB_CA_CERT_PATH|LAB_EDGE_NETWORK)\s*=')
    if ($external -and $Action -ne 'Doctor') { throw 'Use default integrated mounts for Build, Start and Restart.' }
    Assert-LabTlsMaterial (Join-Path $PSScriptRoot 'secrets/tls') (Get-LabOpenSSL)
    foreach ($site in $labHostnames) {
        $addresses=[Net.Dns]::GetHostAddresses($site)
        if (!$addresses -or ($addresses | Where-Object { $_.ToString() -ne '127.0.0.1' })) { throw "Check hosts for $site" }
    }
    if ($Action -eq 'Build') {
        if ($state -match ' running| restarting| paused') { throw 'Use a separate build environment or Stop before Build.' }
        foreach ($tool in 'node','npm.cmd') {
            if (!(Get-Command $tool -ErrorAction SilentlyContinue)) { throw 'Install Node 24 with npm.' }
        }
        Build-LabBundles
        Write-Host 'Build OK'
        return
    }
    $fresh=!$external -and (Test-Path visualizer/dist/index.html) -and (Test-Path $stamp) -and
        !(Compare-Object (Get-Content $stamp) @(Get-LabFingerprint) -CaseSensitive)
    if (!$fresh) {
        Write-Warning 'Build missing, external or stale. Verify mounts and run Build in an integrated checkout.'
        if ($Action -ne 'Doctor') { throw 'Start cancelled before service changes.' }
    }
    if ($fresh) { Assert-LabContainers }
    if ($Action -eq 'Restart') { Stop-LabServices }
    $wait=@('up','-d','--no-build','--no-recreate','--wait','--wait-timeout',"$Timeout")
    if ($Action -ne 'Doctor') { Invoke-LabCompose $infra ($wait+$services) | Out-Null }
    if ($Action -ne 'Doctor' -or ($state -match '^gateway running')) {
        $bound=Invoke-LabCompose $infra @('port','gateway','443')
        if ($bound -ne "127.0.0.1:$GatewayPort") { throw 'Gateway port differs from the expected loopback binding.' }
        Invoke-LabCompose $infra @('exec','-T','gateway','nginx','-t') | Out-Null
        Test-LabEndpoint 'https://idp.hust-sso.test/realms/hust-sso-lab/.well-known/openid-configuration' 200
        if ($Action -ne 'Doctor') { Invoke-LabCompose $apps ($wait+$rps) | Out-Null }
        Test-LabEndpoint 'https://visualizer.hust-sso.test/' 200
        foreach ($site in 'student','elearning','library') {
            Test-LabEndpoint "https://$site.hust-sso.test/api/session" 401
            Test-LabEndpoint "https://$site.hust-sso.test/login" 302
        }
    }
    if (!$fresh) { throw 'Runtime provenance unverified.' }
    if ($Action -eq 'Doctor' -and $state.Count -eq 0) {
        Write-Host 'Offline configuration OK. Runtime probes NOT RUN.'
        return
    }
    if ($Action -eq 'Doctor' -and @($state -match ' running healthy$').Count -ne 6) {
        throw 'Expected six healthy services. Check Status.'
    }
    Write-Host "$Action OK"
} finally { Pop-Location }
