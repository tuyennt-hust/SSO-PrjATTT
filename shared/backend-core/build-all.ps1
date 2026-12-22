# Run from a disposable checkout. npm ci replaces node_modules in each module.
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path "$PSScriptRoot/../..").Path
$mvn = (Get-Command mvn.cmd -ErrorAction SilentlyContinue).Source
if (!$mvn) {
    $mvn = Get-ChildItem "$HOME/.m2/wrapper/dists/apache-maven-*/*/bin/mvn.cmd" -ErrorAction SilentlyContinue |
        Sort-Object FullName | Select-Object -Last 1 -ExpandProperty FullName
}
if (!$mvn) { throw 'Install Maven 3.9.x and set JAVA_HOME to JDK 21.' }

function Invoke-ModuleBuild($tool,[string[]]$options) {
    & $tool @options
    if ($LASTEXITCODE) { throw "$tool failed in $PWD (exit $LASTEXITCODE)." }
}

$apps = 'student-portal','elearning','digital-library'
foreach ($module in @('shared/frontend-components') + @($apps | ForEach-Object { "applications/$_/frontend" })) {
    Push-Location "$root/$module"
    try {
        Invoke-ModuleBuild npm.cmd @('ci','--no-audit')
        if ($module -eq 'shared/frontend-components') {
            foreach ($task in 'typecheck','lint','test') {
                Invoke-ModuleBuild npm.cmd @('run',$task)
            }
        }
        Invoke-ModuleBuild npm.cmd @('run','build')
    } finally { Pop-Location }
}
Invoke-ModuleBuild $mvn @('-B','-ntp','-f',"$root/shared/backend-core/pom.xml",'clean','install')
foreach ($app in $apps) {
    Invoke-ModuleBuild $mvn @('-B','-ntp','-f',"$root/applications/$app/backend/pom.xml",'clean','package')
}
