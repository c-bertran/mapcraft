export interface zoneInterface {
	id: number;
	name: string;
	enabled: boolean;
	x1: number;
	y1: number;
	z1: number;
	x2: number;
	y2: number;
	z2: number;
}

export interface createZone {
	name?: string;
	enabled: boolean;
	x1: number;
	y1: number;
	z1: number;
	x2: number;
	y2: number;
	z2: number;
}
