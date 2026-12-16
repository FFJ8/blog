param([switch]$CheckOnly)
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
$cf = Join-Path $env:APPDATA 'npm\cf.cmd'
if (!(Test-Path -LiteralPath $cf)) { $cf = (Get-Command cf.cmd -ErrorAction Stop).Source }
if ($env:HTTPS_PROXY) { $env:NODE_USE_ENV_PROXY = '1' }
if ($CheckOnly) {
    Write-Host "Cloudflare CLI: $cf (profile: default)"
    & $cf d1 query --profile default f4183f42-4167-496b-84e9-47eb6b961d52 --sql 'SELECT 1' | Out-Null
    if ($LASTEXITCODE) { throw 'Connection failed. Check your proxy and run cf.cmd auth login --no-device' }
    Write-Host 'Cloudflare D1 connection OK. No files uploaded.'
    exit 0
}
$map = @{}
if (Test-Path 'src/media.json') {
    $old = Get-Content src/media.json -Raw -Encoding utf8 | ConvertFrom-Json
    foreach ($p in $old.PSObject.Properties) { $map[$p.Name] = $p.Value }
}
$types = @{'.webp'='image/webp';'.avif'='image/avif';'.jpg'='image/jpeg';'.jpeg'='image/jpeg';'.png'='image/png';'.gif'='image/gif'}
$root = (Resolve-Path images).Path
foreach ($file in Get-ChildItem images -File -Recurse) {
    $ext = $file.Extension.ToLowerInvariant()
    if (!$types.ContainsKey($ext)) { continue }
    $name = '/images/' + $file.FullName.Substring($root.Length+1).Replace('\','/')
    $hash = [Security.Cryptography.SHA256]::Create()
    $stream = $file.OpenRead()
    try { $key = [BitConverter]::ToString($hash.ComputeHash($stream)).Replace("-","").ToLowerInvariant() + $ext }
    finally { $hash.Dispose(); $stream.Dispose() }
    if ($map[$name] -ceq $key) { continue }
    if ($map.Values -cnotcontains $key) {
        $sql = "INSERT INTO usage(month,writes) VALUES(strftime('%Y-%m','now'),1) ON CONFLICT(month) DO UPDATE SET writes=writes+1; UPDATE storage SET bytes=bytes+$($file.Length) WHERE id=1"
        & $cf d1 query --profile default f4183f42-4167-496b-84e9-47eb6b961d52 --sql $sql | Out-Null
        if ($LASTEXITCODE) { throw 'Usage counter failed' }
        & $cf r2 objects put --profile default $key --bucket-name jjyxw-media --file $file.FullName --content-type $types[$ext] | Out-Null
        if ($LASTEXITCODE) { throw 'Upload failed' }
    }
    $map[$name] = $key
    [IO.File]::WriteAllText((Join-Path $PWD 'src/media.json'), ($map | ConvertTo-Json))
    Write-Host "$name -> https://jjyxw.top/media/$key"
}
