param(
  [string]$Owner = '6ks6nmzs98-max',
  [string]$Repo = 'guangdong-survey',
  [string]$Branch = 'main',
  [string]$Message = 'feat: publish Guangdong survey'
)

$ErrorActionPreference = 'Stop'
$gh = 'C:\Program Files\GitHub CLI\gh.exe'
$git = 'C:\Users\22322\.workbuddy\binaries\PortableGit\versions\1.3.0\cmd\git.exe'
$apiRoot = "https://api.github.com/repos/$Owner/$Repo"
$token = (& $gh auth token).Trim()

if (-not $token) {
  throw 'GitHub CLI is not authenticated.'
}

$headers = @{
  Authorization = "Bearer $token"
  Accept = 'application/vnd.github+json'
  'X-GitHub-Api-Version' = '2022-11-28'
  'User-Agent' = 'guangdong-survey-publisher'
}

function Invoke-GitHubApi {
  param(
    [string]$Method,
    [string]$Uri,
    [object]$Body
  )

  $params = @{
    Method = $Method
    Uri = $Uri
    Headers = $headers
  }

  if ($null -ne $Body) {
    $params.ContentType = 'application/json; charset=utf-8'
    $params.Body = $Body | ConvertTo-Json -Depth 20 -Compress
  }

  Invoke-RestMethod @params
}

$parentSha = $null
try {
  $ref = Invoke-GitHubApi -Method GET -Uri "$apiRoot/git/ref/heads/$Branch"
  $parentSha = $ref.object.sha
} catch {
  $statusCode = $_.Exception.Response.StatusCode.value__
  if ($statusCode -notin @(404, 409)) {
    throw
  }
}

$entries = @()
$trackedFiles = & $git ls-files

foreach ($relativePath in $trackedFiles) {
  if (-not (Test-Path -LiteralPath $relativePath)) {
    throw "Tracked file is missing: $relativePath"
  }

  $bytes = [IO.File]::ReadAllBytes((Resolve-Path -LiteralPath $relativePath))
  $blob = Invoke-GitHubApi -Method POST -Uri "$apiRoot/git/blobs" -Body @{
    content = [Convert]::ToBase64String($bytes)
    encoding = 'base64'
  }

  $entries += @{
    path = $relativePath.Replace('\', '/')
    mode = '100644'
    type = 'blob'
    sha = $blob.sha
  }

  Write-Host "Uploaded $relativePath"
}

$tree = Invoke-GitHubApi -Method POST -Uri "$apiRoot/git/trees" -Body @{
  tree = $entries
}

$commitBody = @{
  message = $Message
  tree = $tree.sha
  parents = @()
}
if ($parentSha) {
  $commitBody.parents = @($parentSha)
}

$commit = Invoke-GitHubApi -Method POST -Uri "$apiRoot/git/commits" -Body $commitBody

$refBody = @{
  sha = $commit.sha
  force = $true
}

try {
  Invoke-GitHubApi -Method PATCH -Uri "$apiRoot/git/refs/heads/$Branch" -Body $refBody | Out-Null
} catch {
  if ($_.Exception.Response.StatusCode.value__ -eq 404) {
    Invoke-GitHubApi -Method POST -Uri "$apiRoot/git/refs" -Body @{
      ref = "refs/heads/$Branch"
      sha = $commit.sha
    } | Out-Null
  } else {
    throw
  }
}

Write-Host "Published commit $($commit.sha) to $Owner/$Repo#$Branch"
