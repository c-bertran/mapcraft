// Sample map shared by both mockups: « Le phare de Kerlann ». Nothing is saved.
const MAP = {
	zones: [
		{ id: 1, name: 'Plage', detect: 'body', enabled: true, boxes: [{ x1: 10, y1: 60, z1: -20, x2: 70, y2: 70, z2: 40 }] },
		{ id: 2, name: 'Village', detect: 'body', enabled: true, boxes: [{ x1: 80, y1: 62, z1: -60, x2: 130, y2: 80, z2: -10 }] },
		{ id: 3, name: 'Seuil du phare', detect: 'feet', enabled: true, boxes: [{ x1: 140, y1: 64, z1: -40, x2: 149, y2: 72, z2: -30 }] },
		{ id: 4, name: 'Escalier du phare', detect: 'body', enabled: false, boxes: [{ x1: 151, y1: 64, z1: -46, x2: 162, y2: 90, z2: -38 }, { x1: 151, y1: 64, z1: -38, x2: 157, y2: 90, z2: -26 }] },
		{ id: 5, name: 'Sommet', detect: 'body', enabled: true, boxes: [{ x1: 150, y1: 91, z1: -48, x2: 164, y2: 100, z2: -28 }] },
		{ id: 6, name: 'Grotte aux échos', detect: 'body', enabled: true, boxes: [{ x1: 30, y1: 40, z1: -90, x2: 70, y2: 58, z2: -60 }] },
		{ id: 7, name: 'Piège à rochers', detect: 'feet', enabled: true, boxes: [{ x1: 95, y1: 63, z1: 10, x2: 105, y2: 70, z2: 30 }] },
		{ id: 8, name: 'Ancien bourg', detect: 'body', enabled: true, boxes: [{ x1: 170, y1: 60, z1: 20, x2: 192, y2: 75, z2: 46 }] },
	],
	soundAreas: [
		{ zone: 1, label: 'Musique « Ressac » · ambiance vagues' },
		{ zone: 2, label: 'Musique « Place du marché »' },
		{ zone: 6, label: 'Ambiance « Gouttes »' },
	],
	cutscenes: [{ id: 1, name: 'Prologue' }, { id: 2, name: 'La porte s\'ouvre' }, { id: 3, name: 'Le gardien' }],
	sounds: ['sfx/door/open', 'sfx/door/locked', 'sfx/rocks/fall', 'sfx/cave/drip', 'sfx/bell', 'voice/gardien/halte', 'music/ressac'],
	flags: [
		{ name: 'phare_ouvert', scope: 'map', initial: 0 },
		{ name: 'prologue_vu', scope: 'player', initial: 0 },
		{ name: 'cles', scope: 'player', initial: 0 },
	],
};

// Modules: colour of their nodes (kind colours of the app)
const MODULES = {
	zone: { label: 'Zones', c: 'var(--kind-trg)' },
	cutscene: { label: 'Cinématiques', c: 'var(--kind-cut)' },
	sound: { label: 'Sons', c: 'var(--kind-mus)' },
	flow: { label: 'Flux et drapeaux', c: 'var(--kind-adv)' },
	player: { label: 'Joueur', c: 'var(--kind-rec)' },
	map: { label: 'Carte', c: 'var(--accent)' },
	raw: { label: 'Commandes', c: 'var(--kind-utl)' },
};

const zoneName = (id) => MAP.zones.find((z) => z.id === Number(id))?.name ?? `zone ${id} ?`;
const cutName = (id) => MAP.cutscenes.find((c) => c.id === Number(id))?.name ?? `cinématique ${id} ?`;
const LIMITS = { each: 'À chaque fois', once_player: 'Une fois par joueur', once_map: 'Une fois pour la carte', cooldown: 'Délai entre deux' };
const WHO = { activator: 'Le joueur déclencheur', all: 'Tous les joueurs', zone: 'Les joueurs dans une zone', selector: 'Sélecteur' };

