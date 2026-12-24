# Installs the newest Kinevo on Windows, or updates the one you have. In PowerShell or Command Prompt:
#
#   powershell -c "irm https://kinevo-app.pages.dev/install.ps1 | iex"
#
# (macOS and Linux have their own: https://kinevo-app.pages.dev/install.sh)
#
# It downloads Kinevo from its releases on GitHub, checks the file against the published SHA-256, puts the
# app in %LOCALAPPDATA%\Programs\Kinevo with a shortcut in the Start menu, and opens it. It needs no
# administrator rights, changes no security setting, and never touches your projects or settings. Kinevo
# needs FFmpeg: if it is missing, this installs it with winget, Windows' own package manager.
#
# A file fetched this way is not marked as downloaded by a browser, so SmartScreen does not show its
# first-launch warning. Kinevo is not signed yet: install it only if you trust where it comes from.
#
# Set KINEVO_DIR to a folder to install somewhere else.
#
# Written for Windows PowerShell 5.1, which every Windows 10 and 11 has. Plain ASCII, as 5.1 may misread the rest.

function Install-Kinevo {
    $ErrorActionPreference = 'Stop'
    # Windows PowerShell draws its progress bar so slowly that it holds up the download.
    $ProgressPreference = 'SilentlyContinue'
    $releases = 'https://github.com/me-sayanghosh/kinevo-releases/releases/latest/download'
    $name = 'Kinevo-windows.zip'

    if ($env:OS -ne 'Windows_NT') { throw 'This is for Windows. On macOS and Linux, run: curl -fsSL https://kinevo-app.pages.dev/install.sh | sh' }
    if (-not [Environment]::Is64BitOperatingSystem -or [Environment]::OSVersion.Version.Major -lt 10) {
        throw 'Kinevo needs 64-bit Windows 10 or later.'
    }
    # Older Windows 10 does not offer GitHub the protocol it asks for.
    [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12

    $parent = if ($env:KINEVO_DIR) { $env:KINEVO_DIR } else { Join-Path $env:LOCALAPPDATA 'Programs' }
    $app = Join-Path $parent 'Kinevo'
    $exe = Join-Path $app 'Kinevo.exe'
    if (Test-Path -LiteralPath $app) {
        if (-not (Test-Path -LiteralPath $exe)) { throw "$app is not Kinevo. Move it away, then run this again." }
        if (Get-Process -Name 'Kinevo' -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $exe }) {
            throw 'Kinevo is open, or in use by Claude or Antigravity. Save your work, close them, then run this again.'
        }
    }

    $new = "$app.new"
    $old = "$app.old"
    $work = Join-Path ([IO.Path]::GetTempPath()) ('kinevo-' + [Guid]::NewGuid().ToString('N'))
    New-Item -ItemType Directory -Force -Path $work, $parent | Out-Null
    try {
        Write-Host 'Downloading Kinevo...'
        $zip = Join-Path $work $name
        $sum = Join-Path $work 'sha256'
        $curl = Get-Command curl.exe -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($curl) {
            # Comes with Windows, and shows how far it is.
            & $curl.Source -fL --proto '=https' --retry 2 --progress-bar -o $zip "$releases/$name"
            if ($LASTEXITCODE -ne 0) { throw 'The download failed. Check your connection and try again.' }
        } else {
            Invoke-WebRequest -UseBasicParsing -Uri "$releases/$name" -OutFile $zip
        }
        Invoke-WebRequest -UseBasicParsing -Uri "$releases/$name.sha256" -OutFile $sum
        $wanted = ((Get-Content -LiteralPath $sum -TotalCount 1) -split '\s+')[0]
        $got = (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash
        if (-not $wanted -or $got -ne $wanted) { throw 'The download does not match its checksum. Nothing was installed.' }

        # Unpacked beside the old one first, so a copy that fails leaves what was there.
        Write-Host 'Unpacking...'
        foreach ($d in $new, $old) { if (Test-Path -LiteralPath $d) { Remove-Item -LiteralPath $d -Recurse -Force } }
        Expand-Archive -LiteralPath $zip -DestinationPath $new
        if (-not (Test-Path -LiteralPath (Join-Path $new 'Kinevo.exe'))) { throw 'The download is not complete. Nothing was installed.' }
        if (Test-Path -LiteralPath $app) { Move-Item -LiteralPath $app -Destination $old }
        try { Move-Item -LiteralPath $new -Destination $app }
        catch {
            if (Test-Path -LiteralPath $old) { Move-Item -LiteralPath $old -Destination $app }
            throw
        }
        Remove-Item -LiteralPath $old -Recurse -Force -ErrorAction SilentlyContinue
    } finally {
        Remove-Item -LiteralPath $work, $new -Recurse -Force -ErrorAction SilentlyContinue
    }

    $menu = Join-Path ([Environment]::GetFolderPath('Programs')) 'Kinevo.lnk'
    $link = (New-Object -ComObject WScript.Shell).CreateShortcut($menu)
    $link.TargetPath = $exe
    $link.WorkingDirectory = $app
    $link.Description = 'Kinevo, the video editor'
    $link.Save()
    Write-Host "Installed Kinevo in $app."

    # Looks where Kinevo itself looks: PATH, then the folder winget puts its programs in.
    $links = Join-Path $env:LOCALAPPDATA 'Microsoft\WinGet\Links'
    $missing = 'ffmpeg.exe', 'ffprobe.exe' | Where-Object {
        -not (Get-Command $_ -CommandType Application -ErrorAction SilentlyContinue) -and -not (Test-Path -LiteralPath (Join-Path $links $_))
    }
    if ($missing) {
        if (Get-Command winget -ErrorAction SilentlyContinue) {
            Write-Host 'Kinevo reads and writes video with FFmpeg. Installing it with winget...'
            # winget asks before it installs anything, if it has something to ask.
            & winget install --id Gyan.FFmpeg --exact --source winget
            if ($LASTEXITCODE -ne 0) { Write-Host "`nOne thing left: FFmpeg was not installed. Run:`n    winget install Gyan.FFmpeg`n" }
        } else {
            Write-Host "`nOne thing left: Kinevo needs FFmpeg to read and write video. Get it from https://ffmpeg.org/download.html`n"
        }
    }

    try {
        Start-Process -FilePath $exe -WorkingDirectory $app
        Write-Host 'Kinevo is opening. Next time, find it in the Start menu.'
    } catch {
        Write-Host "Windows did not let Kinevo start: $($_.Exception.Message)"
        Write-Host 'If Smart App Control is on, it blocks apps that are not signed yet.'
    }
}

# Called on the last line, so half a download of this script runs nothing. "exit" would close the window
# of anyone who pasted this into an open PowerShell, so a failure is only said.
try { Install-Kinevo } catch { Write-Host "kinevo: $($_.Exception.Message)" -ForegroundColor Red }
