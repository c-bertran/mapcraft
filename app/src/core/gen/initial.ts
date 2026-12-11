/**
 * The starting value the author set in the editor (a zone or a flow enabled at start, the initial value of a map flag).
 * `stamp` keeps the last starting value applied: on load the value is set only when the author changed it since,
 * so a change made by the game (a flow disabling a zone) survives a /reload, and an edit in the app always takes effect.
 */
export const initial = (holder: string, stamp: string, objective: string, value: number): string[] => [
	`execute unless score ${stamp} ${objective} matches ${value} run scoreboard players set ${holder} ${objective} ${value}`,
	`scoreboard players set ${stamp} ${objective} ${value}`,
];
