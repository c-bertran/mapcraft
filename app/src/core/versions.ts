import r263 from './data/registries/26.3.json' with { type: 'json' };
import r264 from './data/registries/26.4.json' with { type: 'json' };

// block_defaults: one key per block, so its literal type differs between versions
type Registries = Omit<typeof r264, 'block_defaults'> & { block_defaults: Record<string, string> };

const ALL: Record<string, Registries> = { '26.4': r264, '26.3': r263 };

export const SUPPORTED_VERSIONS: readonly string[] = Object.keys(ALL);
export const LATEST_VERSION = SUPPORTED_VERSIONS[0];

export const isSupportedVersion = (v: string): boolean => Object.hasOwn(ALL, v);

export function registriesOf(version = LATEST_VERSION): Registries {
	if (!isSupportedVersion(version)) {
		throw new Error(`Minecraft ${version} is not supported; Mapcraft supports ${SUPPORTED_VERSIONS.join(', ')}.`);
	}
	return ALL[version];
}

let active = LATEST_VERSION;

export const activeVersion = (): string => active;

export function setActiveVersion(version: string): void {
	registriesOf(version);
	active = version;
}

export const activeRegistries = (): Registries => ALL[active];