// Node registry: what each module declares (design §4)
const NODES = {
	'zone.enter': { module: 'zone', kind: 'event', label: 'Entre dans une zone', act: 'player', fields: ['zone', 'limit'], sum: (w) => zoneName(w.zone) },
	'zone.exit': { module: 'zone', kind: 'event', label: 'Sort d\'une zone', act: 'player', fields: ['zone', 'limit'], sum: (w) => zoneName(w.zone) },
	'zone.inside': { module: 'zone', kind: 'event', label: 'Est dans une zone', act: 'player', fields: ['zone', 'throttle', 'limit'], sum: (w) => `${zoneName(w.zone)} · toutes les ${w.throttle ?? 1} s` },
	'cutscene.end': { module: 'cutscene', kind: 'event', label: 'Fin de cinématique', act: 'player', fields: ['cutscene', 'limit'], sum: (w) => cutName(w.cutscene) },
	'cutscene.start': { module: 'cutscene', kind: 'event', label: 'Début de cinématique', act: 'player', fields: ['cutscene', 'limit'], sum: (w) => cutName(w.cutscene) },
	'map.load': { module: 'map', kind: 'event', label: 'Carte chargée', act: 'none', fields: [], sum: () => 'au chargement du data pack' },
	'map.timer': { module: 'map', kind: 'event', label: 'Toutes les N secondes', act: 'none', fields: ['seconds'], sum: (w) => `toutes les ${w.seconds} s` },
	'map.join': { module: 'map', kind: 'event', label: 'Un joueur rejoint', act: 'player', fields: ['limit'], sum: () => 'connexion' },
	'flag.changed': { module: 'flow', kind: 'event', label: 'Drapeau modifié', act: 'inherit', fields: ['flag'], sum: (w) => w.flag },

	'flag.test': { module: 'flow', kind: 'condition', label: 'Tester un drapeau', fields: ['flag', 'op', 'value'], sum: (w) => `${w.flag} ${w.op} ${w.value}` },
	'player.holds': { module: 'player', kind: 'condition', label: 'Tient un objet', needs: 'player', fields: ['item'], sum: (w) => w.item },
	'player.inzone': { module: 'zone', kind: 'condition', label: 'Est dans une zone', needs: 'player', fields: ['zone'], sum: (w) => zoneName(w.zone) },
	'random': { module: 'map', kind: 'condition', label: 'Au hasard', fields: ['chance'], sum: (w) => `${w.chance} % de chances` },
	'raw.if': { module: 'raw', kind: 'condition', label: 'Condition execute', fields: ['cmd'], sum: (w) => w.cmd },

	'cutscene.play': { module: 'cutscene', kind: 'action', label: 'Lancer une cinématique', needs: 'player', fields: ['cutscene', 'who'], sum: (w) => cutName(w.cutscene) },
	'sound.play': { module: 'sound', kind: 'action', label: 'Jouer un son au joueur', needs: 'player', fields: ['sound', 'who'], sum: (w) => w.sound },
	'sound.emit': { module: 'sound', kind: 'action', label: 'Émettre un son en un point', fields: ['sound', 'pos'], sum: (w) => `${w.sound} · ${w.pos}` },
	'sound.music': { module: 'sound', kind: 'action', label: 'Changer de liste musicale', needs: 'player', fields: ['list', 'when', 'who'], sum: (w) => `${w.list} · ${w.when}` },
	'zone.enable': { module: 'zone', kind: 'action', label: 'Activer / désactiver une zone', fields: ['zone', 'state'], sum: (w) => `${zoneName(w.zone)} → ${w.state}` },
	'flag.set': { module: 'flow', kind: 'action', label: 'Changer un drapeau', fields: ['flag', 'opset', 'value'], sum: (w) => `${w.flag} ${w.opset} ${w.value}` },
	'flow.call': { module: 'flow', kind: 'action', label: 'Appeler un flux', fields: ['flow'], sum: (w) => `flux ${w.flow}` },
	'player.title': { module: 'player', kind: 'action', label: 'Afficher un texte', needs: 'player', fields: ['where', 'text', 'who'], sum: (w) => `« ${w.text} »` },
	'player.effect': { module: 'player', kind: 'action', label: 'Donner un effet', needs: 'player', fields: ['effect', 'who'], sum: (w) => w.effect },
	'player.tp': { module: 'player', kind: 'action', label: 'Téléporter', needs: 'player', fields: ['pos', 'who'], sum: (w) => w.pos },
	'raw.cmd': { module: 'raw', kind: 'action', label: 'Commandes', fields: ['cmd'], sum: (w) => w.cmd.split('\n')[0] },
	'raw.file': { module: 'raw', kind: 'action', label: 'Fichier de fonction', fields: ['file'], sum: (w) => w.file },
	'wait': { module: 'map', kind: 'action', label: 'Attendre', fields: ['duration'], sum: (w) => `${w.duration}` },
};

