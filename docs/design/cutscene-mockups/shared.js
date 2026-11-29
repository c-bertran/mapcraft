'use strict';
// Mockup only: one sample cutscene, shared by the three layouts. Nothing is saved.
const MC = (() => {
	const TICK = 0.05;
	const S = { sel: null, t: 0, pps: 70, playing: false };
	let nextUid = 1;
	const byUid = new Map();
	const reg = (obj, kind, owner) => { obj.uid = nextUid++; byUid.set(obj.uid, { obj, kind, owner }); return obj; };

	const k = (t, x, y, z, rx, ry, tr = 'linear', cut = false) => ({ t, x, y, z, rx, ry, tr, cut });
	const CS = {
		id: 1, name: 'Arrivée au village', description: 'Le joueur découvre le village',
		end: { mode: 'origin', x: 100, y: 64, z: 0, rx: 0, ry: 0 },
		camera: { smooth: true, keys: [
			k(0, 118, 74, -44, -40, 18), k(3, 132, 71, -30, -65, 10, 'ease_in_out'), k(6.5, 148, 69, -20, -95, 4),
			k(7, 90, 67, 12, -150, 0, 'linear', true), k(10, 98, 66, 2, -170, -5, 'ease_out'), k(12, 104, 68, -6, 170, -12)
		] },
		actors: [
			{ name: 'Garde', entity: 'minecraft:villager', data: '{VillagerData:{profession:"minecraft:armorer"}}', from: 2, to: 10, noai: true, silent: true, invul: true, nograv: false,
				keys: [k(2, 140, 64, -22, 90, 0), k(5, 146, 64, -16, 45, 0, 'ease_in_out'), k(9, 146, 64, -8, 0, 0)] },
			{ name: 'Cheval', entity: 'minecraft:horse', data: '{Variant:2}', from: null, to: null, noai: true, silent: true, invul: true, nograv: false,
				keys: [k(0, 126, 64, -34, -60, 0), k(6, 150, 64, -26, -90, 0), k(12, 110, 64, -4, 120, 0)] },
			{ name: 'Bannière', entity: 'minecraft:item_display', data: '{item:{id:"minecraft:red_banner"}}', from: 7, to: null, noai: true, silent: true, invul: true, nograv: true,
				keys: [k(7, 94, 69, 6, 0, 0)] }
		],
		events: [
			{ name: 'start', fixed: 'start', t: 0, to: null, kind: 'file', cmd: '', file: 'start' },
			{ name: 'Titre', t: 0.5, to: null, kind: 'cmd', cmd: 'title @s title {"translate":"map.intro.title","fallback":"Le village"}', file: '' },
			{ name: 'Cloche', t: 4, to: null, kind: 'cmd', cmd: 'playsound minecraft:block.bell.use master @s ~ ~ ~ 1 0.8', file: '' },
			{ name: 'Salut du garde', t: 5.5, to: null, kind: 'file', cmd: '', file: 'salut_garde' },
			{ name: 'end', fixed: 'end', t: 'end', to: null, kind: 'file', cmd: '', file: 'end' },
			{ name: 'during', fixed: 'during', t: 0, to: 'end', kind: 'file', cmd: '', file: 'during' },
			{ name: 'Pétales', t: 7, to: 10, kind: 'cmd', cmd: 'particle minecraft:cherry_leaves ~ ~2 ~ 3 1 3 0 4', file: '' }
		]
	};
	reg(CS, 'cutscene');
	reg(CS.camera, 'camera');
	CS.camera.keys.forEach((e) => reg(e, 'ckey', CS.camera));
	CS.actors.forEach((a) => { reg(a, 'actor'); a.keys.forEach((e) => reg(e, 'akey', a)); });
	CS.events.forEach((e) => reg(e, 'event'));

	const subs = [];
	const on = (fn) => subs.push(fn);
	const emit = (reason, skip) => subs.forEach((f) => f !== skip && f(reason));
	const len = () => CS.camera.keys.at(-1)?.t ?? 0;
	const tOf = (v) => (v === 'end' ? len() : v);
	const snap = (t) => Math.round(t / TICK) * TICK;
	const fmt = (t) => String(+t.toFixed(2));
	const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
	const colors = ['var(--accent)', 'var(--kind-trg)', 'var(--kind-adv)', 'var(--kind-rec)'];
	const color = (a) => colors[CS.actors.indexOf(a) % colors.length];
	const sel = () => byUid.get(S.sel);
	const select = (uid) => { S.sel = uid; emit('sel'); };
	const isSpan = (e) => e.to != null;
	const span = (a) => [tOf(a.from ?? 0), tOf(a.to ?? 'end')];

	const ease = { linear: (u) => u, ease_in: (u) => u * u, ease_out: (u) => 1 - (1 - u) * (1 - u), ease_in_out: (u) => u * u * (3 - 2 * u) };
	function sample(keys, t) {
		if (!keys.length) return null;
		if (t <= keys[0].t) return keys[0];
		for (let i = 0; i < keys.length - 1; i++) {
			const a = keys[i], b = keys[i + 1];
			if (t < b.t) {
				if (b.cut) return a;
				const u = ease[b.tr]((t - a.t) / (b.t - a.t));
				const L = (p) => a[p] + (b[p] - a[p]) * u;
				return { x: L('x'), y: L('y'), z: L('z'), rx: L('rx'), ry: L('ry') };
			}
		}
		return keys.at(-1);
	}

	// Icons (inline, no network)
	const P = {
		cam: '<path d="M3 7h11v10H3zM14 10l6-3v10l-6-3"/>',
		actor: '<circle cx="12" cy="7" r="3.5"/><path d="M5 21c0-4 3-7 7-7s7 3 7 7"/>',
		flag: '<path d="M5 21V4M5 4h12l-3 4 3 4H5"/>',
		repeat: '<path d="M4 12a8 8 0 0 1 14-5l2 2M20 12a8 8 0 0 1-14 5l-2-2M20 4v5h-5M4 20v-5h5"/>',
		play: '<path d="M7 4l13 8-13 8z"/>', pause: '<path d="M7 4v16M17 4v16"/>', first: '<path d="M6 4v16M20 4L9 12l11 8z"/>',
		plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
		game: '<path d="M4 4h16v12H4zM8 20h8M12 16v4"/>', pin: '<path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
		gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
		file: '<path d="M6 3h8l4 4v14H6zM14 3v4h4"/>', copy: '<path d="M8 8h12v12H8zM4 16V4h12"/>', scissors: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8 8l12 12M8 16L20 4"/>'
	};
	const ico = (n) => `<svg class="ico" viewBox="0 0 24 24">${P[n]}</svg>`;

	// ---------- timeline ----------
	function mountTimeline(el, opt = {}) {
		el.classList.add('tl');
		if (opt.compact) el.classList.add('compact');
		const keyEl = (e, c, owner) => `<div class="key${S.sel === e.uid ? ' sel' : ''}" data-uid="${e.uid}" data-drag style="left:${e.t * S.pps}px;--c:${c}" title="${owner} · ${fmt(e.t)} s"></div>`;
		const row = (uid, name, lane, W, c, cls = '') => `<div class="tl-row ${cls}"><div class="tl-name${uid && S.sel === uid ? ' on' : ''}"${uid ? ` data-pick="${uid}"` : ''} style="--c:${c}">${name}</div><div class="tl-lane" style="width:${W}px">${lane}</div></div>`;
		const group = (label, add, W) => `<div class="tl-row group"><div class="tl-name">${label}${add ? `<button class="btn ghost addtrack" data-add="${add}" title="${add === 'actor' ? 'Ajouter un acteur' : 'Ajouter un événement'}">${ico('plus')} ajouter</button>` : ''}</div><div class="tl-lane" style="width:${W}px"></div></div>`;

		function camLane() {
			const ks = CS.camera.keys, c = 'var(--kind-cut)';
			let h = '';
			for (let i = 0; i < ks.length - 1; i++) if (!ks[i + 1].cut) h += `<div class="segl" style="left:${ks[i].t * S.pps}px;width:${(ks[i + 1].t - ks[i].t) * S.pps}px;--c:${c}"></div>`;
			for (const e of ks) if (e.cut) h += `<div class="cut" style="left:${e.t * S.pps}px" title="Coupe : saut de plan"><i>coupe</i></div>`;
			return h + ks.map((e, i) => keyEl(e, c, `Caméra clé ${i + 1}`)).join('');
		}
		function actorLane(a) {
			const c = color(a), [t0, t1] = span(a);
			let h = `<div class="span${a.from == null && a.to == null ? ' dflt' : ''}" style="left:${t0 * S.pps}px;width:${(t1 - t0) * S.pps}px;--c:${c}" title="Présent de ${fmt(t0)} s à ${fmt(t1)} s"></div>`;
			for (let i = 0; i < a.keys.length - 1; i++) h += `<div class="segl" style="left:${a.keys[i].t * S.pps}px;width:${(a.keys[i + 1].t - a.keys[i].t) * S.pps}px;--c:${c}"></div>`;
			return h + a.keys.map((e, i) => keyEl(e, c, `${a.name} clé ${i + 1}`)).join('');
		}
		// Labels that would overlap go on a second line
		const instants = () => {
			let ends = [-1e9, -1e9];
			return CS.events.filter((e) => !isSpan(e)).sort((x, y) => tOf(x.t) - tOf(y.t)).map((e) => {
				const x = tOf(e.t) * S.pps, w = e.name.length * 7 + 16, flip = e.fixed === 'end';
				const x0 = flip ? x - w : x, lv = ends[0] < x0 ? 0 : 1;
				ends[lv] = x0 + w;
				return `<div class="flag${e.fixed ? ' fixed' : ''}${flip ? ' flip' : ''}${S.sel === e.uid ? ' sel' : ''}" data-uid="${e.uid}"${e.fixed ? '' : ' data-drag'} style="left:${x}px;top:${lv ? '52%' : '3px'};bottom:${lv ? '3px' : '52%'};${flip ? 'transform:translateX(-100%)' : ''}"><b></b><span>${esc(e.name)}</span></div>`;
			}).join('');
		};
		const spanEv = (e) => `<div class="span ev${S.sel === e.uid ? ' sel' : ''}" data-uid="${e.uid}" style="left:${tOf(e.t) * S.pps}px;width:${(tOf(e.to) - tOf(e.t)) * S.pps}px;--c:var(--gold)">chaque tick · ${fmt(tOf(e.t))} → ${e.to === 'end' ? 'fin' : fmt(tOf(e.to)) + ' s'}</div>`;

		function render() {
			const L = len(), W = Math.ceil(Math.max(L + 3, 14)) * S.pps;
			el.style.setProperty('--pps', S.pps + 'px');
			const step = S.pps >= 140 ? 0.25 : S.pps >= 60 ? 0.5 : 1;
			let ticks = '';
			for (let t = 0; t * S.pps <= W; t += step) {
				const major = Math.abs(t - Math.round(t)) < 1e-6;
				ticks += `<div class="tick${major ? ' major' : ''}" style="left:${t * S.pps}px">${major ? `<span>${Math.round(t)}s</span>` : ''}</div>`;
			}
			const after = `<div class="after-end" style="left:${L * S.pps}px"></div><div class="endmark" style="left:${L * S.pps}px"></div>`;
			let h = `<div class="tl-row tl-ruler"><div class="tl-name">${fmt(S.t)} s · tick ${Math.round(S.t / TICK)}</div><div class="tl-lane" data-ruler style="width:${W}px">${after}${ticks}</div></div>`;
			h += row(CS.camera.uid, `<span class="dot"></span>${ico('cam')} Caméra`, camLane() + after, W, 'var(--kind-cut)');
			h += group(`Acteurs`, 'actor', W);
			for (const a of CS.actors) h += row(a.uid, `<span class="dot"></span>${esc(a.name)} <small>${esc(a.entity.replace('minecraft:', ''))}</small>`, actorLane(a) + after, W, color(a), 'sub');
			h += group('Événements', 'event', W);
			h += row(null, `${ico('flag')} Ponctuels`, instants() + after, W, 'var(--gold)', 'sub tall');
			for (const e of CS.events.filter(isSpan)) h += row(e.uid, `${ico('repeat')} ${esc(e.name)}`, spanEv(e) + after, W, 'var(--gold)', 'sub');
			el.innerHTML = `<div class="tl-inner" style="width:calc(var(--nw) + ${W}px)">${h}<div class="playhead" style="left:calc(var(--nw) + ${S.t * S.pps}px)"></div></div>`;
		}

		let drag = null;
		el.addEventListener('pointerdown', (ev) => {
			const add = ev.target.closest('[data-add]');
			if (add) return addTrack(add.dataset.add);
			const pick = ev.target.closest('[data-pick]');
			if (pick) return select(+pick.dataset.pick);
			const t = ev.target.closest('[data-uid]');
			const ruler = ev.target.closest('[data-ruler]');
			if (t) {
				const uid = +t.dataset.uid;
				select(uid);
				if (t.hasAttribute('data-drag')) drag = { uid, x: ev.clientX, t0: byUid.get(uid).obj.t };
			} else if (ruler) {
				drag = { ruler: true };
				scrub(ev);
			} else return;
			el.setPointerCapture(ev.pointerId);
			ev.preventDefault();
		});
		const scrub = (ev) => {
			const r = el.querySelector('[data-ruler]').getBoundingClientRect();
			S.t = Math.min(Math.max(snap((ev.clientX - r.left) / S.pps), 0), len());
			emit('time');
		};
		el.addEventListener('pointermove', (ev) => {
			if (!drag) return;
			if (drag.ruler) return scrub(ev);
			const it = byUid.get(drag.uid);
			it.obj.t = Math.max(0, snap(drag.t0 + (ev.clientX - drag.x) / S.pps));
			emit('data');
		});
		el.addEventListener('pointerup', () => {
			if (drag && !drag.ruler) sortAll();
			drag = null;
		});
		el.addEventListener('wheel', (ev) => {
			if (!ev.ctrlKey) return;
			ev.preventDefault();
			zoom(ev.deltaY < 0 ? 1.2 : 1 / 1.2);
		}, { passive: false });
		on(render);
		render();
	}

	function sortAll() {
		CS.camera.keys.sort((a, b) => a.t - b.t);
		CS.actors.forEach((a) => a.keys.sort((x, y) => x.t - y.t));
		emit('data');
	}
	const zoom = (f) => { S.pps = Math.min(Math.max(S.pps * f, 20), 300); emit('zoom'); };

	function addTrack(kind) {
		if (kind === 'actor') {
			const a = reg({ name: 'Acteur ' + (CS.actors.length + 1), entity: 'minecraft:armor_stand', data: '', from: null, to: null, noai: true, silent: true, invul: true, nograv: false, keys: [] }, 'actor');
			const p = sample(CS.camera.keys, S.t);
			a.keys.push(reg(k(snap(S.t), Math.round(p.x), Math.round(p.y) - 2, Math.round(p.z), 0, 0), 'akey', a));
			CS.actors.push(a);
			select(a.uid);
		} else {
			const e = reg({ name: 'Événement', t: snap(S.t), to: null, kind: 'cmd', cmd: 'say …', file: '' }, 'event');
			CS.events.push(e);
			select(e.uid);
		}
	}

	// Adds a key at the playhead on the selected track (the camera by default)
	function addKey() {
		const it = sel();
		const owner = it?.kind === 'actor' ? it.obj : it?.kind === 'akey' ? it.owner : CS.camera;
		const keys = owner.keys, p = sample(keys, S.t) ?? { x: 0, y: 64, z: 0, rx: 0, ry: 0 };
		const t = snap(S.t), same = keys.find((e) => Math.abs(e.t - t) < 1e-6);
		if (same) return select(same.uid);
		const nk = reg(k(t, +p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2), +p.rx.toFixed(1), +p.ry.toFixed(1)), owner === CS.camera ? 'ckey' : 'akey', owner);
		keys.push(nk);
		keys.sort((a, b) => a.t - b.t);
		select(nk.uid);
	}

	function remove() {
		const it = sel();
		if (!it) return;
		if (it.kind === 'ckey' || it.kind === 'akey') it.owner.keys.splice(it.owner.keys.indexOf(it.obj), 1);
		else if (it.kind === 'event' && !it.obj.fixed) CS.events.splice(CS.events.indexOf(it.obj), 1);
		else if (it.kind === 'actor') CS.actors.splice(CS.actors.indexOf(it.obj), 1);
		else return;
		select(null);
	}

	// ---------- inspector ----------
	function mountInspector(el) {
		const num = (f, o, label, step = 0.01) => `<div class="axis"><b>${label}</b><input type="number" step="${step}" data-f="${f}" value="${o[f]}"></div>`;
		const pos = (o) => `<div class="field"><span class="l">Position</span><div class="row">${num('x', o, 'x')}${num('y', o, 'y')}${num('z', o, 'z')}</div></div>
			<div class="field"><span class="l">Rotation</span><div class="row">${num('rx', o, 'yaw', 0.1)}${num('ry', o, 'pitch', 0.1)}</div></div>`;
		const seg = (f, cur, opts) => `<div class="seg">${opts.map(([v, l]) => `<button data-set="${f}" data-v="${v}" class="${String(cur) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
		const chk = (f, o, label, hint = '') => `<label class="check"><input type="checkbox" data-f="${f}" ${o[f] ? 'checked' : ''}><span>${label}${hint ? `<br><span class="hint">${hint}</span>` : ''}</span></label>`;
		const head = (title, del) => `<div class="ph"><span>${title}</span>${del ? `<button class="btn ghost icon danger" data-cmd="remove" title="Supprimer">${ico('trash')}</button>` : ''}</div>`;
		const trans = (o) => `<div class="field"><span class="l">Arrivée sur cette clé</span><select data-f="tr">${[['linear', 'Linéaire'], ['ease_in', 'Accélère'], ['ease_out', 'Ralentit'], ['ease_in_out', 'Accélère puis ralentit']].map(([v, l]) => `<option value="${v}" ${o.tr === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`;
		const time = (o) => `<div class="field"><span class="l">Temps</span><div class="row"><div class="axis"><b>s</b><input type="number" step="0.05" min="0" data-f="t" value="${o.t}"></div><span class="hint" style="align-self:center">tick ${Math.round(o.t / TICK)}</span></div></div>`;

		function body(it) {
			if (!it || it.kind === 'cutscene') {
				const e = CS.end;
				return head('Cinématique') + `<div class="pad">
				<div class="field"><span class="l">Nom</span><input data-o="cs" data-f="name" value="${esc(CS.name)}"></div>
				<div class="field"><span class="l">Description</span><input data-o="cs" data-f="description" value="${esc(CS.description)}"></div>
				<div class="field"><span class="l">Durée</span><span>${fmt(len())} s · ${Math.round(len() / TICK)} ticks <span class="hint">(dernière clé de la caméra)</span></span></div>
				<div class="field"><span class="l">À la fin, le joueur…</span>${seg('end.mode', e.mode, [['origin', 'retour au départ'], ['last', 'reste sur place'], ['point', 'va à un point']])}</div>
				${e.mode === 'point' ? `<div class="field"><div class="row">${num('x', e, 'x')}${num('y', e, 'y')}${num('z', e, 'z')}</div></div><div class="field"><div class="row">${num('rx', e, 'yaw', 0.1)}${num('ry', e, 'pitch', 0.1)}</div></div>` : ''}
				<div class="hr"></div>
				<div class="field"><span class="l">Lancer depuis une fonction</span><div class="row"><input class="mono" readonly value="function mapcraft:cutscene/play {id:${CS.id}}"><button class="btn icon" style="flex:none" title="Copier">${ico('copy')}</button></div></div>
				<div class="field"><span class="l">Arrêter pour un joueur</span><input class="mono" readonly value="function mapcraft:cutscene/stop"></div>
				</div>`;
			}
			const o = it.obj;
			if (it.kind === 'camera') return head(`${ico('cam')} Caméra`) + `<div class="pad">
				${chk('smooth', o, 'Trajet lissé', 'la caméra suit une courbe qui passe par les clés')}
				<div class="field"><span class="l">Clés</span><span>${o.keys.length} clés, ${o.keys.filter((e) => e.cut).length} coupe(s)</span></div>
				<button class="btn" data-cmd="addkey">${ico('plus')} Clé à la tête de lecture</button></div>`;
			if (it.kind === 'ckey' || it.kind === 'akey') {
				const i = it.owner.keys.indexOf(o) + 1, cam = it.kind === 'ckey';
				return head(`${cam ? 'Caméra' : esc(it.owner.name)} · clé ${i}`, true) + `<div class="pad">${time(o)}${pos(o)}${trans(o)}
				${cam ? chk('cut', o, `${ico('scissors')} Coupe`, 'saut de plan : la caméra apparaît ici sans glisser depuis la clé précédente') : ''}
				<button class="btn" data-cmd="fromgame">${ico('game')} Prendre ma position en jeu</button></div>`;
			}
			if (it.kind === 'actor') {
				const custom = o.from != null || o.to != null;
				return head(`${ico('actor')} Acteur`, true) + `<div class="pad">
				<div class="field"><span class="l">Nom</span><input data-f="name" value="${esc(o.name)}"></div>
				<div class="field"><span class="l">Entité</span><input class="mono" list="ents" data-f="entity" value="${esc(o.entity)}"><datalist id="ents"><option value="minecraft:villager"><option value="minecraft:armor_stand"><option value="minecraft:item_display"><option value="minecraft:block_display"><option value="minecraft:text_display"><option value="minecraft:zombie"><option value="minecraft:horse"></datalist></div>
				<div class="field"><span class="l">Données (NBT)</span><textarea rows="3" data-f="data">${esc(o.data)}</textarea><span class="hint">ajoutées à l'invocation, comme dans /summon</span></div>
				<div class="field"><span class="l">Présence</span>${seg('presence', custom ? 'custom' : 'all', [['all', 'toute la cinématique'], ['custom', 'personnalisée']])}</div>
				${custom ? `<div class="field"><div class="row"><div class="axis"><b>de</b><input type="number" step="0.05" min="0" data-f="from" value="${o.from ?? 0}"></div><div class="axis"><b>à</b><input type="number" step="0.05" data-f="to" value="${o.to === 'end' || o.to == null ? '' : o.to}" placeholder="fin"></div></div><span class="hint">vide = jusqu'à la fin</span></div>` : ''}
				<div class="field"><span class="l">Comportement</span>${chk('noai', o, 'Sans IA')}${chk('silent', o, 'Silencieux')}${chk('invul', o, 'Invulnérable')}${chk('nograv', o, 'Sans gravité')}</div>
				<button class="btn" data-cmd="addkey">${ico('plus')} Clé à la tête de lecture</button></div>`;
			}
			if (it.kind === 'event') {
				const fx = o.fixed, sp = isSpan(o);
				const when = fx === 'start' ? 'au début' : fx === 'end' ? 'à la fin' : fx === 'during' ? 'à chaque tick, du début à la fin' : null;
				return head(`${ico(sp ? 'repeat' : 'flag')} Événement${fx ? ' (fixe)' : ''}`, !fx) + `<div class="pad">
				<div class="field"><span class="l">Nom</span><input data-f="name" value="${esc(o.name)}" ${fx ? 'disabled' : ''}></div>
				${when ? `<div class="field"><span class="l">Quand</span><span>${when}</span></div>` : `
				<div class="field"><span class="l">Quand</span>${seg('repeat', sp ? 'span' : 'once', [['once', 'une fois'], ['span', 'à chaque tick']])}</div>
				<div class="field"><div class="row"><div class="axis"><b>${sp ? 'de' : 's'}</b><input type="number" step="0.05" min="0" data-f="t" value="${o.t}"></div>${sp ? `<div class="axis"><b>à</b><input type="number" step="0.05" data-f="to" value="${o.to === 'end' ? '' : o.to}" placeholder="fin"></div>` : ''}</div></div>`}
				<div class="field"><span class="l">Contenu</span>${seg('kind', o.kind, [['cmd', 'commande'], ['file', 'fichier mcfunction']])}</div>
				${o.kind === 'cmd' ? `<div class="field"><textarea rows="4" data-f="cmd">${esc(o.cmd)}</textarea><span class="hint">une commande, sans /</span></div>`
					: `<div class="field"><input class="mono" readonly value="mapcraft-data:cutscene/${CS.id}/${fx ? fx : 'event/' + esc(o.file || 'nouveau')}"><button class="btn" style="margin-top:6px">${ico('file')} Ouvrir dans l'éditeur</button></div>`}
				<div class="field"><span class="l">Exécuté</span><span class="hint">en tant que chaque spectateur, à sa position</span></div></div>`;
			}
			return '';
		}
		function render(reason) {
			if (reason === 'time') return;
			const it = sel();
			// keep focus while typing: only the time field changes on drag
			if (reason === 'data' && el.contains(document.activeElement)) return;
			el.innerHTML = body(it);
		}
		el.addEventListener('input', (ev) => {
			const f = ev.target.dataset.f;
			if (!f) return;
			const it = sel(), o = ev.target.dataset.o === 'cs' ? CS : (!it || it.kind === 'cutscene') ? CS.end : it.obj;
			if (ev.target.type === 'checkbox') o[f] = ev.target.checked;
			else if (ev.target.type === 'number') o[f] = ev.target.value === '' ? (f === 'to' ? 'end' : 0) : +ev.target.value;
			else o[f] = ev.target.value;
			emit('data', render);
		});
		el.addEventListener('change', () => { sortAll(); render('sel'); });
		el.addEventListener('click', (ev) => {
			const b = ev.target.closest('[data-set]');
			if (!b) return;
			const it = sel(), o = it?.obj, v = b.dataset.v;
			if (b.dataset.set === 'end.mode') CS.end.mode = v;
			else if (b.dataset.set === 'presence') { if (v === 'all') { o.from = null; o.to = null; } else { o.from = o.keys[0]?.t ?? 0; o.to = 'end'; } }
			else if (b.dataset.set === 'repeat') o.to = v === 'span' ? Math.min(tOf(o.t) + 2, len()) : null;
			else if (b.dataset.set === 'kind') o.kind = v;
			emit('sel');
		});
		on(render);
		render('sel');
	}

	// ---------- top-down map ----------
	// Mockup terrain (the app would read the world's region files): a village on a hill by a lake
	const R = { x: 40, z: -100, w: 180, h: 160 };
	let reliefUrl = null;
	function relief() {
		if (reliefUrl) return reliefUrl;
		const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
		const noise = (x, z) => {
			const x0 = Math.floor(x), z0 = Math.floor(z), fx = x - x0, fz = z - z0, sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
			const a = hash(x0, z0), b = hash(x0 + 1, z0), c = hash(x0, z0 + 1), d = hash(x0 + 1, z0 + 1);
			return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
		};
		const H = (x, z) => {
			let h = 58 + 14 * noise(x / 48, z / 48) + 6 * noise(x / 18, z / 18) + 2 * noise(x / 6, z / 6);
			h += 4 * Math.exp(-((x - 140) ** 2 + (z + 18) ** 2) / 900); // hill under the village
			h -= 18 * Math.exp(-((x - 75) ** 2 + (z - 20) ** 2) / 700); // lake
			return Math.floor(h);
		};
		const c = document.createElement('canvas');
		c.width = R.w; c.height = R.h;
		const g = c.getContext('2d'), img = g.createImageData(R.w, R.h);
		const house = (x, z) => [[132, -30], [150, -28], [138, -10], [156, -14], [146, -36]].find(([hx, hz]) => x >= hx && x < hx + 7 && z >= hz && z < hz + 6);
		for (let j = 0; j < R.h; j++) for (let i = 0; i < R.w; i++) {
			const x = R.x + i, z = R.z + j, h = H(x, z), hn = H(x, z - 1);
			let col;
			if (house(x, z)) col = (x + z) % 7 === 0 ? [90, 60, 35] : [150, 108, 64];
			else if (h < 62) col = [52, 92, 196].map((v) => v - (62 - h) * 6);
			else if (h < 64) col = [219, 207, 163];
			else if (Math.abs(z + 20 - (x - 140) * 0.1) < 1.2 && x > 110 && x < 165) col = [148, 124, 84]; // dirt path
			else if (h > 79) col = [128, 128, 128];
			else col = hash(x, z) > 0.93 ? [64, 110, 40] : [109, 153, 48];
			const shade = h > hn ? 1.12 : h < hn ? 0.82 : 1;
			const k = (j * R.w + i) * 4;
			img.data[k] = col[0] * shade; img.data[k + 1] = col[1] * shade; img.data[k + 2] = col[2] * shade; img.data[k + 3] = 255;
		}
		g.putImageData(img, 0, 0);
		return reliefUrl = c.toDataURL();
	}

	function mountTopDown(el) {
		el.classList.add('top');
		el.addEventListener('click', (ev) => { if (ev.target.closest('[data-relief]')) { S.relief = !S.relief; render(); } });
		S.relief = true;
		function render() {
			const pts = [...CS.camera.keys, ...CS.actors.flatMap((a) => a.keys)];
			if (!pts.length) { el.innerHTML = ''; return; }
			const xs = pts.map((p) => p.x), zs = pts.map((p) => p.z);
			let x0 = Math.min(...xs) - 8, x1 = Math.max(...xs) + 8, z0 = Math.min(...zs) - 8, z1 = Math.max(...zs) + 8;
			const w = el.clientWidth || 600, h = el.clientHeight || 300;
			const s = Math.min(w / (x1 - x0), h / (z1 - z0));
			const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
			x0 = cx - w / s / 2; x1 = cx + w / s / 2; z0 = cz - h / s / 2; z1 = cz + h / s / 2;
			const px = 1 / s;
			let g = '';
			for (let x = Math.ceil(x0 / 16) * 16; x < x1; x += 16) g += `<line x1="${x}" y1="${z0}" x2="${x}" y2="${z1}"/>`;
			for (let z = Math.ceil(z0 / 16) * 16; z < z1; z += 16) g += `<line x1="${x0}" y1="${z}" x2="${x1}" y2="${z}"/>`;
			// camera path, broken at each cut
			let paths = '', cur = [];
			const ks = CS.camera.keys;
			for (let i = 0, prev = -1; i * TICK <= len() + 1e-9; i++) {
				const t = i * TICK;
				if (cur.length && ks.some((e) => e.cut && e.t > prev + 1e-9 && e.t <= t + 1e-9)) { paths += `<polyline points="${cur.join(' ')}"/>`; cur = []; }
				prev = t;
				const p = sample(ks, t);
				cur.push(`${p.x},${p.z}`);
			}
			if (cur.length) paths += `<polyline points="${cur.join(' ')}"/>`;
			let actors = '';
			for (const a of CS.actors) {
				const c = color(a), line = [];
				if (a.keys.length) for (let t = a.keys[0].t; t <= a.keys.at(-1).t + 1e-9; t += TICK) { const p = sample(a.keys, t); line.push(`${p.x},${p.z}`); }
				actors += `<polyline points="${line.join(' ')}" fill="none" stroke="${c}" stroke-width="${2 * px}" stroke-dasharray="${4 * px} ${3 * px}" opacity=".8"/>`;
				actors += a.keys.map((e) => `<circle data-uid="${e.uid}" cx="${e.x}" cy="${e.z}" r="${(S.sel === e.uid ? 6 : 4) * px}" fill="${c}" stroke="var(--bg-panel)" stroke-width="${1.5 * px}" style="cursor:pointer"/>`).join('');
				const [t0, t1] = span(a);
				if (S.t >= t0 && S.t <= t1 && a.keys.length) {
					const p = sample(a.keys, S.t);
					actors += `<rect x="${p.x - 5 * px}" y="${p.z - 5 * px}" width="${10 * px}" height="${10 * px}" fill="${c}" stroke="var(--text)" stroke-width="${1.5 * px}"/><text x="${p.x + 8 * px}" y="${p.z + 4 * px}" font-size="${11 * px}" fill="var(--text)">${esc(a.name)}</text>`;
				}
			}
			const keys = ks.map((e, i) => `<g data-uid="${e.uid}" style="cursor:pointer"><rect x="${e.x - 5 * px}" y="${e.z - 5 * px}" width="${10 * px}" height="${10 * px}" transform="rotate(45 ${e.x} ${e.z})" fill="var(--kind-cut)" stroke="${S.sel === e.uid ? 'var(--focus)' : 'var(--bg-panel)'}" stroke-width="${(S.sel === e.uid ? 3 : 1.5) * px}"/><text x="${e.x + 8 * px}" y="${e.z - 6 * px}" font-size="${11 * px}" fill="var(--text-muted)">${i + 1}${e.cut ? ' ✂' : ''} · ${fmt(e.t)} s · y ${fmt(e.y)}</text></g>`).join('');
			const c = sample(ks, S.t), yaw = c.rx * Math.PI / 180, dx = -Math.sin(yaw), dz = Math.cos(yaw);
			const L = 14 * px, Wd = 7 * px;
			const cam = `<polygon points="${c.x + dx * L},${c.z + dz * L} ${c.x - dz * Wd},${c.z + dx * Wd} ${c.x + dz * Wd},${c.z - dx * Wd}" fill="var(--danger)"/><line x1="${c.x}" y1="${c.z}" x2="${c.x + dx * 60 * px}" y2="${c.z + dz * 60 * px}" stroke="var(--danger)" stroke-width="${px}" stroke-dasharray="${3 * px} ${3 * px}"/>`;
			el.innerHTML = `<svg viewBox="${x0} ${z0} ${x1 - x0} ${z1 - z0}">
				${S.relief ? `<image href="${relief()}" x="${R.x}" y="${R.z}" width="${R.w}" height="${R.h}" preserveAspectRatio="none" style="image-rendering:pixelated" opacity=".9"/>` : ''}
				<g stroke="${S.relief ? '#000' : 'var(--border-strong)'}" stroke-width="${px}" opacity="${S.relief ? 0.25 : 0.6}">${g}</g>
				<g fill="none" stroke="var(--kind-cut)" stroke-width="${2.5 * px}">${paths}</g>${actors}${keys}${cam}</svg>
				<div class="legend">Vue de dessus · nord en haut · une case = un chunk · caméra ▲ rouge à ${fmt(S.t)} s${S.relief ? ' · terrain simulé (l\'app lira le monde)' : ''}</div>
				<div class="tools"><button class="btn${S.relief ? ' primary' : ''}" data-relief title="Le terrain du monde sous les trajets (simulé dans la maquette)">Relief</button><button class="btn" data-cmd="addkey">${ico('pin')} Clé ici</button></div>`;
		}
		el.addEventListener('pointerdown', (ev) => { const t = ev.target.closest('[data-uid]'); if (t) select(+t.dataset.uid); });
		new ResizeObserver(render).observe(el);
		on(render);
		render();
	}

	// ---------- key table ----------
	function mountTable(el) {
		el.classList.add('tbl');
		const cell = (e, f, step = 0.01) => `<td><input type="number" step="${step}" data-uid="${e.uid}" data-f="${f}" value="${e[f]}"></td>`;
		function render(reason) {
			if (reason === 'time') return;
			if (reason === 'data' && el.contains(document.activeElement)) return;
			const it = sel();
			if (it?.kind === 'event') {
				el.innerHTML = `<div class="ph"><span>Événements</span></div><table><tr><th></th><th>nom</th><th>début</th><th>fin</th><th>contenu</th></tr>${CS.events.map((e, i) => `<tr class="${S.sel === e.uid ? 'on' : ''}" data-row="${e.uid}"><td class="n">${i + 1}</td><td>${esc(e.name)}</td><td>${e.t === 'end' ? 'fin' : fmt(e.t) + ' s'}</td><td>${e.to == null ? '—' : e.to === 'end' ? 'fin' : fmt(e.to) + ' s'}</td><td class="mono" style="font-size:11px">${e.kind === 'cmd' ? esc(e.cmd) : '📄 ' + (e.fixed ?? 'event/' + e.file) + '.mcfunction'}</td></tr>`).join('')}</table>`;
				return;
			}
			const owner = it?.kind === 'actor' ? it.obj : it?.kind === 'akey' ? it.owner : CS.camera, cam = owner === CS.camera;
			el.innerHTML = `<div class="ph"><span>${cam ? 'Caméra' : esc(owner.name)} · ${owner.keys.length} clés</span><button class="btn ghost" data-cmd="addkey">${ico('plus')} clé à ${fmt(S.t)} s</button></div>
			<table><tr><th></th><th>temps (s)</th><th>x</th><th>y</th><th>z</th><th>yaw</th><th>pitch</th><th>arrivée</th>${cam ? '<th>coupe</th>' : ''}<th></th></tr>
			${owner.keys.map((e, i) => `<tr class="${S.sel === e.uid ? 'on' : ''}" data-row="${e.uid}"><td class="n">${i + 1}</td>${cell(e, 't', 0.05)}${cell(e, 'x')}${cell(e, 'y')}${cell(e, 'z')}${cell(e, 'rx', 0.1)}${cell(e, 'ry', 0.1)}
			<td><select data-uid="${e.uid}" data-f="tr">${[['linear', 'linéaire'], ['ease_in', 'accélère'], ['ease_out', 'ralentit'], ['ease_in_out', 'accél. puis ralentit']].map(([v, l]) => `<option value="${v}" ${e.tr === v ? 'selected' : ''}>${l}</option>`).join('')}</select></td>
			${cam ? `<td style="text-align:center"><input type="checkbox" data-uid="${e.uid}" data-f="cut" ${e.cut ? 'checked' : ''}></td>` : ''}
			<td><button class="btn ghost icon" title="Prendre ma position en jeu">${ico('game')}</button></td></tr>`).join('')}</table>`;
		}
		el.addEventListener('input', (ev) => {
			const uid = +ev.target.dataset.uid, f = ev.target.dataset.f;
			if (!uid || !f) return;
			const o = byUid.get(uid).obj;
			o[f] = ev.target.type === 'checkbox' ? ev.target.checked : ev.target.type === 'number' ? +ev.target.value : ev.target.value;
			emit('data', render);
		});
		el.addEventListener('change', () => sortAll());
		el.addEventListener('pointerdown', (ev) => { const r = ev.target.closest('[data-row]'); if (r && S.sel !== +r.dataset.row) { S.sel = +r.dataset.row; emit('row', render); el.querySelectorAll('tr').forEach((t) => t.classList.toggle('on', t.dataset.row === r.dataset.row)); } });
		on(render);
		render('sel');
	}

	// ---------- shared bits ----------
	function mountList(el) {
		const items = [[1, 'Arrivée au village'], [2, 'Fuite du dragon'], [3, 'Générique de fin']];
		el.innerHTML = `<div class="ph"><span>Cinématiques</span><button class="btn ghost icon" title="Nouvelle cinématique">${ico('plus')}</button></div>` +
			items.map(([id, n]) => `<div class="list-item${id === 1 ? ' on' : ''}" data-pick-cs>${ico('cam')} ${n}<small>#${id}</small></div>`).join('');
		el.addEventListener('click', (ev) => { if (ev.target.closest('[data-pick-cs]')) select(null); });
	}
	function mountTime(el) {
		const render = () => { el.textContent = `${fmt(S.t)} / ${fmt(len())} s`; };
		on(render);
		render();
	}

	let last = 0;
	function frame(ts) {
		if (!S.playing) return;
		if (last) S.t += (ts - last) / 1000;
		last = ts;
		if (S.t >= len()) { S.t = len(); S.playing = false; }
		emit('time');
		requestAnimationFrame(frame);
	}
	function play() {
		S.playing = !S.playing;
		if (S.t >= len()) S.t = 0;
		last = 0;
		document.querySelectorAll('[data-cmd=play]').forEach((b) => { b.innerHTML = ico(S.playing ? 'pause' : 'play'); });
		if (S.playing) requestAnimationFrame(frame);
	}
	const cmds = {
		play, first: () => { S.t = 0; emit('time'); }, zoomin: () => zoom(1.25), zoomout: () => zoom(0.8), addkey: addKey, remove,
		options: () => select(CS.uid), fromgame: () => alert('Dans l\'app : la position du joueur arrive par le pont, comme « ajouter un point » aujourd\'hui.'),
		ingame: () => alert('Dans l\'app : lance la cinématique en jeu, à partir de la tête de lecture.')
	};
	document.addEventListener('click', (ev) => { const b = ev.target.closest('[data-cmd]'); if (b && cmds[b.dataset.cmd]) cmds[b.dataset.cmd](); });
	document.addEventListener('keydown', (ev) => {
		if (ev.target.closest('input,textarea,select')) return;
		if (ev.code === 'Space') { ev.preventDefault(); play(); }
		if (ev.key === 'Delete') remove();
		if (ev.key === 'k') addKey();
	});

	return { CS, S, ico, mountTimeline, mountInspector, mountTopDown, mountTable, mountList, mountTime, sample, len };
})();
