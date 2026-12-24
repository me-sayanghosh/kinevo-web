#!/bin/sh
# Installs the newest Kinevo on macOS or Linux, or updates the one you have:
#
#   curl -fsSL https://kinevo-app.pages.dev/install.sh | sh
#
# (Windows has its own: https://kinevo-app.pages.dev/install.ps1)
#
# It downloads Kinevo from its releases on GitHub, checks the file against the published SHA-256,
# and puts the app in place:
#   macOS   /Applications/Kinevo.app, then opens it
#   Linux   ~/.local/opt/kinevo, with a "kinevo" command in ~/.local/bin and an entry in your apps menu
#
# It never uses sudo, and never touches your projects or settings. Kinevo needs FFmpeg: on a Mac with
# Homebrew this installs it if it is missing; otherwise it tells you the command to run.
#
# A file fetched by curl is not marked as downloaded by a browser, so macOS does not run its usual
# first-launch check on it. Apple has not notarised Kinevo: install it only if you trust where it comes from.
#
# KINEVO_DIR=/some/folder installs somewhere else.
set -eu

# Everything is inside main, called on the last line, so half a download of this script runs nothing.
main() {
    releases=https://github.com/me-sayanghosh/kinevo-releases/releases/latest/download
    command -v curl >/dev/null || die "curl is needed. Install it, then run this again."
    case "$(uname -s)" in
        Darwin) on_mac ;;
        Linux) on_linux ;;
        MINGW* | MSYS* | CYGWIN*) die "on Windows, run this instead:
  powershell -c \"irm https://kinevo-app.pages.dev/install.ps1 | iex\"" ;;
        *) die "Kinevo is for macOS, Windows and Linux." ;;
    esac
}

on_mac() {
    # A Terminal running under Rosetta says x86_64 on Apple silicon too, so ask the processor.
    [ "$(sysctl -n hw.optional.arm64 2>/dev/null || true)" = 1 ] ||
        die "Kinevo needs a Mac with Apple silicon (M1 or later)."
    [ "$(sw_vers -productVersion | cut -d. -f1)" -ge 12 ] || die "Kinevo needs macOS 12 or later."

    folder=${KINEVO_DIR:-/Applications}
    # An account without admin rights cannot write to /Applications, and has its own instead.
    if [ -z "${KINEVO_DIR:-}" ] && [ ! -w "$folder" ]; then folder=$HOME/Applications; fi
    mkdir -p "$folder"
    app=$folder/Kinevo.app
    if [ -e "$app" ]; then
        found=$(/usr/libexec/PlistBuddy -c 'Print CFBundleIdentifier' "$app/Contents/Info.plist" 2>/dev/null || true)
        [ "$found" = app.kinevo.editor ] || die "$app is not Kinevo. Move it away, then run this again."
        # The copies Claude or Antigravity start to talk to Kinevo hold no work, and may keep running.
        open=$(ps -axo command= | EXE="$app/Contents/MacOS/kinevo" awk 'index($0, ENVIRON["EXE"]) == 1 && !index($0, " mcp-")')
        [ -z "$open" ] || still_open
    fi

    work=$(mktemp -d)
    trap 'hdiutil detach -quiet "$work/disk" >/dev/null 2>&1 || true; rm -rf "$work"' EXIT
    fetch Kinevo-macos.dmg
    hdiutil attach -quiet -nobrowse -readonly -mountpoint "$work/disk" "$work/Kinevo-macos.dmg" ||
        die "The download could not be opened. Nothing was installed."
    codesign --verify --deep --strict "$work/disk/Kinevo.app" 2>/dev/null ||
        die "The app is damaged. Nothing was installed."

    # Copied beside the old one first, so a copy that fails leaves what was there.
    rm -rf "$app.new"
    ditto "$work/disk/Kinevo.app" "$app.new" || die "Could not write to $folder."
    swap "$app"
    version=$(/usr/libexec/PlistBuddy -c 'Print CFBundleShortVersionString' "$app/Contents/Info.plist")
    say "Installed Kinevo $version in $folder."

    if ! have ffmpeg || ! have ffprobe; then
        if have brew; then
            say "Kinevo reads and writes video with FFmpeg. Installing it with Homebrew..."
            # This script arrives on standard input, so Homebrew must not read from there.
            "$(where brew)" install ffmpeg </dev/null || todo "FFmpeg could not be installed. Try:  brew install ffmpeg"
        else
            todo "Kinevo needs FFmpeg to read and write video. Install Homebrew from https://brew.sh, then run:
    brew install ffmpeg"
        fi
    fi
    open "$app" || todo "Open Kinevo from $folder."
}

