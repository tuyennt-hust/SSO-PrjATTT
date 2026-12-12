<#
.SYNOPSIS
  Build pipeline for HUST SSO Lab TV2:
  1. Build @hust-sso/ui shared frontend library
  2. Build 3 standalone RP frontends (student-portal, elearning, digital-library)
  3. Install shared/backend-core into local Maven repo
  4. Test & package all 3 Spring Boot 4.1.3 BFF JARs (copying each ../frontend/dist into static/)
#>
$ErrorActionPreference = 'Stop'
$root = Resolve-Path (Join-Path $PSScriptRoot '..\..')

if (-not $env:JAVA_HOME -and (Test-Path 'D:\Program Files\Java\jdk-25.0.2')) {
  $env:JAVA_HOME = 'D:\Program Files\Java\jdk-25.0.2'
}

$mvn = Get-Command mvn -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source
if (-not $mvn) {
  $wrapperMvn = Get-ChildItem "$env:USERPROFILE\.m2\wrapper\dists\apache-maven-*\*\bin\mvn.cmd" -ErrorAction SilentlyContinue |
    Select-Object -First 1 -ExpandProperty FullName
  if (-not $wrapperMvn) {
    throw 'Maven not found on PATH or in ~/.m2/wrapper/dists.'
  }
  $mvn = $wrapperMvn
}

Write-Host '=== 1. Build @hust-sso/ui ==='
npm.cmd --prefix "$root\shared\frontend-components" run typecheck
npm.cmd --prefix "$root\shared\frontend-components" run lint
npm.cmd --prefix "$root\shared\frontend-components" test
npm.cmd --prefix "$root\shared\frontend-components" run build

foreach ($rp in @('student-portal', 'elearning', 'digital-library')) {
  Write-Host "=== 2. Build frontend: $rp ==="
  npm.cmd --prefix "$root\applications\$rp\frontend" run build
}

Write-Host '=== 3. Build & install shared/backend-core ==='
& $mvn -f "$root\shared\backend-core\pom.xml" clean install

foreach ($rp in @('student-portal', 'elearning', 'digital-library')) {
  Write-Host "=== 4. Test & package BFF: $rp ==="
  & $mvn -f "$root\applications\$rp\backend\pom.xml" clean test package
}