const FLOWS = [
	{ id: 1, name: 'Porte du phare', enabled: true, nodes: [
		{ id: 1, type: 'zone.enter', x: 40, y: 150, w: { zone: 3, limit: 'cooldown', cooldown: 5 } },
		{ id: 2, type: 'flag.test', x: 300, y: 150, w: { flag: 'phare_ouvert', op: '=', value: 1 } },
		{ id: 3, type: 'player.holds', x: 560, y: 230, w: { item: 'Clé rouillée (tag cle_phare)' } },
		{ id: 4, type: 'cutscene.play', x: 820, y: 170, w: { cutscene: 2, who: 'activator' } },
		{ id: 5, type: 'flag.set', x: 1080, y: 130, w: { flag: 'phare_ouvert', opset: '=', value: 1 } },
		{ id: 6, type: 'zone.enable', x: 1080, y: 250, w: { zone: 4, state: 'activée' } },
		{ id: 7, type: 'player.title', x: 820, y: 330, w: { where: 'barre d\'action', text: 'La porte est verrouillée.', who: 'activator' } },
		{ id: 8, type: 'sound.play', x: 1080, y: 370, w: { sound: 'sfx/door/locked', who: 'activator' } },
		{ id: 9, type: 'sound.play', x: 560, y: 60, w: { sound: 'sfx/door/open', who: 'activator' } },
	], links: [[1, 2], [2, 9, 'yes'], [2, 3, 'no'], [3, 4, 'yes'], [4, 5], [4, 6], [3, 7, 'no'], [7, 8]] },
	{ id: 2, name: 'Piège à rochers', enabled: true, nodes: [
		{ id: 1, type: 'zone.enter', x: 40, y: 140, w: { zone: 7, limit: 'cooldown', cooldown: 10 } },
		{ id: 2, type: 'sound.emit', x: 300, y: 140, w: { sound: 'sfx/rocks/fall', pos: '100 75 20' } },
		{ id: 3, type: 'wait', x: 560, y: 140, w: { duration: '1 s' } },
		{ id: 4, type: 'player.inzone', x: 820, y: 140, w: { zone: 7 } },
		{ id: 5, type: 'player.effect', x: 1080, y: 80, w: { effect: 'lenteur II · 5 s', who: 'activator' } },
		{ id: 6, type: 'player.title', x: 1080, y: 220, w: { where: 'barre d\'action', text: 'Ouf, de justesse !', who: 'activator' } },
	], links: [[1, 2], [2, 3], [3, 4], [4, 5, 'yes'], [4, 6, 'no']] },
	{ id: 3, name: 'Fin du prologue', enabled: true, nodes: [
		{ id: 1, type: 'cutscene.end', x: 40, y: 140, w: { cutscene: 1, limit: 'once_player' } },
		{ id: 2, type: 'flag.set', x: 300, y: 140, w: { flag: 'prologue_vu', opset: '=', value: 1 } },
		{ id: 3, type: 'sound.music', x: 560, y: 140, w: { list: 'Exploration', when: 'à la fin du morceau', who: 'activator' } },
		{ id: 4, type: 'player.title', x: 820, y: 140, w: { where: 'titre', text: 'Kerlann', who: 'activator' } },
	], links: [[1, 2], [2, 3], [3, 4]] },
	{ id: 4, name: 'Gouttes dans la grotte', enabled: true, nodes: [
		{ id: 1, type: 'zone.inside', x: 40, y: 140, w: { zone: 6, throttle: 2, limit: 'each' } },
		{ id: 2, type: 'random', x: 300, y: 140, w: { chance: 15 } },
		{ id: 3, type: 'sound.play', x: 560, y: 100, w: { sound: 'sfx/cave/drip', who: 'activator' } },
	], links: [[1, 2], [2, 3, 'yes']] },
	{ id: 5, name: 'Cloche du phare', enabled: true, nodes: [
		{ id: 1, type: 'map.timer', x: 40, y: 140, w: { seconds: 60 } },
		{ id: 2, type: 'flag.test', x: 300, y: 140, w: { flag: 'phare_ouvert', op: '=', value: 1 } },
		{ id: 3, type: 'sound.emit', x: 560, y: 100, w: { sound: 'sfx/bell', pos: '156 98 -38' } },
		{ id: 4, type: 'player.title', x: 820, y: 100, w: { where: 'chat', text: 'La cloche sonne au loin.', who: 'activator' } },
	], links: [[1, 2], [2, 3, 'yes'], [3, 4]] },
	{ id: 6, name: 'Plage : code à la main', enabled: true, nodes: [
		{ id: 1, type: 'zone.enter', x: 40, y: 140, w: { zone: 1, limit: 'each' } },
		{ id: 2, type: 'raw.file', x: 300, y: 140, w: { file: 'flow/6/user/2.mcfunction' } },
	], links: [[1, 2]] },
	{ id: 7, name: 'Sommet atteint', enabled: false, nodes: [
		{ id: 1, type: 'zone.enter', x: 40, y: 140, w: { zone: 5, limit: 'once_map' } },
		{ id: 2, type: 'cutscene.play', x: 300, y: 140, w: { cutscene: 3, who: 'all' } },
	], links: [[1, 2]] },
];

