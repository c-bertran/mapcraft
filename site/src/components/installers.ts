const formats = {
  Windows: ['exe', 'msi'],
  macOS: ['dmg'],
  Linux: ['appimage', 'deb', 'rpm'],
};

type OS = keyof typeof formats;
type Asset = { name: string; browser_download_url: string };

function architecture(name: string) {
  if (/(arm64|aarch64)/i.test(name)) return 'ARM64';
  if (/(x64|x86_64|amd64|win64)/i.test(name)) return 'x64';
  if (/(i[3-6]86|x86|win32|ia32)/i.test(name)) return 'x86';
  if (/universal/i.test(name)) return 'Universal';
}

export function detectSystem(ua: string, touch: number, hints?: { architecture?: string; bitness?: string }) {
  if (/Android|iPhone|iPad|iPod|CrOS/i.test(ua) || (/Macintosh/i.test(ua) && touch > 1)) return {};
  const os: OS | undefined = /Windows/i.test(ua) ? 'Windows'
    : /Macintosh|Mac OS X/i.test(ua) ? 'macOS'
    : /Linux/i.test(ua) ? 'Linux' : undefined;
  // Both Intel and Apple silicon Macs can report an Intel user agent.
  const cpu = hints?.architecture === 'arm' ? (hints.bitness === '64' ? 'ARM64' : undefined)
    : hints?.architecture === 'x86' ? (hints.bitness === '32' ? 'x86' : 'x64')
    : os === 'macOS' ? undefined : architecture(ua);
  return { os, cpu };
}

export function installers(assets: Asset[], { os, cpu }: ReturnType<typeof detectSystem>) {
  const groups = (Object.keys(formats) as OS[]).map((system) => {
    const files = formats[system].flatMap((ext) => assets.filter((file) =>
      typeof file?.name === 'string' && file.name.toLowerCase().endsWith('.' + ext) &&
      typeof file.browser_download_url === 'string' &&
      file.browser_download_url.startsWith('https://github.com/mapcraft-app/mapcraft/releases/download/')
    ));
    return { system, files };
  });
  const local = groups.find((group) => group.system === os)?.files ?? [];
  const recommended = local.find((file) => architecture(file.name) === 'Universal')
    ?? local.find((file) => architecture(file.name) === cpu)
    ?? local.find((file) => !architecture(file.name));
  return { groups, recommended };
}