on_linux() {
    [ "$(uname -m)" = x86_64 ] || die "Kinevo needs a 64-bit Intel or AMD computer. This one is $(uname -m)."
    glibc=$(getconf GNU_LIBC_VERSION 2>/dev/null | cut -d' ' -f2)
    if [ -z "$glibc" ] || ! at_least 2.35 "$glibc"; then
        die "Kinevo needs glibc 2.35 or later, as in Ubuntu 22.04, Debian 12 or Fedora 36. This system has ${glibc:-another C library}."
    fi

    # Not ~/.local/share/kinevo: Kinevo keeps your own sounds, fonts and templates there.
    app=${KINEVO_DIR:-$HOME/.local/opt}/kinevo
    mkdir -p "$(dirname "$app")"
    app=$(cd "$(dirname "$app")" && pwd)/kinevo
    if [ -e "$app" ]; then
        [ -f "$app/kinevo" ] && [ -d "$app/pack" ] || die "$app is not Kinevo. Move it away, then run this again."
        for p in /proc/[0-9]*; do
            [ "$(readlink "$p/exe" 2>/dev/null || true)" = "$app/kinevo" ] || continue
            tr '\0' ' ' <"$p/cmdline" 2>/dev/null | grep -F ' mcp-' >/dev/null || still_open
        done
    fi

    work=$(mktemp -d)
    trap 'rm -rf "$work"' EXIT
    fetch Kinevo-linux.tar.gz
    rm -rf "$app.new"
    mkdir "$app.new"
    tar -xzf "$work/Kinevo-linux.tar.gz" -C "$app.new" --strip-components=1 --no-same-owner ||
        { rm -rf "$app.new"; die "Could not unpack Kinevo into $(dirname "$app"). Nothing was installed."; }
    swap "$app"

    bin=$HOME/.local/bin
    menu=${XDG_DATA_HOME:-$HOME/.local/share}/applications
    mkdir -p "$bin" "$menu"
    if [ -e "$bin/kinevo" ] && [ ! -L "$bin/kinevo" ]; then
        todo "$bin/kinevo is another program, so it was left alone. Kinevo is $app/kinevo"
    else
        ln -sf "$app/kinevo" "$bin/kinevo"
    fi
    # Named after the window, so the taskbar shows Kinevo's own icon.
    sed -e "s|^Exec=.*|Exec=\"$app/kinevo\" %f|" -e "s|^Icon=.*|Icon=$app/icon.png|" "$app/kinevo.desktop" \
        >"$menu/app.kinevo.editor.desktop"
    say "Installed Kinevo in $app."

    needs=""
    have ffmpeg && have ffprobe || needs="$needs, FFmpeg"
    has_library libasound.so.2 || needs="$needs, ALSA sound"
    has_library libvulkan.so.1 || needs="$needs, Vulkan graphics"
    if [ -n "$needs" ]; then
        todo "Kinevo also needs ${needs#, }. Run:
    $(linux_command)"
    fi
    case ":$PATH:" in
        *":$bin:"*) say "Open it from your apps menu, or run: kinevo" ;;
        *) say "Open it from your apps menu, or run: $bin/kinevo" ;;
    esac
}

# The one line that installs what Kinevo needs from the system, in this distribution's own words.
linux_command() {
    if command -v apt-get >/dev/null; then
        # Renamed in Ubuntu 24.04 and Debian 13, which are the ones with glibc 2.39 or later.
        sound=libasound2
        if at_least 2.39 "$glibc"; then sound=libasound2t64; fi
        echo "sudo apt update && sudo apt install ffmpeg $sound mesa-vulkan-drivers"
    elif command -v dnf >/dev/null; then
        echo "sudo dnf install ffmpeg-free alsa-lib vulkan-loader mesa-vulkan-drivers"
    elif command -v pacman >/dev/null; then
        echo "sudo pacman -S --needed ffmpeg alsa-lib vulkan-icd-loader"
    elif command -v zypper >/dev/null; then
        echo "sudo zypper install ffmpeg libasound2 libvulkan1"
    else
        echo "(your package manager, for ffmpeg, alsa-lib and the Vulkan loader)"
    fi
}

at_least() { [ "$(printf '%s\n%s\n' "$1" "$2" | sort -V | head -1)" = "$1" ]; }

# Downloads one file of the newest release into $work and checks it.
fetch() {
    say "Downloading Kinevo..."
    curl -fL --proto '=https' --retry 2 --progress-bar -o "$work/$1" "$releases/$1" ||
        die "The download failed. Check your connection and try again."
    curl -fsSL --proto '=https' --retry 2 -o "$work/sha256" "$releases/$1.sha256" ||
        die "The checksum could not be downloaded. Try again."
    wanted=$(cut -d' ' -f1 "$work/sha256")
    if command -v sha256sum >/dev/null; then got=$(sha256sum "$work/$1"); else got=$(shasum -a 256 "$work/$1"); fi
    [ -n "$wanted" ] && [ "${got%% *}" = "$wanted" ] ||
        die "The download does not match its checksum. Nothing was installed."
}

# Puts "$1.new" in the place of "$1", and the old one back if that fails.
swap() {
    rm -rf "$1.old"
    if [ -e "$1" ]; then
        mv "$1" "$1.old" || { rm -rf "$1.new"; die "The Kinevo already in $(dirname "$1") could not be replaced. Move it to the Trash, then run this again."; }
    fi
    mv "$1.new" "$1" || { [ ! -e "$1.old" ] || mv "$1.old" "$1"; die "Could not write to $(dirname "$1")."; }
    rm -rf "$1.old" || true
}

# Looks where Kinevo itself looks: the shell's PATH, then the usual folders.
where() {
    command -v "$1" 2>/dev/null && return
    for d in "$HOME/.local/bin" /opt/homebrew/bin /usr/local/bin /usr/bin /snap/bin; do
        if [ -x "$d/$1" ]; then echo "$d/$1"; return; fi
    done
    return 1
}
have() { where "$1" >/dev/null; }

has_library() {
    { ldconfig -p 2>/dev/null || /sbin/ldconfig -p 2>/dev/null; } | grep -F "$1" | grep -F x86-64 >/dev/null
}

still_open() { die "Kinevo is open. Save your work, close it, then run this again."; }
say() { echo "$*"; }
todo() {
    echo
    echo "One thing left: $*"
    echo
}

die() {
    echo "kinevo: $*" >&2
    exit 1
}

main