// Problems computed from the sample (design §6.4)
function problems() {
	const out = [];
	for (const f of FLOWS) {
		const ev = f.nodes.find((n) => NODES[n.type].kind === 'event');
		if (!ev) out.push({ lvl: 'err', flow: f.id, what: `« ${f.name} » n'a pas d'événement` });
		if (ev && NODES[ev.type].act === 'none') for (const n of f.nodes) {
			if (NODES[n.type].needs === 'player' && (n.w.who ?? 'activator') === 'activator')
				out.push({ lvl: 'err', flow: f.id, node: n.id, what: `« ${f.name} » › ${NODES[n.type].label} vise le joueur déclencheur, mais « ${NODES[ev.type].label} » n'en a pas` });
		}
		for (const n of f.nodes) if (n.w.zone && n.type !== 'zone.enable' && !MAP.zones.find((z) => z.id === n.w.zone)?.enabled)
			out.push({ lvl: 'warn', flow: f.id, node: n.id, what: `« ${f.name} » utilise « ${zoneName(n.w.zone)} », désactivée au démarrage` });
	}
	for (const z of MAP.zones) if (!usesOfZone(z.id).length && !MAP.soundAreas.some((a) => a.zone === z.id))
		out.push({ lvl: 'warn', zone: z.id, what: `La zone « ${z.name} » n'est utilisée par aucun flux ni aucune zone sonore` });
	return out;
}
function usesOfZone(id) {
	const out = [];
	for (const f of FLOWS) for (const n of f.nodes) if (Number(n.w.zone) === id) out.push({ flow: f, node: n });
	return out;
}
