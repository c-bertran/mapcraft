export const initial = (holder: string, stamp: string, objective: string, value: number): string[] => [
	`execute unless score ${stamp} ${objective} matches ${value} run scoreboard players set ${holder} ${objective} ${value}`,
	`scoreboard players set ${stamp} ${objective} ${value}`,
];
