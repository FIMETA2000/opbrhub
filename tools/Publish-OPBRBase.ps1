# Run only after Sergei approves this exact revision for the main site.
[CmdletBinding(SupportsShouldProcess)]
param(
  [Parameter(Mandatory)][ValidatePattern('^[0-9a-fA-F]{40}$')][string]$ApprovedRevision,
  [switch]$CheckOnly
)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
$origin = git remote get-url origin
if ($LASTEXITCODE -or $origin -notmatch '^(https://github\.com/|git@github\.com:)FIMETA2000/opbrhub(\.git)?$') { throw 'Unexpected repository.' }
git fetch --no-tags origin refs/heads/main:refs/remotes/origin/main refs/heads/production:refs/remotes/origin/production
if ($LASTEXITCODE) { throw 'Could not fetch mirror and production revisions.' }
$mirror = (git rev-parse refs/remotes/origin/main).Trim()
$production = (git rev-parse refs/remotes/origin/production).Trim()
if ($mirror -ne $ApprovedRevision) { throw 'The mirror changed. Verify and approve the new revision; nothing was published.' }
git merge-base --is-ancestor $production $mirror
if ($LASTEXITCODE) { throw 'Production is not an ancestor of this mirror revision.' }
$api = 'https://api.github.com/repos/FIMETA2000/opbrhub'
$headers = @{ 'User-Agent'='OPBRBase release'; 'Accept'='application/vnd.github+json' }
$builds = Invoke-RestMethod -Uri "$api/deployments?environment=github-pages&per_page=10" -Headers $headers -TimeoutSec 20
$build = $builds | Where-Object { $_.ref -eq 'main' -and $_.sha -eq $mirror } | Select-Object -First 1
if (!$build -or "$($build.id)" -notmatch '^\d+$') { throw 'The approved revision is not deployed on the mirror yet.' }
$statuses = Invoke-RestMethod -Uri "$api/deployments/$($build.id)/statuses" -Headers $headers -TimeoutSec 20
if (@($statuses)[0].state -ne 'success') { throw 'The mirror has not finished publishing this revision.' }
$rulesChanged = @(git diff --name-only $production $mirror -- firestore.rules).Count -gt 0
if ($LASTEXITCODE) { throw 'Could not check database rules.' }
$targets = if ($rulesChanged) { 'firestore:rules,hosting' } else { 'hosting' }
if ($CheckOnly) { Write-Output "Verified mirror $mirror; production stays on $production. Planned targets: $targets."; return }
if ($production -eq $mirror) { Write-Output 'This version is already recorded as published.'; return }
if (!$PSCmdlet.ShouldProcess('https://opbrbase.web.app/',"Publish approved revision $mirror")) { return }
$firebase = Get-Command firebase -ErrorAction SilentlyContinue
if ($firebase) { $command=$firebase.Source; $argsPrefix=@() }
else {
  $entry = Join-Path $env:TEMP 'opbr-firebase-deploy\node_modules\firebase-tools\lib\bin\firebase.js'
  if (!(Test-Path -LiteralPath $entry -PathType Leaf)) { throw 'Firebase CLI is not available.' }
  $command='node'; $argsPrefix=@($entry)
  if (!$env:XDG_CONFIG_HOME) { $env:XDG_CONFIG_HOME = Join-Path $env:TEMP 'opbr-firebase-deploy\config' }
}
$temp = [IO.Path]::GetFullPath($env:TEMP).TrimEnd('\')
$dir = [IO.Path]::GetFullPath((Join-Path $temp ('opbr-release-'+[guid]::NewGuid().ToString('N'))))
if (![string]::Equals([IO.Path]::GetDirectoryName($dir),$temp,[StringComparison]::OrdinalIgnoreCase)) { throw 'Invalid temporary directory.' }
$repo = (Get-Location).Path
New-Item -ItemType Directory -Path $dir | Out-Null
try {
  $tar = Join-Path $dir 'snapshot.tar'
  $snapshot = Join-Path $dir 'snapshot'
  New-Item -ItemType Directory -Path $snapshot | Out-Null
  git archive --format=tar --output=$tar $mirror
  if ($LASTEXITCODE) { throw 'Could not archive the exact approved tree.' }
  tar -xf $tar -C $snapshot
  if ($LASTEXITCODE) { throw 'Could not extract the approved tree.' }
  $stamp = @{ revision=$mirror; releasedAt=[DateTime]::UtcNow.ToString('o') } | ConvertTo-Json -Compress
  [IO.File]::WriteAllText((Join-Path $snapshot 'release-version.json'),$stamp)
  Set-Location -LiteralPath $snapshot
  & $command @argsPrefix deploy --project opbrbase --only $targets --non-interactive
  if ($LASTEXITCODE) { throw 'Firebase deploy did not finish successfully. Verify before retrying.' }
  $live = Invoke-RestMethod -Uri "https://opbrbase.web.app/release-version.json?verify=$mirror" -TimeoutSec 20
  if ($live.revision -ne $mirror) { throw 'The main site did not return the approved revision.' }
  Set-Location -LiteralPath $repo
  git push origin "$($mirror):refs/heads/production"
  if ($LASTEXITCODE) { throw 'The main site is live, but the production branch marker did not update; reconcile without redeploying.' }
  Write-Output "Released and verified $mirror at https://opbrbase.web.app/"
} finally {
  Set-Location -LiteralPath $repo
  $resolved = Resolve-Path -LiteralPath $dir -ErrorAction SilentlyContinue
  if ($resolved -and [string]::Equals($resolved.Path,$dir,[StringComparison]::OrdinalIgnoreCase) -and [IO.Path]::GetFileName($dir) -match '^opbr-release-[a-f0-9]{32}$') { Remove-Item -LiteralPath $resolved.Path -Recurse -Force }
}
