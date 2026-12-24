export const SITE = {
  /** Public repository that holds only the downloads. */
  releasesRepo: 'me-sayanghosh/kinevo-releases',
  /** The file each release carries for each system. The app's packaging/release.sh uploads these names, and
      install.sh and install.ps1 fetch them. */
  assets: {
    mac: 'Kinevo-macos.dmg',
    windows: 'Kinevo-windows.zip',
    linux: 'Kinevo-linux.tar.gz',
  },
};

export const PLATFORMS = {
  mac: { name: 'macOS', needs: 'macOS 12 or later, Apple silicon' },
  windows: { name: 'Windows', needs: 'Windows 10 or later, 64-bit' },
  linux: { name: 'Linux', needs: 'x86-64, with Vulkan graphics' },
};
