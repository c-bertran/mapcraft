'use strict';
// Mockup only: one sample story map ("Le phare de Kerlann"), shared by every layout. Nothing is saved.
const MS = (() => {
	const KINDS = {
		music: { label: 'Musique', plural: 'Musiques', src: 'music', c: 'var(--k-music)' },
		ambience: { label: 'Ambiance', plural: 'Ambiances', src: 'ambient', c: 'var(--k-ambience)' },
		voice: { label: 'Voix', plural: 'Voix', src: 'voice', c: 'var(--k-voice)' },
		sfx: { label: 'Bruitage', plural: 'Bruitages', src: 'block', c: 'var(--k-sfx)' },
		ui: { label: 'Interface', plural: 'Interface', src: 'ui', c: 'var(--k-ui)' },
	};
	const SOURCES = ['master', 'music', 'record', 'weather', 'block', 'hostile', 'neutral', 'player', 'ambient', 'voice', 'ui'];

	// ---- sample data -------------------------------------------------------------------------------------------------
	let nextId = 1;
	const F = (file, len, o = {}) => ({ file, len, ch: o.ch ?? 1, codec: 'Vorbis', rate: o.rate ?? 44100, kb: o.kb ?? Math.max(4, Math.round(len * (o.ch === 2 ? 22 : 12))), lufs: o.lufs ?? -16, weight: o.weight ?? 1, volume: o.volume ?? 1, pitch: o.pitch ?? 1, stream: o.stream ?? false, missing: o.missing ?? false, event: o.event });
	const E = (path, kind, variants, o = {}) => ({ id: nextId++, path, kind, source: o.source ?? KINDS[kind].src, subtitle: o.subtitle ?? '', loop: o.loop ?? (kind === 'music' || kind === 'ambience'), intro: o.intro ?? '', range: o.range ?? 16, everywhere: o.everywhere ?? false, speaker: o.speaker ?? '', text: o.text ?? '', disc: o.disc ?? null, variants, replace: o.replace ?? false });
	const st = (len, o = {}) => ({ ch: 2, stream: true, kb: Math.round(len * 20), ...o });
	const events = [
		E('music/theme_principal', 'music', [F('music/theme_principal', 168, st(168, { lufs: -14 }))], { subtitle: 'Thème principal', disc: { description: 'Kerlann – Thème', comparator: 4 } }),
		E('music/village_jour', 'music', [F('music/village_jour', 132, st(132, { lufs: -15 }))]),
		E('music/village_nuit', 'music', [F('music/village_nuit', 150, st(150, { lufs: -17 }))]),
		E('music/foret_mystere', 'music', [F('music/foret_mystere', 185, st(185, { lufs: -16 }))]),
		E('music/combat_boss_intro', 'music', [F('music/combat_boss_intro', 9.6, st(9.6, { lufs: -13 }))], { loop: false }),
		E('music/combat_boss', 'music', [F('music/combat_boss', 118, st(118, { lufs: -12 }))], { intro: 'music/combat_boss_intro' }),
		E('music/phare_final', 'music', [F('music/phare_final', 220, st(220, { lufs: -15 }))]),
		E('music/menu', 'music', [F('music/menu', 80, st(80))]),
		E('music/credits', 'music', [F('music/credits', 250, st(250))], { loop: false }),
		E('ambience/foret_jour', 'ambience', [F('ambience/foret_jour', 45, st(45, { lufs: -24 }))], { subtitle: 'Oiseaux' }),
		E('ambience/foret_nuit', 'ambience', [F('ambience/foret_nuit', 52, st(52, { lufs: -26 }))], { subtitle: 'Grillons' }),
		E('ambience/grotte_gouttes', 'ambience', [F('ambience/grotte_gouttes', 30, { lufs: -25 })], { subtitle: 'Gouttes d\'eau', range: 24 }),
		E('ambience/mer_vagues', 'ambience', [F('ambience/mer_vagues', 38, { lufs: -22 })], { subtitle: 'Vagues', range: 48 }),
		E('ambience/village_foule', 'ambience', [F('ambience/village_foule', 60, st(60, { lufs: -23 }))], { subtitle: 'Foule' }),
		E('ambience/vent_falaise', 'ambience', [F('ambience/vent_falaise', 40, st(40, { lufs: -24 }))], { subtitle: 'Vent' }),
		E('ambience/feu_camp', 'ambience', [F('ambience/feu_camp', 20, { lufs: -24 })], { subtitle: 'Feu qui crépite', range: 12 }),
		E('voice/garde/halte', 'voice', [F('voice/garde/halte', 1.8)], { speaker: 'Garde', text: 'Halte ! Qui va là ?', subtitle: 'Le garde crie' }),
		E('voice/garde/bienvenue', 'voice', [F('voice/garde/bienvenue', 3.1)], { speaker: 'Garde', text: 'Bienvenue à Kerlann, voyageur.' }),
		E('voice/garde/porte_ouverte', 'voice', [F('voice/garde/porte_ouverte', 2.4)], { speaker: 'Garde', text: 'Ouvrez la porte !' }),
		E('voice/maire/intro_1', 'voice', [F('voice/maire/intro_1', 6.2)], { speaker: 'Maire Le Goff', text: 'Le phare s\'est éteint il y a trois nuits. Depuis, la mer ne rend plus nos bateaux.' }),
		E('voice/maire/intro_2', 'voice', [F('voice/maire/intro_2', 4.4)], { speaker: 'Maire Le Goff', text: 'Va voir le vieux Yann, au port. Il sait des choses.' }),
		E('voice/maire/merci', 'voice', [F('voice/maire/merci', 2.9)], { speaker: 'Maire Le Goff', text: 'Merci. Kerlann ne l\'oubliera pas.' }),
		E('voice/marin/tempete', 'voice', [F('voice/marin/tempete', 5.0)], { speaker: 'Yann', text: 'Une tempête comme ça, j\'en ai vu qu\'une, et le phare brillait encore.' }),
		E('voice/marin/phare', 'voice', [F('voice/marin/phare', 3.6, { lufs: -9 })], { speaker: 'Yann', text: 'La clé du phare ? Au fond de la grotte, petit.' }),
		E('voice/narrateur/ouverture', 'voice', [F('voice/narrateur/ouverture', 8.5, { ch: 2 })], { speaker: '', text: 'Sur la côte de Kerlann, la lumière veille depuis cent ans.' }),
		E('voice/narrateur/epilogue', 'voice', [F('voice/narrateur/epilogue', 9.8, { ch: 2 })], { speaker: '', text: 'Et cette nuit-là, le phare se ralluma.' }),
		E('sfx/pas/herbe', 'sfx', [1, 2, 3, 4].map((n) => F(`sfx/pas/herbe_0${n}`, 0.35))),
		E('sfx/pas/pierre', 'sfx', [1, 2, 3, 4].map((n) => F(`sfx/pas/pierre_0${n}`, 0.3)), { source: 'player' }),
		E('sfx/pas/bois', 'sfx', [1, 2, 3].map((n) => F(`sfx/pas/bois_0${n}`, 0.32)), { source: 'player' }),
		E('sfx/porte/ouvrir', 'sfx', [F('sfx/porte/ouvrir_01', 1.2), F('sfx/porte/ouvrir_02', 1.1)], { subtitle: 'Une porte s\'ouvre' }),
		E('sfx/porte/fermer', 'sfx', [F('sfx/porte/fermer_01', 0.9), F('sfx/porte/fermer_02', 0.8)], { subtitle: 'Une porte se ferme' }),
		E('sfx/porte/grincer', 'sfx', [F('sfx/porte/grincer', 2.2, { missing: true })], { subtitle: 'Grincement' }),
		E('sfx/coffre/ouvrir', 'sfx', [F('sfx/coffre/ouvrir', 0.7)], { subtitle: 'Coffre ouvert' }),
		E('sfx/cloche', 'sfx', [F('sfx/cloche', 3.5, { weight: 3 }), F('', 0, { event: 'minecraft:block.bell.use' })], { subtitle: 'Cloche', range: 64 }),
		E('sfx/epee/coup', 'sfx', [F('sfx/epee/coup_01', 0.4, { pitch: 0.92 }), F('sfx/epee/coup_01', 0.4), F('sfx/epee/coup_01', 0.4, { pitch: 1.08 }), F('sfx/epee/coup_02', 0.45)], { source: 'player' }),
		E('sfx/levier', 'sfx', [F('sfx/levier', 0.5)]),
		E('sfx/eboulement', 'sfx', [F('sfx/eboulement', 4.2, { ch: 2, lufs: -14 })], { subtitle: 'Éboulement', range: 32 }),
		E('sfx/mouette', 'sfx', [1, 2, 3].map((n) => F(`sfx/mouette_0${n}`, 1.4)), { source: 'neutral', subtitle: 'Mouette' }),
		E('sfx/tonnerre', 'sfx', [F('sfx/tonnerre_01', 5.5, { ch: 2 }), F('sfx/tonnerre_02', 6.1, { ch: 2 })], { source: 'weather', subtitle: 'Tonnerre', everywhere: true }),
		E('ui/clic', 'ui', [F('ui/clic', 0.08, { ch: 2 })]),
		E('ui/quete_nouvelle', 'ui', [F('ui/quete_nouvelle', 1.6, { ch: 2 })]),
		E('ui/quete_finie', 'ui', [F('ui/quete_finie', 2.4, { ch: 2 })]),
		E('ui/objectif', 'ui', [F('ui/objectif', 0.9, { ch: 2 })]),
		E('minecraft:block.bell.use', 'sfx', [F('sfx/cloche', 3.5)], { replace: true, subtitle: '' }),
	];
	const lists = [
		{ id: 100, name: 'Village', tracks: ['music/village_jour', 'music/village_nuit'], order: 'shuffle', loop: true, gap: 4 },
		{ id: 101, name: 'Forêt', tracks: ['music/foret_mystere'], order: 'sequence', loop: true, gap: 0 },
		{ id: 102, name: 'Exploration', tracks: ['music/theme_principal', 'music/foret_mystere', 'music/village_jour'], order: 'shuffle', loop: true, gap: 20 },
		{ id: 103, name: 'Combat', tracks: ['music/combat_boss'], order: 'sequence', loop: true, gap: 0 },
	];
	const triggers = [
		{ id: 2, name: 'Entrée du village', x: 40, z: 30, w: 70, h: 55 },
		{ id: 4, name: 'Forêt', x: 130, z: 10, w: 90, h: 80 },
		{ id: 5, name: 'Grotte', x: 160, z: 110, w: 40, h: 30 },
		{ id: 7, name: 'Phare', x: 20, z: 120, w: 45, h: 45 },
		{ id: 8, name: 'Arène du boss', x: 230, z: 120, w: 40, h: 40 },
		{ id: 3, name: 'Quête du maire', x: 70, z: 50, w: 12, h: 10 },
	];
	const areas = [
		{ id: 1, trigger: 2, music: 100, ambience: 'ambience/village_foule', priority: 1, now: false },
		{ id: 2, trigger: 4, music: 101, ambience: 'ambience/foret_jour', priority: 0, now: false },
		{ id: 3, trigger: 5, music: null, ambience: 'ambience/grotte_gouttes', priority: 2, now: false },
		{ id: 4, trigger: 7, music: 'music/phare_final', ambience: 'ambience/mer_vagues', priority: 3, now: false },
		{ id: 5, trigger: 8, music: 103, ambience: null, priority: 5, now: true },
	];
	const cutscenes = [
		{ id: 1, name: 'Arrivée au village', sounds: [{ t: 0, sound: 'mapcraft:music/theme_principal' }, { t: 4, sound: 'mapcraft:sfx/cloche' }, { t: 9, sound: 'mapcraft:sfx/porte/ouvrir', at: 'Garde' }], dialogue: [{ t: 0.5, voice: 'voice/garde/halte', actor: 'Garde' }, { t: 3, voice: 'voice/garde/bienvenue', actor: 'Garde' }, { t: 7, voice: 'voice/garde/porte_ouverte', actor: 'Garde' }] },
		{ id: 2, name: 'Le maire', sounds: [{ t: 0, sound: 'mapcraft:ambience/village_foule' }], dialogue: [{ t: 1, voice: 'voice/maire/intro_1', actor: 'Maire' }, { t: 8, voice: 'voice/maire/intro_2', actor: 'Maire' }] },
		{ id: 3, name: 'Tempête', sounds: [{ t: 0, sound: 'mapcraft:sfx/tonnerre' }, { t: 6, sound: 'mapcraft:sfx/eboulement', at: 'Rocher' }, { t: 2, sound: 'mapcraft:sfx/mouette' }], dialogue: [{ t: 3, voice: 'voice/marin/tempete', actor: 'Yann' }, { t: 10, voice: 'voice/marin/phare', actor: 'Yann' }] },
		{ id: 4, name: 'Épilogue', sounds: [{ t: 0, sound: 'mapcraft:music/credits' }], dialogue: [{ t: 2, voice: 'voice/narrateur/epilogue' }, { t: 14, voice: 'voice/narrateur/fin' }] },
	];
	const fnHits = [
		{ file: 'trigger/3/execute.mcfunction', line: 2, sound: 'ui/quete_nouvelle', text: 'function mapcraft:sound/play {sound:"ui/quete_nouvelle"}' },
		{ file: 'trigger/8/execute.mcfunction', line: 1, sound: 'sfx/eboulement', text: 'execute positioned 250 64 140 run function mapcraft:sound/emit {sound:"sfx/eboulement"}' },
		{ file: 'trigger/8/execute.mcfunction', line: 3, sound: 'sfx/levier', text: 'function mapcraft:sound/play {sound:"sfx/levier"}' },
	];
	const orphans = [{ file: 'sfx/vieux/explosion.ogg', kb: 210 }, { file: 'music/village_jour_v1.ogg', kb: 2480 }];
	const settings = { muteVanilla: false, spawnMusic: 102 };
	const S = { sel: events[16].id, list: 100, area: 1, kindFilter: null, q: '', variant: 0 };

	// ---- helpers -----------------------------------------------------------------------------------------------------
	const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
	const fmt = (s) => { if (s < 10) return s.toFixed(1).replace('.', ',') + ' s'; const m = Math.floor(s / 60); return `${m}:${String(Math.round(s % 60)).padStart(2, '0')}`; };
	const fmtT = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
	const kb = (k) => (k >= 1024 ? (k / 1024).toFixed(1).replace('.', ',') + ' Mo' : k + ' Ko');
	const ev = (id) => events.find((e) => e.id === id);
	const byPath = (p) => events.find((e) => e.path === p.replace(/^mapcraft:/, ''));
	const list = (id) => lists.find((l) => l.id === id);
	const trig = (id) => triggers.find((t) => t.id === id);
	const len = (e) => Math.max(0, ...e.variants.map((v) => v.len));
	const size = (e) => e.variants.reduce((a, v) => a + (v.event || v.missing ? 0 : v.kb), 0);
	const name = (e) => e.path.split('/').pop();
	const folder = (e) => (e.path.includes(':') ? 'vanilla' : e.path.split('/').slice(0, -1).join('/'));
	const full = (e) => (e.path.includes(':') ? e.path : 'mapcraft:' + e.path);
	const kindOf = (e) => KINDS[e.kind];
	const stereo = (e) => e.variants.some((v) => v.ch === 2 && !v.event);
	const totalKb = () => events.reduce((a, e) => a + size(e), 0) + orphans.reduce((a, o) => a + o.kb, 0);
	const musicName = (m) => (m == null ? '—' : typeof m === 'number' ? list(m)?.name ?? '?' : name(byPath(m)));
	const ico = {
		play: '<svg class="ico fill" viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg>',
		stop: '<svg class="ico fill" viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="1"/></svg>',
		loop: '<svg class="ico" viewBox="0 0 24 24"><path d="M17 2l3 3-3 3M4 11V9a4 4 0 014-4h12M7 22l-3-3 3-3M20 13v2a4 4 0 01-4 4H4"/></svg>',
		dice: '<svg class="ico" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1" fill="currentColor"/><circle cx="15" cy="15" r="1" fill="currentColor"/><circle cx="15" cy="9" r="1" fill="currentColor"/><circle cx="9" cy="15" r="1" fill="currentColor"/></svg>',
		folder: '<svg class="ico" viewBox="0 0 24 24"><path d="M3 6a1 1 0 011-1h5l2 2h9a1 1 0 011 1v10a1 1 0 01-1 1H4a1 1 0 01-1-1z"/></svg>',
		file: '<svg class="ico" viewBox="0 0 24 24"><path d="M9 18V6l10-2v12M9 18a3 3 0 11-6 0 3 3 0 016 0zM19 16a3 3 0 11-6 0 3 3 0 016 0z"/></svg>',
		up: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
		down: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 5v14M19 12l-7 7-7-7"/></svg>',
		plus: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
		x: '<svg class="ico" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
		import: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 3v12M7 10l5 5 5-5M4 19h16"/></svg>',
		search: '<svg class="ico" viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/></svg>',
		copy: '<svg class="ico" viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/></svg>',
		film: '<svg class="ico" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 5v14M17 5v14M3 12h18"/></svg>',
		box: '<svg class="ico" viewBox="0 0 24 24"><path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/></svg>',
		list: '<svg class="ico" viewBox="0 0 24 24"><path d="M9 6h11M9 12h11M9 18h11M4 6h1M4 12h1M4 18h1"/></svg>',
		code: '<svg class="ico" viewBox="0 0 24 24"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5"/></svg>',
		warn: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 3l10 18H2zM12 10v4M12 17v.5"/></svg>',
		grip: '<svg class="ico" viewBox="0 0 24 24"><path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" stroke-width="3"/></svg>',
		mic: '<svg class="ico" viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/></svg>',
		disc: '<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/></svg>',
	};
	const kdot = (k) => `<span class="kdot" style="--c:${KINDS[k].c}"></span>`;
	const kchip = (k) => `<span class="kchip" style="--c:${KINDS[k].c}">${KINDS[k].label}</span>`;

	// ---- events bus --------------------------------------------------------------------------------------------------
	const subs = [];
	const on = (fn) => subs.push(fn);
	const emit = (why) => subs.forEach((f) => f(why));
	const select = (id) => { S.sel = id; S.variant = 0; emit('sel'); };

	// ---- usages and problems -----------------------------------------------------------------------------------------
	function usedBy(e) {
		const out = [];
		for (const c of cutscenes) {
			for (const s of c.sounds) if (byPath(s.sound) === e) out.push({ type: 'cutscene', icon: 'film', label: `${c.name} · piste son`, where: `${s.t} s${s.at ? ' · ' + s.at : ''}` });
			for (const d of c.dialogue) if (byPath(d.voice) === e) out.push({ type: 'cutscene', icon: 'film', label: `${c.name} · dialogue`, where: `${d.t} s${d.actor ? ' · ' + d.actor : ''}` });
		}
		for (const l of lists) if (l.tracks.includes(e.path)) out.push({ type: 'list', icon: 'list', label: `Liste « ${l.name} »`, where: `piste ${l.tracks.indexOf(e.path) + 1}` });
		for (const a of areas) {
			if (a.music === e.path) out.push({ type: 'area', icon: 'box', label: `Zone ${trig(a.trigger).name}`, where: `trigger #${a.trigger} · musique` });
			if (a.ambience === e.path) out.push({ type: 'area', icon: 'box', label: `Zone ${trig(a.trigger).name}`, where: `trigger #${a.trigger} · ambiance` });
		}
		for (const ev2 of events) if (ev2.intro === e.path) out.push({ type: 'sound', icon: 'file', label: `Intro de ${name(ev2)}`, where: ev2.path });
		for (const h of fnHits) if (h.sound === e.path) out.push({ type: 'fn', icon: 'code', label: h.file, where: `ligne ${h.line}`, note: 'fichier utilisateur : listé, jamais modifié' });
		return out;
	}
	function problems() {
		const p = [];
		for (const e of events) {
			for (const v of e.variants) if (v.missing) p.push({ level: 'err', e, what: `Fichier manquant : ${v.file}.ogg`, fix: ['Relier…', 'Retirer la variante'] });
			const positional = e.kind === 'sfx' || usedBy(e).some((u) => /·\s\w/.test(u.where) && u.type === 'cutscene') || fnHits.some((h) => h.sound === e.path && /emit/.test(h.text));
			if (positional && stereo(e) && !e.everywhere) p.push({ level: 'warn', e, what: `${name(e)} est stéréo mais joué en un point : il ne baissera pas avec la distance`, fix: ['Passer en mono'] });
			for (const v of e.variants) if (e.kind === 'voice' && v.lufs > -12) p.push({ level: 'warn', e, what: `${name(e)} : ${v.lufs} LUFS, 7 dB plus fort que les autres voix`, fix: ['Normaliser'] });
		}
		p.push({ level: 'warn', e: byPath('music/combat_boss_intro'), what: 'combat_boss_intro : 0,6 s de silence à la fin, entendu avant la boucle', fix: ['Couper le silence'] });
		for (const c of cutscenes) for (const d of c.dialogue) if (!byPath(d.voice)) p.push({ level: 'err', e: null, what: `Cinématique « ${c.name} » : voix inconnue mapcraft:${d.voice}`, fix: ['Choisir un son…'] });
		for (const o of orphans) p.push({ level: 'info', e: null, what: `Fichier orphelin : ${o.file} (${kb(o.kb)})`, fix: ['Affecter…', 'Supprimer'] });
		return p;
	}

	// ---- waveform ----------------------------------------------------------------------------------------------------
	function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
	const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7);
	function peaks(seedStr, kind, n) {
		const r = rng(hash(seedStr)); const out = [];
		let syl = 0;
		for (let i = 0; i < n; i++) {
			const u = i / n; let v;
			if (kind === 'music') v = 0.35 + 0.35 * Math.sin(u * 9 + r()) ** 2 + 0.3 * r() * (u > 0.08 ? 1 : u / 0.08);
			else if (kind === 'ambience') v = 0.28 + 0.18 * r() + 0.08 * Math.sin(u * 20);
			else if (kind === 'voice') { if (syl === 0) syl = r() < 0.3 ? -Math.floor(r() * 4) - 1 : Math.floor(r() * 6) + 2; v = syl > 0 ? 0.3 + 0.6 * r() : 0.03; syl += syl > 0 ? -1 : 1; }
			else v = Math.exp(-u * (kind === 'ui' ? 9 : 5)) * (0.6 + 0.4 * r()) + 0.02;
			out.push(Math.min(1, v));
		}
		return out;
	}
	function waveSvg(seedStr, kind, n, h = 40) {
		const p = peaks(seedStr, kind, n); const w = 3;
		const bars = p.map((v, i) => `<rect x="${i * w}" y="${(h - Math.max(1, v * h)) / 2}" width="${w - 1}" height="${Math.max(1, v * h)}" rx=".5"/>`).join('');
		return `<svg viewBox="0 0 ${n * w} ${h}" preserveAspectRatio="none"><g class="base">${bars}</g><g class="played" style="clip-path:inset(0 100% 0 0)">${bars}</g></svg>`;
	}
	// <div class="wave" data-wave="<event id>" data-n="160">: drawn and kept in sync with the player.
	function wave(el, e, opts = {}) {
		const v = e.variants[opts.variant ?? 0] ?? e.variants[0];
		el.classList.add('wave'); el.dataset.wave = e.id; el.style.setProperty('--c', kindOf(e).c);
		let html = waveSvg((v.file || v.event) + e.id, e.kind, opts.n ?? 160, opts.h ?? 40);
		if (opts.loop && e.intro) html += `<div class="loopmark" style="left:0"><span>boucle</span></div>`;
		el.innerHTML = html + '<div class="ph-line" style="display:none"></div>';
		el.onclick = (ev2) => { const r = el.getBoundingClientRect(); play(e.id, opts.variant ?? 0, ((ev2.clientX - r.left) / r.width) * len(e)); };
		syncWaves();
	}

	// ---- fake player -------------------------------------------------------------------------------------------------
	const P = { id: null, variant: 0, t: 0, len: 0, loop: false, t0: 0, playing: false };
	function play(id, variant = 0, from = 0) {
		const e = ev(id); if (!e) return;
		const v = e.variants[variant]; const l = v?.len || len(e) || 1;
		Object.assign(P, { id, variant, len: l, t: from, t0: performance.now() - from * 1000, playing: true });
		emit('play'); tick();
	}
	function stop() { P.playing = false; P.t = 0; emit('play'); syncWaves(); }
	function toggle(id, variant = 0) { if (P.playing && P.id === id) stop(); else play(id, variant); }
	function randomVariant(id) { const e = ev(id); const tot = e.variants.reduce((a, v) => a + v.weight, 0); let x = Math.random() * tot; let i = 0; for (; i < e.variants.length - 1; i++) { x -= e.variants[i].weight; if (x <= 0) break; } S.variant = i; play(id, i); emit('variant'); }
	function tick() {
		if (!P.playing) return;
		P.t = (performance.now() - P.t0) / 1000;
		if (P.t >= P.len) { if (P.loop) { P.t0 = performance.now(); P.t = 0; } else { stop(); return; } }
		syncWaves(); requestAnimationFrame(tick);
	}
	function syncWaves() {
		document.querySelectorAll('[data-wave]').forEach((el) => {
			const mine = P.playing && String(P.id) === el.dataset.wave;
			const u = mine ? Math.min(1, P.t / P.len) : 0;
			const g = el.querySelector('.played'); if (g) g.style.clipPath = `inset(0 ${100 - u * 100}% 0 0)`;
			const ph = el.querySelector('.ph-line'); if (ph) { ph.style.display = mine ? '' : 'none'; ph.style.left = u * 100 + '%'; }
		});
		document.querySelectorAll('[data-ptime]').forEach((el) => { el.textContent = P.playing ? `${fmtT(P.t)} / ${fmtT(P.len)}` : '0:00.0 / ' + fmtT(len(ev(S.sel)) || 0); });
		document.querySelectorAll('[data-play]').forEach((b) => { const on2 = P.playing && String(P.id) === b.dataset.play; b.classList.toggle('on', on2); b.innerHTML = on2 ? ico.stop : ico.play; });
		document.querySelectorAll('.strip').forEach((s) => { const i = s.querySelector('.vu i'); if (i) i.style.height = (P.playing && ev(P.id)?.kind === s.dataset.kind ? 35 + Math.random() * 45 : 0) + '%'; });
	}
	const playBtn = (id, variant = 0) => `<button class="playbtn" data-play="${id}" data-variant="${variant}" title="Écouter">${ico.play}</button>`;
	document.addEventListener('click', (e2) => {
		const b = e2.target.closest('[data-play]');
		if (b) { e2.stopPropagation(); toggle(Number(b.dataset.play), Number(b.dataset.variant || 0)); }
		const c = e2.target.closest('[data-copy]');
		if (c) { e2.stopPropagation(); toast('Copié : ' + c.dataset.copy); }
	}, true);

	function toast(msg) {
		const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = msg;
		document.body.append(t); setTimeout(() => t.remove(), 2200);
	}

	// ---- inspector sections (shared by every layout) -----------------------------------------------------------------
	const opt = (v, cur, label = v) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(label)}</option>`;
	const kindSeg = (e) => `<div class="seg" style="width:100%">${Object.entries(KINDS).map(([k, d]) => `<button class="${e.kind === k ? 'on' : ''}" data-kind="${k}" style="${e.kind === k ? `box-shadow:inset 0 -2px ${d.c}` : ''}">${k === 'ui' ? 'UI' : d.label}</button>`).join('')}</div>`;
	const sections = {
		general(e) {
			const vanilla = e.path.includes(':');
			return `<div class="prop"><label>Identifiant</label><div class="row"><input class="mono" value="${esc(e.path)}"></div></div>
			<div class="prop"><label></label><div class="hint mono">${esc(full(e))}</div></div>
			<div class="field" style="margin:2px 0 6px"><span class="l">Type</span>${kindSeg(e)}</div>
			<div class="prop"><label>Source</label><select>${SOURCES.map((s) => opt(s, e.source, s + (s === KINDS[e.kind].src ? ' (défaut)' : ''))).join('')}</select></div>
			<div class="prop"><label>Sous-titre</label><input value="${esc(e.subtitle)}" placeholder="aucun : pas de sous-titre"></div>
			${vanilla ? `<div class="prop"><label>Remplacer</label><label class="check" style="margin:0"><input type="checkbox" ${e.replace ? 'checked' : ''}> remplace le son vanilla</label></div>` : ''}`;
		},
		playback(e) {
			const loopable = e.kind === 'music' || e.kind === 'ambience';
			return `${loopable ? `<div class="prop"><label>Boucle</label><label class="check" style="margin:0"><input type="checkbox" ${e.loop ? 'checked' : ''}> rejouer à la fin</label></div>` : ''}
			${e.kind === 'music' ? `<div class="prop"><label>Intro</label><select>${opt('', e.intro, '— aucune')}${events.filter((x) => x.kind === 'music' && x !== e).map((x) => opt(x.path, e.intro)).join('')}</select></div>` : ''}
			<div class="prop"><label>Portée</label><div class="row"><input type="range" min="4" max="64" value="${e.range}" style="flex:1"><span class="mono" style="width:64px;text-align:right;white-space:nowrap">${e.range} blocs</span></div></div>
			<div class="prop"><label>Partout</label><label class="check" style="margin:0"><input type="checkbox" ${e.everywhere ? 'checked' : ''}> audible hors de portée</label></div>
			${e.kind === 'music' ? `<div class="prop"><label>Disque</label><label class="check" style="margin:0"><input type="checkbox" ${e.disc ? 'checked' : ''}> ${ico.disc} jouable en jukebox</label></div>` : ''}`;
		},
		dialogue(e) {
			if (e.kind !== 'voice') return '';
			return `<div class="prop"><label>Personnage</label><input value="${esc(e.speaker)}" placeholder="narrateur"></div>
			<div class="field"><span class="l">Réplique</span><textarea rows="3">${esc(e.text)}</textarea><span class="hint">Affichée par <code>sound/say</code> et dans les cinématiques qui utilisent cette voix.</span></div>`;
		},
		variants(e) {
			return `<div class="var head"><span></span><span>Fichier</span><span>Poids</span><span>Volume</span><span>Hauteur</span><span></span></div>
			${e.variants.map((v, i) => `<div class="var ${S.variant === i ? 'on' : ''}" data-var="${i}">${v.event || v.missing ? '<span></span>' : playBtn(e.id, i)}
				<span class="nm ${v.event ? 'mono faint' : v.missing ? 'mono' : 'mono'}" title="${esc(v.file || v.event)}" style="${v.missing ? 'color:var(--danger)' : ''}">${v.event ? '→ ' + esc(v.event) : esc(name({ path: v.file }))}${v.missing ? ' (manquant)' : ''}${!v.event && v.ch === 2 ? ' <span class="chip" style="line-height:14px">stéréo</span>' : ''}</span>
				<input value="${v.weight}"><input value="${v.volume.toFixed(2)}"><input value="${v.pitch.toFixed(2)}">
				<button class="btn xs icon ghost" title="Retirer">${ico.x}</button></div>`).join('')}
			<div class="row" style="margin-top:6px;flex-wrap:wrap"><button class="btn xs">${ico.plus}Fichier…</button><button class="btn xs">${ico.plus}Événement…</button><button class="btn xs" data-jitter title="Ajoute des copies du fichier sélectionné avec une hauteur décalée">${ico.dice}Variations de hauteur</button><label class="check" style="margin:0 0 0 auto"><input type="checkbox" ${e.variants.some((v) => v.stream) ? 'checked' : ''}> stream</label></div>`;
		},
		file(e) {
			const v = e.variants[S.variant] ?? e.variants[0];
			if (v.event) return `<div class="hint">Cette variante renvoie à l'événement <code>${esc(v.event)}</code>.</div>`;
			return `<div class="row" style="flex-wrap:wrap;gap:4px">
				<span class="chip">${v.codec}</span><span class="chip ${v.ch === 2 && e.kind === 'sfx' ? 'warn' : ''}">${v.ch === 1 ? 'mono' : 'stéréo'}</span>
				<span class="chip">${(v.rate / 1000).toFixed(1).replace('.', ',')} kHz</span><span class="chip">${fmt(v.len)}</span><span class="chip">${kb(v.kb)}</span>
				<span class="chip ${v.lufs > -12 ? 'warn' : ''}">${v.lufs} LUFS</span></div>
				<div class="row" style="margin-top:6px;flex-wrap:wrap"><button class="btn xs">Remplacer le fichier…</button>${v.ch === 2 ? '<button class="btn xs">Passer en mono</button>' : ''}<button class="btn xs">Normaliser</button><button class="btn xs">Couper le silence</button></div>`;
		},
		usedBy(e) {
			const u = usedBy(e);
			if (!u.length) return '<div class="hint">Utilisé nulle part. Les commandes ci-dessous le jouent depuis un fichier.</div>';
			return u.map((x) => `<div class="use" title="${esc(x.note ?? 'Ouvrir')}">${ico[x.icon]}<span>${esc(x.label)}</span><span class="where">${esc(x.where)}</span></div>`).join('');
		},
		commands(e) {
			const p = e.path;
			const c = [`function mapcraft:sound/play {sound:"${p}"}`, `function mapcraft:sound/emit {sound:"${p}"}`];
			if (e.kind === 'voice') c.unshift(`function mapcraft:sound/say {sound:"${p}"}`);
			if (e.kind === 'music') c.unshift(`function mapcraft:sound/music/play {id:${e.id}}`);
			if (e.kind === 'ambience') c.unshift(`function mapcraft:sound/ambience/play {id:${e.id}}`);
			c.push(`playsound ${full(e)} ${e.source} @s`);
			return c.map((x) => `<div class="cmd"><code title="${esc(x)}">${esc(x)}</code><button class="btn xs icon ghost" data-copy="${esc(x)}" title="Copier">${ico.copy}</button></div>`).join('');
		},
	};
	function bindInspector(root) {
		root.querySelectorAll('[data-kind]').forEach((b) => b.onclick = () => { ev(S.sel).kind = b.dataset.kind; ev(S.sel).source = KINDS[b.dataset.kind].src; emit('edit'); });
		root.querySelectorAll('[data-var]').forEach((r) => r.addEventListener('click', (x) => { if (x.target.closest('input,button')) return; S.variant = Number(r.dataset.var); emit('variant'); }));
		root.querySelectorAll('[data-jitter]').forEach((b) => b.onclick = () => {
			const e = ev(S.sel); const v = e.variants[S.variant]; if (!v || v.event) return;
			e.variants.splice(S.variant + 1, 0, { ...v, pitch: 0.92 }, { ...v, pitch: 1.08 });
			toast(`2 variantes ajoutées (hauteur 0,92 et 1,08) pour ${esc(name({ path: v.file }))}`); emit('edit');
		});
		root.querySelectorAll('.sec>h4').forEach((h) => h.onclick = () => h.parentElement.classList.toggle('closed'));
	}
	// Godot-like inspector: every section as a foldout.
	function inspector(el, o = {}) {
		const draw = () => {
			const e = ev(S.sel);
			if (!e) { el.innerHTML = '<div class="empty">Aucun son sélectionné</div>'; return; }
			const sec = (id, title, body, extra = '') => body && !o.skip?.includes(id) ? `<div class="sec ${o.closed?.includes(id) ? 'closed' : ''}"><h4><span class="tw">▾</span>${title}<small>${extra}</small></h4><div>${body}</div></div>` : '';
			const u = usedBy(e).length;
			el.innerHTML = `${o.header === false ? '' : `<div class="ph"><span>Inspecteur</span><span class="row" style="gap:4px">${kdot(e.kind)}<span class="mono" style="text-transform:none;letter-spacing:0">${esc(name(e))}</span></span></div>`}
				${sec('general', 'Événement', sections.general(e))}
				${sec('dialogue', 'Dialogue', sections.dialogue(e))}
				${sec('variants', 'Variantes', sections.variants(e), e.variants.length + ' · tirage au poids')}
				${sec('file', 'Fichier sélectionné', sections.file(e))}
				${sec('playback', 'Lecture en jeu', sections.playback(e))}
				${sec('used', 'Utilisé par', sections.usedBy(e), u || '')}
				${sec('cmd', 'Commandes', sections.commands(e))}`;
			bindInspector(el); syncWaves();
		};
		on((why) => why !== 'play' && draw()); draw();
	}

	// ---- trees and filters -------------------------------------------------------------------------------------------
	function folders() {
		const f = new Map();
		for (const e of events) { const k = folder(e); if (!f.has(k)) f.set(k, []); f.get(k).push(e); }
		return [...f.entries()].sort(([a], [b]) => (a === 'vanilla') - (b === 'vanilla') || a.localeCompare(b));
	}
	const match = (e) => (!S.kindFilter || e.kind === S.kindFilter) && (!S.q || (e.path + ' ' + e.subtitle + ' ' + e.text + ' ' + e.speaker).toLowerCase().includes(S.q.toLowerCase()));

	// ---- import dialog -----------------------------------------------------------------------------------------------
	const IMPORT = [
		{ f: 'pas_gravier_01.wav', fmt: 'WAV', ch: 2, len: 0.42, kind: 'sfx', to: 'sfx/pas/gravier', grp: 'g1' },
		{ f: 'pas_gravier_02.wav', fmt: 'WAV', ch: 2, len: 0.39, kind: 'sfx', to: 'sfx/pas/gravier', grp: 'g1' },
		{ f: 'pas_gravier_03.wav', fmt: 'WAV', ch: 2, len: 0.44, kind: 'sfx', to: 'sfx/pas/gravier', grp: 'g1' },
		{ f: 'pas_gravier_04.wav', fmt: 'WAV', ch: 2, len: 0.41, kind: 'sfx', to: 'sfx/pas/gravier', grp: 'g1' },
		{ f: 'porte_cave.ogg', fmt: 'Ogg Vorbis', ch: 2, len: 1.8, kind: 'sfx', to: 'sfx/porte/cave' },
		{ f: 'garde_alerte.mp3', fmt: 'MP3', ch: 1, len: 2.2, kind: 'voice', to: 'voice/garde/alerte' },
		{ f: 'theme_tempete.flac', fmt: 'FLAC', ch: 2, len: 174, kind: 'music', to: 'music/theme_tempete' },
		{ f: 'vagues_loin.ogg', fmt: 'Ogg Opus', ch: 2, len: 41, kind: 'ambience', to: 'ambience/vagues_loin' },
		{ f: 'clic_doux.ogg', fmt: 'Ogg Vorbis', ch: 1, len: 0.1, kind: 'ui', to: 'ui/clic_doux' },
	];
	function importDialog(target) {
		const o = { mono: true, trim: true, norm: true, q: 5, group: true };
		const scrim = document.createElement('div'); scrim.className = 'scrim';
		const action = (r) => {
			const conv = r.fmt !== 'Ogg Vorbis' || (o.mono && r.ch === 2 && (r.kind === 'sfx' || r.kind === 'voice')) || o.trim || o.norm;
			return conv ? 'Convertir' : 'Copier tel quel';
		};
		const draw = () => {
			const rows = IMPORT.map((r, i) => {
				const first = r.grp && IMPORT.findIndex((x) => x.grp === r.grp) === i;
				const grpRow = first && o.group ? `<tr class="grp"><td colspan="7">⧉ 4 fichiers <b>pas_gravier_01…04</b> → un son <span class="mono">sfx/pas/gravier</span>, 4 variantes <button class="btn xs" data-ungroup style="margin-left:8px">Séparer</button></td></tr>` : '';
				const to = r.grp && !o.group ? r.to + '_0' + (i + 1) : r.to;
				const mono = o.mono && r.ch === 2 && (r.kind === 'sfx' || r.kind === 'voice');
				return grpRow + `<tr><td class="mono" style="${r.grp && o.group ? 'padding-left:22px' : ''}">${esc(r.f)}</td>
				<td><span class="chip ${r.fmt === 'Ogg Vorbis' ? 'ok' : 'info'}">${r.fmt}</span></td>
				<td>${r.ch === 1 ? 'mono' : 'stéréo'}${mono ? ' → <b>mono</b>' : ''}</td><td class="num">${fmt(r.len)}</td>
				<td><select style="width:110px">${Object.entries(KINDS).map(([k, d]) => opt(k, r.kind, d.label)).join('')}</select></td>
				<td><input class="mono" value="${esc(to)}" style="width:170px"></td>
				<td><span data-prog="${i}">${action(r)}</span></td></tr>`;
			}).join('');
			scrim.innerHTML = `<div class="dlg"><header>${ico.import}<b>Importer 9 fichiers</b><span class="muted" style="font-size:12px">dans ${esc(target || 'les dossiers proposés')}</span><span class="grow"></span><button class="btn icon ghost" data-close>${ico.x}</button></header>
			<div class="body"><div class="row" style="gap:16px;flex-wrap:wrap;margin-bottom:10px">
				<label class="check" style="margin:0"><input type="checkbox" data-o="mono" ${o.mono ? 'checked' : ''}> Mono pour bruitages et voix</label>
				<label class="check" style="margin:0"><input type="checkbox" data-o="trim" ${o.trim ? 'checked' : ''}> Couper les silences (&lt; −50 dB)</label>
				<label class="check" style="margin:0"><input type="checkbox" data-o="norm" ${o.norm ? 'checked' : ''}> Normaliser selon le type</label>
				<label class="check" style="margin:0"><input type="checkbox" data-o="group" ${o.group ? 'checked' : ''}> Regrouper les numéros en variantes</label>
				<span class="row" style="font-size:12px">Qualité Vorbis <input type="range" min="2" max="9" value="${o.q}" style="width:80px" data-o="q"> <b>${o.q}</b></span></div>
			<div class="tbl" style="border:1px solid var(--border);border-radius:6px"><table><thead><tr><th>Fichier</th><th>Format</th><th>Canaux</th><th>Durée</th><th>Type</th><th>Identifiant</th><th>Action</th></tr></thead><tbody>${rows}</tbody></table></div>
			<div class="hint" style="margin-top:8px">Les fichiers non-Vorbis et ceux qu'une option modifie sont décodés puis réencodés en Ogg Vorbis dans l'app (encodeur WASM). Un .ogg Vorbis sans changement est copié tel quel. Le fichier d'origine n'est pas gardé.</div></div>
			<footer><span class="muted" style="font-size:12px">${o.group ? '6 sons' : '9 sons'} · ~4,1 Mo ajoutés au pack</span><span class="grow"></span><button class="btn" data-close>Annuler</button><button class="btn primary" data-go>Importer</button></footer></div>`;
			scrim.querySelectorAll('[data-close]').forEach((b) => b.onclick = () => scrim.remove());
			scrim.querySelectorAll('[data-o]').forEach((i) => i.oninput = () => { o[i.dataset.o] = i.type === 'checkbox' ? i.checked : Number(i.value); draw(); });
			scrim.querySelector('[data-ungroup]')?.addEventListener('click', () => { o.group = false; draw(); });
			scrim.querySelector('[data-go]').onclick = go;
		};
		const go = () => {
			scrim.querySelector('[data-go]').disabled = true;
			let i = 0;
			const step = () => {
				if (i >= IMPORT.length) { finish(); return; }
				const cell = scrim.querySelector(`[data-prog="${i}"]`); const conv = cell.textContent === 'Convertir';
				cell.innerHTML = conv ? '<span class="prog"><i></i></span> encodage' : 'copie…';
				const bar = cell.querySelector('.prog i'); let p = 0;
				const t = setInterval(() => { p += conv ? 14 + (IMPORT[i].len > 30 ? -8 : 0) : 50; if (bar) bar.style.width = Math.min(100, p) + '%'; if (p >= 100) { clearInterval(t); cell.innerHTML = '<span class="chip ok">✓ fait</span>'; i++; step(); } }, 40);
			};
			step();
		};
		const finish = () => {
			const made = [];
			const groups = o.group ? [IMPORT.slice(0, 4), ...IMPORT.slice(4).map((x) => [x])] : IMPORT.map((x) => [x]);
			for (const g of groups) {
				const r = g[0]; const mono = o.mono && (r.kind === 'sfx' || r.kind === 'voice');
				const path = o.group || !r.grp ? r.to : r.to + '_0' + (IMPORT.indexOf(r) + 1);
				const e = E(path, r.kind, g.map((x, j) => F(g.length > 1 ? `${r.to}_0${j + 1}` : path, x.len, { ch: mono ? 1 : x.ch, stream: x.len > 10 })), r.kind === 'voice' ? { speaker: 'Garde', text: '' } : {});
				events.push(e); made.push(e);
			}
			scrim.remove(); select(made[0].id); toast(`${made.length} sons importés · <b>sfx/pas/gravier</b> sélectionné`);
		};
		draw(); document.body.append(scrim);
	}

	// ---- music lists, areas, map, mixer, problems --------------------------------------------------------------------
	function listEditor(el) {
		const draw = () => {
			const l = list(S.list);
			const total = l.tracks.reduce((a, p) => a + len(byPath(p)), 0) + l.gap * l.tracks.length;
			let x = 0;
			const blocks = l.tracks.map((p) => { const e = byPath(p); const w = len(e) / total * 100; const gx = (x += w); x += l.gap / total * 100; return `<div title="${esc(name(e))} · ${fmt(len(e))}" style="position:absolute;left:${gx - w}%;width:${w}%;top:3px;bottom:3px;border-radius:3px;background:color-mix(in srgb,var(--k-music) 45%,transparent);border-left:3px solid var(--k-music);font-size:11px;padding:3px 6px;color:var(--text);overflow:hidden;white-space:nowrap">${esc(name(e))}</div>`; }).join('');
			el.innerHTML = `<div class="row" style="padding:8px 10px;gap:10px;flex-wrap:wrap;border-bottom:1px solid var(--border)">
				<input value="${esc(l.name)}" style="width:150px;font-weight:600"><span class="chip mono">id ${l.id}</span>
				<div class="seg"><button class="${l.order === 'sequence' ? 'on' : ''}" data-ord="sequence">Dans l'ordre</button><button class="${l.order === 'shuffle' ? 'on' : ''}" data-ord="shuffle">Aléatoire</button></div>
				<label class="check" style="margin:0"><input type="checkbox" ${l.loop ? 'checked' : ''}> boucle</label>
				<span class="row" style="font-size:12px">silence entre pistes <input value="${l.gap}" style="width:44px" class="mono"> s</span>
				<span class="grow"></span><button class="btn xs" data-copy="function mapcraft:sound/music/play {id:${l.id}}">${ico.copy}Commande</button></div>
			<div style="position:relative;height:28px;margin:8px 10px;background:repeating-linear-gradient(135deg,var(--bg-sunken) 0 5px,transparent 5px 10px);border:1px solid var(--border);border-radius:4px" title="Hachures : silence entre pistes">${blocks}</div>
			<div style="padding:0 10px 8px">${l.tracks.map((p, i) => { const e = byPath(p); return `<div class="row" style="height:26px;border-bottom:1px solid var(--border);font-size:12px"><span class="faint" style="cursor:grab">${ico.grip}</span><span class="mono faint" style="width:16px">${i + 1}</span>${playBtn(e.id)}<span class="mono" style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis">${esc(p)}</span>${e.intro ? '<span class="chip">intro</span>' : ''}<span class="mono faint">${fmt(len(e))}</span><button class="btn xs icon ghost" data-mv="${i}:-1">${ico.up}</button><button class="btn xs icon ghost" data-mv="${i}:1">${ico.down}</button><button class="btn xs icon ghost" data-rm="${i}">${ico.x}</button></div>`; }).join('')}
			<div class="row" style="margin-top:6px"><select data-add style="width:240px"><option value="">+ Ajouter une musique…</option>${events.filter((e) => e.kind === 'music' && !l.tracks.includes(e.path)).map((e) => opt(e.path, '')).join('')}</select><span class="hint">Durée d'un tour : ${fmt(total)}</span></div></div>`;
			el.querySelectorAll('[data-ord]').forEach((b) => b.onclick = () => { l.order = b.dataset.ord; draw(); });
			el.querySelectorAll('[data-mv]').forEach((b) => b.onclick = () => { const [i, d] = b.dataset.mv.split(':').map(Number); const j = i + d; if (j < 0 || j >= l.tracks.length) return; [l.tracks[i], l.tracks[j]] = [l.tracks[j], l.tracks[i]]; draw(); });
			el.querySelectorAll('[data-rm]').forEach((b) => b.onclick = () => { l.tracks.splice(Number(b.dataset.rm), 1); draw(); });
			el.querySelector('[data-add]').onchange = (x) => { if (x.target.value) { l.tracks.push(x.target.value); draw(); } };
			syncWaves();
		};
		on((why) => why === 'list' && draw()); draw();
	}
	function listPicker(el) {
		const draw = () => { el.innerHTML = lists.map((l) => `<div class="tn ${S.list === l.id ? 'on' : ''}" data-l="${l.id}" style="padding-left:10px">${ico.list}<span class="nm">${esc(l.name)}</span><small>${l.tracks.length}</small></div>`).join('') + `<div class="tn" style="padding-left:10px;color:var(--text-muted)">${ico.plus}<span>Nouvelle liste</span></div>`; el.querySelectorAll('[data-l]').forEach((n) => n.onclick = () => { S.list = Number(n.dataset.l); emit('list'); draw(); }); };
		draw();
	}
	const musicOptions = (cur) => `${opt('', cur ?? '', '— garder la musique')}<optgroup label="Listes">${lists.map((l) => `<option value="${l.id}" ${cur === l.id ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</optgroup><optgroup label="Musiques">${events.filter((e) => e.kind === 'music').map((e) => opt(e.path, cur)).join('')}</optgroup>`;
	const ambOptions = (cur) => `${opt('', cur ?? '', '— aucune')}${events.filter((e) => e.kind === 'ambience').map((e) => opt(e.path, cur, name(e))).join('')}`;
	function areaTable(el, compact) {
		const draw = () => {
			el.innerHTML = `<table><thead><tr><th>Zone (trigger)</th><th>Musique</th><th>Ambiance</th><th>Priorité</th><th>Bascule</th></tr></thead><tbody>
			${[...areas].sort((a, b) => b.priority - a.priority).map((a) => `<tr class="${S.area === a.id ? 'on' : ''}" data-a="${a.id}"><td>${esc(trig(a.trigger).name)} <span class="mono faint">#${a.trigger}</span></td>
				<td><select>${musicOptions(a.music)}</select></td><td><select>${ambOptions(a.ambience)}</select></td>
				<td><input class="mono" value="${a.priority}" style="width:40px"></td>
				<td><select style="width:${compact ? 110 : 130}px">${opt('end', a.now ? 'now' : 'end', 'fin de piste')}${opt('now', a.now ? 'now' : 'end', 'immédiate')}</select></td></tr>`).join('')}
			<tr><td colspan="5"><button class="btn xs">${ico.plus}Zone sur un trigger…</button> <span class="hint">Hors de toute zone : <b>${esc(list(settings.spawnMusic).name)}</b> (musique par défaut)</span></td></tr></tbody></table>`;
			el.querySelectorAll('[data-a]').forEach((r) => r.addEventListener('click', (x) => { if (x.target.closest('select,input')) return; S.area = Number(r.dataset.a); emit('area'); }));
		};
		on((why) => why === 'area' && draw()); draw();
	}
	const areaColor = (a) => { const m = a.music; return typeof m === 'number' ? ['var(--k-music)', 'var(--kind-trg)', 'var(--gold)', 'var(--danger)'][lists.findIndex((l) => l.id === m) % 4] : m ? 'var(--kind-adv)' : 'var(--text-faint)'; };
	function mapView(el) {
		const draw = () => {
			const zones = triggers.map((t) => { const a = areas.find((x) => x.trigger === t.id); const c = a ? areaColor(a) : 'var(--border-strong)';
				return `<g data-t="${t.id}" style="cursor:pointer"><rect x="${t.x}" y="${t.z}" width="${t.w}" height="${t.h}" rx="2" fill="${a ? `color-mix(in srgb,${c} ${S.area === a?.id ? 30 : 16}%,transparent)` : 'none'}" stroke="${c}" stroke-width="${S.area === a?.id ? 1.6 : 0.8}" ${a ? '' : 'stroke-dasharray="3 2"'}/>
				${t.w > 20 ? `<text x="${t.x + 3}" y="${t.z + 9}" font-size="7" fill="var(--text)">${esc(t.name)}</text>` : ""}${a ? `<text x="${t.x + 3}" y="${t.z + 18}" font-size="6" fill="var(--text-muted)">♪ ${esc(musicName(a.music))}${a.ambience ? ' · ' + esc(name(byPath(a.ambience))) : ''}</text>` : ''}</g>`; }).join('');
			el.innerHTML = `<svg viewBox="0 0 290 180" style="width:100%;height:100%;display:block;background:var(--bg-sunken)"><defs><pattern id="g" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="var(--border)" stroke-width=".4"/></pattern></defs><rect width="290" height="180" fill="url(#g)"/>
				<path d="M0 150 Q60 140 110 170 L110 180 L0 180Z" fill="color-mix(in srgb,var(--accent) 14%,transparent)"/>${zones}
				<g transform="translate(100 100)"><path d="M0-5l1.5 3.5 3.5.3-2.7 2.4.8 3.6L0 3 -3.1 4.8l.8-3.6L-5-1.2l3.5-.3z" fill="var(--gold)"/><text x="6" y="2" font-size="6" fill="var(--text-muted)">spawn</text></g></svg>`;
			el.querySelectorAll('[data-t]').forEach((g) => g.onclick = () => { const a = areas.find((x) => x.trigger === Number(g.dataset.t)); if (a) { S.area = a.id; emit('area'); } });
		};
		on((why) => why === 'area' && draw()); draw();
	}
	function mixer(el) {
		el.innerHTML = `<div class="mixer">${Object.entries(KINDS).map(([k, d]) => `<div class="strip" data-kind="${k}" style="--c:${d.c}"><span class="nm">${d.plural}</span><span class="src">→ ${d.src}</span>
			<div class="fader"><div class="vu"><i style="height:0"></i></div><input type="range" min="0" max="100" value="${k === 'music' ? 70 : 100}"></div>
			<div class="ms"><button class="m" title="Muet">M</button><button class="s" title="Solo">S</button></div></div>`).join('')}
			<div style="flex:1;min-width:160px;font-size:11px;color:var(--text-faint);padding:4px 8px">Mixeur d'écoute : il ne règle que la pré-écoute dans l'app. En jeu, chaque type passe par une source Minecraft (flèche), dont le volume est réglé par le joueur.</div></div>`;
		el.querySelectorAll('.ms button').forEach((b) => b.onclick = () => b.classList.toggle('on'));
	}
	function problemList(el) {
		const p = problems();
		el.innerHTML = p.map((x) => `<div class="prob" ${x.e ? `data-goto="${x.e.id}" style="cursor:pointer"` : ''}><span class="chip ${x.level}">${x.level === 'err' ? 'Erreur' : x.level === 'warn' ? 'Attention' : 'Info'}</span><span class="what">${esc(x.what)}</span>${x.fix.map((f) => `<button class="btn xs">${f}</button>`).join('')}</div>`).join('');
		el.querySelectorAll('[data-goto]').forEach((r) => r.addEventListener('click', (x) => { if (!x.target.closest('button')) select(Number(r.dataset.goto)); }));
	}
	const problemCount = () => { const p = problems(); return { err: p.filter((x) => x.level === 'err').length, warn: p.filter((x) => x.level === 'warn').length, all: p.length }; };

	// small tab helper: <div class="tabs" data-tabs="x"> buttons[data-tab] + panes [data-pane]
	function tabs(root) {
		root.querySelectorAll('[data-tabs]').forEach((t) => {
			const group = t.dataset.tabs;
			t.querySelectorAll('[data-tab]').forEach((b) => b.onclick = () => {
				t.querySelectorAll('[data-tab]').forEach((x) => x.classList.toggle('on', x === b));
				root.querySelectorAll(`[data-pane^="${group}:"]`).forEach((p) => p.style.display = p.dataset.pane === `${group}:${b.dataset.tab}` ? '' : 'none');
			});
		});
	}
	function vanillaToggle(el) {
		const draw = () => { el.className = 'toggle' + (settings.muteVanilla ? ' on' : ''); el.innerHTML = `<i></i>Couper la musique vanilla`; el.title = 'Remplace les 32 musiques minecraft:music.* par du silence (resource pack de la carte)'; };
		el.onclick = () => { settings.muteVanilla = !settings.muteVanilla; draw(); toast(settings.muteVanilla ? 'Musique vanilla coupée : 32 événements remplacés' : 'Musique vanilla rétablie'); };
		draw();
	}

	// #sel=<path>&<tabs group>=<tab>&import&play : lets a screenshot open a given state
	setTimeout(() => {
		for (const [k, v] of new URLSearchParams(location.hash.slice(1))) {
			if (k === 'sel') { const e = byPath(v); if (e) select(e.id); }
			else if (k === 'import') importDialog();
			else if (k === 'play') play(S.sel, 0, len(ev(S.sel)) * 0.4);
			else if (k === 'area') { S.area = Number(v); emit('area'); }
			else if (k === 'list') { S.list = Number(v); emit('list'); }
			else document.querySelector(`[data-tabs="${k}"] [data-tab="${v}"]`)?.click();
		}
	}, 50);

	return { KINDS, events, lists, areas, triggers, cutscenes, fnHits, orphans, settings, S, P, ico, esc, fmt, fmtT, kb, ev, byPath, list, trig, len, size, name, folder, full, kindOf, stereo, totalKb, kdot, kchip, on, emit, select, usedBy, problems, problemCount, wave, waveSvg, play, stop, toggle, randomVariant, syncWaves, playBtn, toast, sections, bindInspector, inspector, folders, match, importDialog, listEditor, listPicker, areaTable, mapView, mixer, problemList, tabs, vanillaToggle, musicName, musicOptions, ambOptions, areaColor };
})();
