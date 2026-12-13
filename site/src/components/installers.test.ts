import assert from 'node:assert/strict';
import test from 'node:test';
import { detectSystem, installers } from './installers.ts';

const assets = [
  'Mapcraft_amd64.deb', 'Mapcraft_amd64.AppImage', 'Mapcraft_x64_en-US.msi',
  'Mapcraft_x64-setup.exe', 'Mapcraft_x64.dmg', 'Mapcraft_aarch64.dmg',
  'Mapcraft_aarch64.dmg.sig', 'latest.json',
].map((name) => ({ name, browser_download_url: 'https://github.com/mapcraft-app/mapcraft/releases/download/v2/' + name }));

test('prefers the desktop installer for the detected OS and architecture', () => {
  const windows = installers(assets, detectSystem('Windows NT 10.0; Win64; x64', 0));
  assert.equal(windows.recommended?.name, 'Mapcraft_x64-setup.exe');
  assert.deepEqual(windows.groups.map(({ files }) => files.length), [2, 2, 2]);
  assert.equal(installers(assets, detectSystem('X11; Linux x86_64', 0)).recommended?.name, 'Mapcraft_amd64.AppImage');
  const mac = detectSystem('Macintosh; Intel Mac OS X', 0, { architecture: 'arm', bitness: '64' });
  assert.equal(installers(assets, mac).recommended?.name, 'Mapcraft_aarch64.dmg');
});

test('never guesses the Mac CPU, recommends a mobile download or trusts unrelated links', () => {
  const mac = detectSystem('Macintosh; Intel Mac OS X', 0);
  assert.equal(installers(assets, mac).recommended, undefined);
  assert.equal(detectSystem('Macintosh; Intel Mac OS X', 5).os, undefined);
  assert.equal(detectSystem('Linux; Android', 0).os, undefined);
  assert.equal(detectSystem('Linux', 0, { architecture: 'arm', bitness: '32' }).cpu, undefined);
  assert.equal(installers(assets, detectSystem('Linux aarch64', 0)).recommended, undefined);
  assert.equal(installers([{ name: 'fake.exe', browser_download_url: 'javascript:alert()' }], { os: 'Windows' }).recommended, undefined);
});
