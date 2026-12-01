param(
  [string]$DeploymentUrl = "https://agent-fence-codex-7weu08ap5-chethiyas-projects-e1e17180.vercel.app",
  [int]$TimeoutSeconds = 25
)

$ErrorActionPreference = "Stop"

if (-not (Get-Command vercel -ErrorAction SilentlyContinue)) {
  throw "Vercel CLI is not installed. Install it, then authenticate with 'vercel login'."
}

if (-not [Uri]::IsWellFormedUriString($DeploymentUrl, [UriKind]::Absolute)) {
  throw "DeploymentUrl must be an absolute URL."
}

$baseUrl = $DeploymentUrl.TrimEnd("/")

function Test-DeploymentEndpoint {
  param(
    [string]$Name,
    [string]$Url,
    [bool]$CheckDatabaseHealth = $false
  )

  Write-Host "`nChecking $Name ($Url)"
  $output = & vercel curl $Url -- --silent --show-error --max-time $TimeoutSeconds --write-out "`nHTTP_STATUS=%{http_code}`n" 2>&1
  $exitCode = $LASTEXITCODE
  $response = $output | Out-String
  Write-Host $response

  if ($exitCode -ne 0) {
    Write-Host "FAILED: vercel curl exited with code $exitCode."
    return $false
  }

  $status = [regex]::Match($response, "HTTP_STATUS=(\d{3})")
  if (-not $status.Success -or $status.Groups[1].Value -ne "200") {
    Write-Host "FAILED: expected HTTP 200."
    return $false
  }

  if ($CheckDatabaseHealth) {
    $compactResponse = $response -replace "\s", ""
    if (-not $compactResponse.Contains('"status":"ok"') -or -not $compactResponse.Contains('"database":"ok"')) {
      Write-Host "FAILED: the health response did not confirm database: ok."
      return $false
    }
  }

  Write-Host "PASSED."
  return $true
}

$homepageOk = Test-DeploymentEndpoint -Name "homepage" -Url "$baseUrl/"
$healthOk = Test-DeploymentEndpoint -Name "database health" -Url "$baseUrl/api/health" -CheckDatabaseHealth $true

if (-not $homepageOk -or -not $healthOk) {
  exit 1
}

Write-Host "`nDeployment and database health checks passed."
