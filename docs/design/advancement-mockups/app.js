// Shared logic of progress.html and detector.html. Nothing is saved.
'use strict';
const MODE = document.body.dataset.mode; // 'progress' | 'detector'
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const adv = (id) => ADV.find((a) => a.id === id);
const kids = (id) => ADV.filter((a) => a.kind === 'progress' && a.parent === id);
const rootOf = (a) => { while (a.parent) a = adv(a.parent); return a; };
const titleOf = (a) => a.display?.title || a.name;
// is `id` the node `anc` or inside its branch
const inBranch = (id, anc) => { let a = adv(id); while (a) { if (a.id === anc) return true; a = a.parent ? adv(a.parent) : null; } return false; };
const NAME_RE = /^[a-z0-9_]{1,32}$/;
let sel = MODE === 'progress' ? 1 : 9;
let OPEN = { adv: true, display: true, crit: true, req: true, rew: false, evt: true, used: false, json: false };

// ---------- icons and frames ----------
function iconOf(id) {
	const k = bare(id); let h = 0; for (const ch of k) h = (h * 31 + ch.charCodeAt(0)) % 360;
	return { c: ICON_C[k] || `hsl(${h} 45% 48%)`, ch: (k[0] || '?').toUpperCase() };
}
const iconHtml = (id) => { const i = iconOf(id); return `<span class="ic" style="--c:${i.c}">${i.ch}</span>`; };
function shapeEl(frame, s) {
	if (frame === 'challenge') { const c = s * 0.2; return `<polygon class="shape f-challenge" points="${c},0 ${s - c},0 ${s},${c} ${s},${s - c} ${s - c},${s} ${c},${s} 0,${s - c} 0,${c}"/>`; }
	return `<rect class="shape f-${frame}" width="${s}" height="${s}" rx="${frame === 'goal' ? s * 0.34 : s * 0.08}"/>`;
}
const frameIcon = (frame) => `<svg class="fi" viewBox="-1 -1 14 14">${shapeEl(frame, 12)}</svg>`;

// ---------- toast / dialog ----------
function toast(msg, undo) {
	$$('.toast').forEach((t) => t.remove());
	const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button class="btn xs primary">Annuler</button>' : ''}`;
	document.body.append(t);
	if (undo) $('button', t).onclick = () => { undo(); t.remove(); };
	setTimeout(() => t.remove(), 5000);
}
function snapshot() { const s = JSON.stringify(ADV), keep = sel; return () => { ADV.splice(0, ADV.length, ...JSON.parse(s)); sel = keep; render(); }; }

// ---------- list ----------
function matches(a, q) { return !q || [titleOf(a), a.name, String(a.id), a.criteria.map((c) => TRIG[c.trigger]?.label ?? c.trigger).join(' ')].join(' ').toLowerCase().includes(q); }
function listRows(a, depth, q) {
	const sub = kids(a.id).map((k) => listRows(k, depth + 1, q)).join('');
	if (!matches(a, q) && !sub) return '';
	return `<div class="tn ${a.id === sel ? 'on' : ''}" data-a="${a.id}" style="padding-left:${10 + depth * 14}px">${frameIcon(a.display.frame)}<span class="nm">${esc(titleOf(a))}</span><small>#${a.id}</small></div>${sub}`;
}
function list() {
	const q = $('#q').value.trim().toLowerCase();
	const roots = ADV.filter((a) => a.kind === 'progress' && !a.parent);
	const dets = ADV.filter((a) => a.kind === 'detector' && matches(a, q));
	$('#list').innerHTML = `<div class="grp"><span class="kdot" style="--c:var(--kind-adv)"></span>Onglets<span class="faint">${roots.length}</span></div>`
		+ roots.map((r) => listRows(r, 0, q)).join('')
		+ `<div class="grp"><span class="kdot" style="--c:var(--kind-adv)"></span>Détecteurs<span class="faint">${dets.length}</span></div>`
		+ dets.map((a) => { const n = flowsOf(a.id).length; return `<div class="tn ${a.id === sel ? 'on' : ''}" data-a="${a.id}" style="padding-left:10px"><span class="ic" style="--c:var(--kind-adv);width:13px;height:13px;font-size:8px">⚡</span><span class="nm">${esc(TRIG[a.criteria[0].trigger]?.label ?? a.criteria[0].trigger)} · ${esc(a.name)}</span><span class="cnt"><span class="chip ${n ? 'info' : ''}" title="Flux à l'écoute">${n}</span></span><small>#${a.id}</small></div>`; }).join('');
}

// ---------- canvas (progress) ----------
function layout(root) {
	const pos = {}; let leaf = 0;
	const walk = (a, d) => { const k = kids(a.id); if (!k.length) { pos[a.id] = { d, y: leaf++ }; return; } k.forEach((c) => walk(c, d + 1)); pos[a.id] = { d, y: (pos[k[0].id].y + pos[k[k.length - 1].id].y) / 2 }; };
	walk(root, 0); return pos;
}
function canvas() {
	const a = adv(sel), root = rootOf(a), pos = layout(root), S = 44;
	const X = (d) => 28 + d * 88, Y = (y) => 30 + y * 72;
	const nodes = ADV.filter((n) => n.kind === 'progress' && inBranch(n.id, root.id));
	let lines = '', g = '';
	for (const n of nodes) {
		const p = pos[n.id];
		if (n.parent) { const q = pos[n.parent], x1 = X(q.d) + S, y1 = Y(q.y) + S / 2, x2 = X(p.d), y2 = Y(p.y) + S / 2, m = (x1 + x2) / 2; lines += `<path class="line" d="M${x1} ${y1}H${m}V${y2}H${x2}"/>`; }
		const i = iconOf(n.display.icon);
		g += `<g class="node ${n.id === sel ? 'sel' : ''}" data-a="${n.id}" transform="translate(${X(p.d)},${Y(p.y)})"><title>${esc(titleOf(n))} · ${FRAMES[n.display.frame]}</title>${shapeEl(n.display.frame, S)}<rect x="10" y="10" width="24" height="24" rx="2" fill="${i.c}"/><text class="ico-t" x="22" y="28">${i.ch}</text><text class="lbl" x="${S / 2}" y="${S + 13}">${esc(titleOf(n))}</text></g>`;
	}
	const w = X(Math.max(...Object.values(pos).map((p) => p.d))) + 150, h = Y(Math.max(...Object.values(pos).map((p) => p.y))) + 80;
	const bg = (root.display.background || '').split('/').pop();
	$('#stage').className = `stage ${bg}`;
	$('#stage').innerHTML = `<svg id="svg" width="${Math.max(w, 400)}" height="${Math.max(h, 200)}">${lines}${g}</svg>`;
	$('#tabname').innerHTML = `${frameIcon(root.display.frame)} ${esc(titleOf(root))}`;
	$('#addchild').disabled = a.kind !== 'progress';
}

// ---------- drag to reparent ----------
let drag = null;
function dropTarget(e) {
	const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-a]');
	return el ? { el, id: Number(el.dataset.a) } : null;
}
function verdict(id, t) {
	const d = adv(id), tt = adv(t.id);
	if (!d.parent) return 'Un onglet ne se déplace pas ici : supprimez-le ou changez sa racine.';
	if (tt.kind !== 'progress') return 'Un détecteur ne peut pas être un parent.';
	if (inBranch(t.id, id)) return 'Refusé : un avancement ne peut pas devenir enfant de sa propre branche (cycle).';
	if (d.parent === t.id) return 'same';
	return 'ok';
}
document.addEventListener('mousedown', (e) => {
	if (MODE !== 'progress' || e.button) return;
	const n = e.target.closest('.node'); if (!n) return;
	drag = { id: Number(n.dataset.a), sx: e.clientX, sy: e.clientY, moved: false, ghost: null, last: null };
});
window.addEventListener('mousemove', (e) => {
	if (!drag) return;
	if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 5) return;
	if (!drag.moved) { drag.moved = true; drag.ghost = document.createElement('div'); drag.ghost.className = 'ghost'; drag.ghost.innerHTML = iconHtml(adv(drag.id).display.icon); document.body.append(drag.ghost); $('[data-a="' + drag.id + '"].node')?.classList.add('ghosted'); }
	drag.ghost.style.left = e.clientX + 8 + 'px'; drag.ghost.style.top = e.clientY + 8 + 'px';
	clearDrop();
	const t = dropTarget(e); drag.last = t;
	if (t && t.id !== drag.id) { const v = verdict(drag.id, t); if (v === 'ok') t.el.classList.add('ok', 'drop'); else if (v !== 'same') t.el.classList.add('bad'); }
});
function clearDrop() { $$('.node.ok,.node.bad,.tn.drop,.tn.bad').forEach((x) => x.classList.remove('ok', 'bad', 'drop')); }
window.addEventListener('mouseup', (e) => {
	if (!drag) return;
	const d = drag; drag = null; d.ghost?.remove(); clearDrop();
	if (!d.moved) { select(d.id); return; }
	const t = dropTarget(e);
	if (!t || t.id === d.id) { render(); return; }
	const v = verdict(d.id, t);
	if (v === 'ok') reparent(d.id, t.id); else { if (v !== 'same') toast(v); render(); }
});
function reparent(id, to) {
	const undo = snapshot(), a = adv(id);
	const moved = rootOf(adv(to)).id !== rootOf(a).id;
	a.parent = to; ADV.splice(ADV.indexOf(a), 1); ADV.push(a); // last sibling
	sel = id; render();
	toast(moved ? `« ${titleOf(a)} » passe dans l'onglet « ${titleOf(rootOf(a))} » (id #${a.id} inchangé)` : `« ${titleOf(a)} » déplacé sous « ${titleOf(adv(to))} » (id #${a.id} inchangé)`, undo);
}

// ---------- detector centre ----------
function valText(f, v) {
	if (v == null || v === '') return '';
	if (f.kind === 'item') return nameOf(v.items ?? v);
	if (f.kind === 'entity') return nameOf(v.type ?? '');
	if (f.kind === 'dimension') return nameOf(v);
	return nameOf(v.block ?? v.biome ?? '');
}
function objText(a) {
	const c = a.criteria[0], T = TRIG[c.trigger], cd = c.conditions || {};
	if (!T) return 'une condition inconnue';
	if (c.trigger === 'changed_dimension') return cd.to ? `vers ${nameOf(cd.to)}` : cd.from ? `depuis ${nameOf(cd.from)}` : '';
	for (const f of T.fields.filter((f) => f.common)) { const v = f.list ? cd[f.key]?.[0] : cd[f.key]; const t = valText(f, v); if (t) return t; }
	return '';
}
function sentence() {
	const a = adv(sel), c = a.criteria[0], T = TRIG[c.trigger], n = flowsOf(a.id).length, obj = objText(a);
	const fn = `data/mapcraft-data/function/advancement/${a.id}/done.mcfunction`;
	$('#centre').innerHTML = `<div class="sentence">Quand <a data-go="crit">${esc(T?.verb ?? c.trigger)}</a> ${obj ? `<a data-go="crit">${esc(obj)}</a>` : ''} → <a data-go="evt">${n} flux</a>${a.criteria.length > 1 ? ` <span class="chip">+${a.criteria.length - 1} critère${a.criteria.length > 2 ? 's' : ''}</span>` : ''}</div>
	<div class="card2"><h3>Flux à l'écoute</h3>${flowsOf(a.id).map((f) => `<div class="use"><span class="kdot" style="--c:var(--kind-adv)"></span><a href="../trigger-mockups/flux.html#f=${f.id}" style="color:inherit;text-decoration:none">${esc(f.name)}</a><span class="where">flux #${f.id}</span></div>`).join('') || '<div class="faint">Aucun flux n\'écoute ce détecteur : il se déclenche pour rien.</div>'}</div>
	${T?.state ? `<div class="card2"><h3>Attention : déclencheur d'état</h3>Un détecteur est révoqué aussitôt, il se redéclenche donc à chaque changement correspondant (ici : tant que l'objet est en main ou dans l'inventaire). Limitez le flux : <b>une fois par joueur</b> ou <b>délai entre deux</b>.</div>` : ''}
	<div class="card2"><h3>Ce que le jeu exécute</h3><div class="faint">${esc(fn)}</div><pre>advancement revoke @s only mapcraft-data:${a.id}
execute at @s run function #mapcraft-data:on/advancement/${a.id}/done</pre></div>`;
}

// ---------- JSON generation (design §3.2, §5) ----------
const clean = (v) => {
	if (Array.isArray(v)) return v.map(clean).filter((x) => x !== undefined);
	if (v && typeof v === 'object') { const o = {}; for (const [k, x] of Object.entries(v)) { const y = clean(x); if (y !== undefined) o[k] = y; } return Object.keys(o).length ? o : undefined; }
	return v === '' || v == null ? undefined : v;
};
function genJson(a) {
	const o = {};
	if (a.kind === 'progress') {
		if (a.parent) o.parent = `mapcraft-data:${a.parent}`;
		const d = a.display;
		o.display = { icon: { id: d.icon }, title: d.title, description: d.description, frame: d.frame, ...(a.parent ? {} : { background: d.background }), show_toast: d.show_toast, announce_to_chat: d.announce_to_chat, hidden: d.hidden };
	}
	o.criteria = {};
	for (const c of a.criteria) { const cd = clean(c.conditions); o.criteria[c.name] = { trigger: `minecraft:${c.trigger}`, ...(cd ? { conditions: cd } : {}) }; }
	const names = a.criteria.map((c) => c.name);
	o.requirements = Array.isArray(a.requirements) ? a.requirements : a.requirements === 'any' ? [names] : names.map((n) => [n]);
	const r = a.rewards || {};
	o.rewards = { ...(r.experience ? { experience: r.experience } : {}), ...(r.recipes?.length ? { recipes: r.recipes } : {}), ...(r.loot?.length ? { loot: r.loot } : {}), function: `mapcraft-data:advancement/${a.id}/done` };
	return JSON.stringify(o, null, 2);
}

// ---------- problems and summaries ----------
function problems(a) {
	const p = [];
	if (a.kind === 'progress') { const d = a.display; if (!d.title || !d.description || !d.icon) p.push(['warn', 'Affichage incomplet : titre, description et icône sont requis.']); }
	if (Array.isArray(a.requirements)) for (const c of a.criteria) if (!a.requirements.some((g) => g.includes(c.name))) p.push(['warn', `Le critère « ${c.name} » n'est dans aucun groupe : il ne compte pas.`]);
	if (a.kind === 'detector' && usersOf(a.id).length) p.push(['warn', `Testé par « ${usersOf(a.id)[0].name} » avec « a l'avancement » : toujours faux, un détecteur est révoqué aussitôt.`]);
	if (a.kind === 'detector' && TRIG[a.criteria[0].trigger]?.state) p.push(['info', 'Déclencheur d\'état : limitez le flux (une fois par joueur, délai).']);
	for (const c of a.criteria) if (!NAME_RE.test(c.name)) p.push(['err', `Nom de critère invalide : « ${c.name} ».`]);
	return p;
}
function condSet(c, f) { const v = (c.conditions || {})[f.key]; if (Array.isArray(v)) return v.some((x) => Object.values(x).some((y) => y !== '')); if (v && typeof v === 'object') return Object.values(v).some((y) => y !== ''); return !!v; }
function critSum(c) {
	const T = TRIG[c.trigger]; if (!T) return c.trigger;
	let s = T.label; for (const f of T.fields) if (condSet(c, f)) { const v = c.conditions[f.key]; s += ` · ${valText(f, f.list ? v[0] : v) || f.label}`; break; }
	return s;
}
function sums(a) {
	const s = { adv: `#${a.id}`, json: 'lecture seule', evt: `${flowsOf(a.id).length} flux`, used: String(usersOf(a.id).length), crit: String(a.criteria.length) };
	if (a.kind === 'progress') { const d = a.display; s.display = `${FRAMES[d.frame]}${d.show_toast ? ' · toast' : ''}${d.hidden ? ' · caché' : ''}`; const r = a.rewards || {}; s.rew = [r.experience ? `${r.experience} XP` : '', r.recipes?.length ? `${r.recipes.length} recette` : '', r.loot?.length ? `${r.loot.length} butin` : ''].filter(Boolean).join(' · ') || 'aucune'; }
	s.req = Array.isArray(a.requirements) ? reqText(a) : a.requirements === 'any' ? 'au moins un' : 'tout';
	return s;
}
const reqText = (a) => a.requirements.map((g) => (g.length > 1 ? `(${g.join(' ou ')})` : g[0] ?? '∅')).join(' et ');
function softRefresh() {
	const a = adv(sel), s = sums(a);
	for (const [k, v] of Object.entries(s)) $$(`[data-sum="${k}"]`).forEach((e) => { e.textContent = v; });
	a.criteria.forEach((c, i) => $$(`[data-sum="c:${i}"]`).forEach((e) => { e.textContent = critSum(c); }));
	const j = $('#jsonout'); if (j) j.textContent = genJson(a);
	if ($('#probs')) $('#probs').innerHTML = probHtml(a);
	list(); if (MODE === 'progress') canvas(); else sentence();
}
const probHtml = (a) => problems(a).map(([l, t]) => `<div class="prob"><span class="chip ${l}">${l === 'err' ? 'Erreur' : l === 'warn' ? 'Attention' : 'Info'}</span><span class="what" style="white-space:normal">${esc(t)}</span></div>`).join('');

// ---------- inspector ----------
const sec = (key, title, body, aq = '') => `<div class="sec ${OPEN[key] ? '' : 'closed'}" data-s="${key}"><h4 data-sec="${key}"><span class="tw">${OPEN[key] ? '▾' : '▸'}</span>${title}${aq}<small data-sum="${key}"></small></h4><div>${body}</div></div>`;
const aq = (n, tip) => ` <span class="aq" title="${esc(tip)}">${n}</span>`;
function inspector() {
	const a = adv(sel), prog = a.kind === 'progress', old = $('.ibody');
	const top = old ? old.scrollTop : 0;
	let h = `<div class="ph">Inspecteur <span class="row"><span class="mono faint">mc.adv.${a.id}</span><button class="btn xs danger" data-act="del">Supprimer</button></span></div><div class="ibody"><div id="probs">${probHtml(a)}</div>`;
	h += sec('adv', 'Avancement', advBody(a));
	if (prog) h += sec('display', 'Affichage', displayBody(a), aq('A-Q8', 'A-Q8 · titre : texte simple + couleur / gras / italique (défaut a)'));
	h += sec('crit', 'Critères', critBody(a), aq('A-Q6', 'A-Q6 · table écrite à la main depuis CONVERSION.md + test de couverture vanilla (défaut a)'));
	if (a.criteria.length > 1) h += sec('req', 'Exigences', `<div id="reqbody">${reqBody(a)}</div>`);
	if (prog) h += sec('rew', 'Récompenses', rewBody(a), aq('A-Q3', 'A-Q3 · pas de rewards.function libre : les flux réagissent (défaut a)'));
	h += sec('evt', 'Événements', evtBody(a), aq('A-Q5', 'A-Q5 · pas d\'événement « critère atteint » dans la première tranche (défaut a)'));
	h += sec('used', 'Utilisé par', usedBody(a));
	h += sec('json', 'JSON', jsonBody(a), aq('A-Q4', 'A-Q4 · JSON du fichier en lecture seule + conditions brutes par critère (défaut a)'));
	$('#insp').innerHTML = h + '</div>';
	$('.ibody').scrollTop = top; softSums();
}
function softSums() { const a = adv(sel); for (const [k, v] of Object.entries(sums(a))) $$(`[data-sum="${k}"]`).forEach((e) => { e.textContent = v; }); a.criteria.forEach((c, i) => $$(`[data-sum="c:${i}"]`).forEach((e) => { e.textContent = critSum(c); })); }

function advBody(a) {
	const opts = ADV.filter((p) => p.kind === 'progress' && !inBranch(p.id, a.id)).map((p) => `<option value="${p.id}" ${a.parent === p.id ? 'selected' : ''}>${'· '.repeat(0)}${esc(titleOf(p))} (#${p.id})</option>`).join('');
	return `<div class="prop"><label>Nom</label><input data-act="name" value="${esc(a.name)}"></div>
	<div class="prop"><label>Genre</label><span class="row"><span class="kchip" style="--c:var(--kind-adv)">${a.kind === 'progress' ? 'Progression' : 'Détecteur'}</span><span class="hint">fixé à la création</span></span></div>
	${a.kind === 'progress' ? `<div class="prop"><label>Parent</label><select data-act="parent"><option value="" ${a.parent ? '' : 'selected'}>(aucun : c'est un onglet)</option>${opts}</select></div>` : ''}
	<div class="prop"><label>Id</label><span class="mono">${a.id} <span class="faint">→ mapcraft-data:${a.id}</span></span></div>
	<div class="hint">L'id ne change ni au renommage ni au déplacement : la progression des joueurs est conservée.</div>`;
}
function displayBody(a) {
	const d = a.display, root = !a.parent;
	const sw = (k, l) => `<label class="toggle ${d[k] ? 'on' : ''}" data-act="sw" data-k="${k}"><i></i>${l}</label>`;
	return `<div class="prop"><label>Icône</label><span class="row">${iconHtml(d.icon)}<input class="mono" data-act="icon" value="${esc(d.icon)}"></span></div>
	<div class="prop"><label>Titre</label><span class="row"><input data-act="title" value="${esc(d.title)}"><button class="btn xs icon ${d.bold ? 'on' : ''}" data-act="bold"><b>B</b></button><button class="btn xs icon ${d.italic ? 'on' : ''}" data-act="ital"><i>I</i></button></span></div>
	<div class="prop"><label>Description</label><input data-act="desc" value="${esc(d.description)}"></div>
	<div class="prop"><label>Cadre</label><div class="seg">${Object.entries(FRAMES).map(([k, l]) => `<button class="${d.frame === k ? 'on' : ''}" data-act="frame" data-k="${k}">${l}</button>`).join('')}</div></div>
	<div class="prop"><label>Options</label><span class="row" style="flex-wrap:wrap">${sw('show_toast', 'Toast')}${sw('announce_to_chat', 'Chat')}${sw('hidden', 'Caché')}</span></div>
	${root ? `<div class="prop"><label>Fond${aq('A-Q7', 'A-Q7 · pas de remplacement des onglets vanilla (défaut a)')}</label><select data-act="bg">${BACKGROUNDS.map((b) => `<option ${d.background === b ? 'selected' : ''}>${b}</option>`).join('')}</select></div><div class="hint">Racine uniquement.</div>` : ''}`;
}

// criteria form: 3 levels of progressive disclosure
function predHtml(i, f, obj, idx) {
	const K = KINDS[f.kind] || { freq: [['value', 'Valeur']], rest: [] };
	const keys = Object.keys(obj), extra = keys.filter((k) => !K.freq.some(([x]) => x === k));
	const row = (k, l, rm) => `<div class="prop"><label class="${rm ? 'mono' : ''}">${l}</label><span class="row"><input class="${rm ? 'mono' : ''}" data-act="pv" data-c="${i}" data-f="${f.key}" data-i="${idx}" data-s="${k}" value="${esc(typeof obj[k] === 'object' ? JSON.stringify(obj[k]) : obj[k] ?? '')}">${rm ? `<button class="btn xs icon ghost" data-act="pdel" data-c="${i}" data-f="${f.key}" data-i="${idx}" data-s="${k}">✕</button>` : ''}</span></div>`;
	const rest = K.rest.filter((k) => !keys.includes(k));
	return `<div class="pred">${K.freq.map(([k, l]) => row(k, l, false)).join('')}${extra.map((k) => row(k, k, true)).join('')}
	${rest.length ? `<select data-act="padd" data-c="${i}" data-f="${f.key}" data-i="${idx}" style="width:auto;height:20px;font-size:11px"><option value="">Ajouter une condition…</option>${rest.map((k) => `<option>${k}</option>`).join('')}</select>` : ''}</div>`;
}
function fieldHtml(i, c, f) {
	const cd = c.conditions || {}, v = cd[f.key];
	let w;
	if (f.kind === 'dimension') w = `<select data-act="cdim" data-c="${i}" data-f="${f.key}">${DIMS.map((d) => `<option value="${d}" ${v === d ? 'selected' : ''}>${d ? nameOf(d) + ' (' + d + ')' : '(n\'importe laquelle)'}</option>`).join('')}</select>`;
	else if (f.list) w = (v || [{}]).map((o, idx) => `${idx ? `<div class="row"><span class="hint">ou</span><button class="btn xs icon ghost" data-act="ldel" data-c="${i}" data-f="${f.key}" data-i="${idx}">✕</button></div>` : ''}${predHtml(i, f, o, idx)}`).join('') + `<button class="more" data-act="ladd" data-c="${i}" data-f="${f.key}">+ Ajouter un objet</button>`;
	else w = predHtml(i, f, (v && typeof v === 'object') ? v : {}, '');
	return `<div class="fld"><div class="fh">${esc(f.label)}${f.common ? '' : ''}</div>${w}</div>`;
}
function critHtml(a, c, i) {
	const T = TRIG[c.trigger], known = new Set([...(T?.fields.map((f) => f.key) || []), 'player']);
	const cd = c.conditions || {}, unknown = Object.keys(cd).filter((k) => !known.has(k));
	const common = (T?.fields || []).filter((f) => f.common), more = (T?.fields || []).filter((f) => !f.common);
	const nSet = more.filter((f) => condSet(c, f)).length;
	const playerF = { key: 'player', kind: 'entity', label: 'Conditions du joueur' };
	let body;
	if (c._raw) body = `<textarea class="mono" rows="6" data-act="raw" data-c="${i}" spellcheck="false">${esc(JSON.stringify(cd, null, 2))}</textarea><div class="hint">Validé en quittant le champ. Les clés inconnues sont conservées.</div>`;
	else body = `${common.map((f) => fieldHtml(i, c, f)).join('') || '<div class="hint">Ce déclencheur n\'a aucune condition.</div>'}
	<button class="more" data-act="cmore" data-c="${i}">${c._more ? '▾' : '▸'} Plus de conditions${nSet ? ` (${nSet})` : ''}</button>
	${c._more ? `${more.map((f) => fieldHtml(i, c, f)).join('')}${fieldHtml(i, c, playerF)}` : ''}
	${unknown.length ? `<div class="fld"><div class="fh">Clés inconnues du formulaire</div><div class="row" style="flex-wrap:wrap">${unknown.map((k) => `<span class="chip rawchip" title="${esc(JSON.stringify(cd[k]))}">${esc(k)} · brut <span class="chipx" data-act="udel" data-c="${i}" data-k="${esc(k)}">✕</span></span>`).join('')}</div><div class="hint">Gardées telles quelles dans le JSON, jamais perdues.</div></div>` : ''}`;
	return `<div class="crit ${c._open === false ? 'closed' : ''}"><div class="ch" data-act="cfold" data-c="${i}"><span class="tw faint">${c._open === false ? '▸' : '▾'}</span><b class="mono">${esc(c.name)}</b><span class="sm" data-sum="c:${i}"></span>
	<button class="btn xs ${c._raw ? 'on' : ''}" data-act="craw" data-c="${i}" title="Conditions en JSON brut">{ }</button><button class="btn xs icon ghost" data-act="cdel" data-c="${i}" ${a.criteria.length < 2 ? 'disabled' : ''}>✕</button></div>
	<div class="cb"><div class="prop"><label>Nom</label><input class="mono" data-act="cname" data-c="${i}" value="${esc(c.name)}"></div>
	<div class="prop"><label>Déclencheur</label><select data-act="ctrig" data-c="${i}">${Object.entries(TRIG).map(([k, t]) => `<option value="${k}" ${k === c.trigger ? 'selected' : ''}>${t.label}</option>`).join('')}</select></div>${body}</div></div>`;
}
function critBody(a) {
	return `${a.criteria.map((c, i) => critHtml(a, c, i)).join('')}<select data-act="cnew"><option value="">+ Ajouter un critère…</option>${Object.entries(TRIG).map(([k, t]) => `<option value="${k}">${t.label}</option>`).join('')}</select>`;
}
function reqBody(a) {
	const m = Array.isArray(a.requirements) ? 'custom' : a.requirements;
	let h = `<div class="seg" style="margin-bottom:8px">${[['all', 'Tout'], ['any', 'Au moins un'], ['custom', 'Personnalisé']].map(([k, l]) => `<button class="${m === k ? 'on' : ''}" data-act="req" data-k="${k}">${l}</button>`).join('')}</div>`;
	if (m === 'custom') {
		h += a.requirements.map((g, gi) => `<div class="grow-row"><span class="faint" style="font-size:10.5px">Groupe ${gi + 1}</span>${g.map((n) => `<span class="chip info mono">${esc(n)} <span class="chipx" data-act="chipdel" data-g="${gi}" data-n="${esc(n)}">✕</span></span>`).join('')}
		<select data-act="chipadd" data-g="${gi}" style="width:auto;height:20px;font-size:11px"><option value="">+</option>${a.criteria.filter((c) => !g.includes(c.name)).map((c) => `<option>${esc(c.name)}</option>`).join('')}</select><button class="btn xs icon ghost" data-act="gdel" data-g="${gi}">✕</button></div>`).join('');
		h += `<button class="more" data-act="gadd">+ Ajouter un groupe</button>`;
		const orphans = a.criteria.filter((c) => !a.requirements.some((g) => g.includes(c.name)));
		if (orphans.length) h += `<div>${orphans.map((c) => `<span class="chip warn mono">${esc(c.name)} : dans aucun groupe</span>`).join(' ')}</div>`;
	}
	h += `<div class="hint" style="margin-top:4px">Lu : <b>${m === 'all' ? a.criteria.map((c) => c.name).join(' et ') : m === 'any' ? a.criteria.map((c) => c.name).join(' ou ') : esc(reqText(a))}</b></div>`;
	return h;
}
function rewBody(a) {
	const r = a.rewards || (a.rewards = {});
	const tags = (k, l) => `<div class="prop"><label>${l}</label><span class="row" style="flex-wrap:wrap">${(r[k] || []).map((x, xi) => `<span class="chip info mono">${esc(x)} <span class="chipx" data-act="tagdel" data-k="${k}" data-x="${xi}">✕</span></span>`).join('')}<input data-act="tagadd" data-k="${k}" placeholder="ajouter + Entrée" style="width:120px;height:20px"></span></div>`;
	return `<div class="prop"><label>Expérience</label><input type="number" min="0" data-act="exp" value="${r.experience ?? ''}"></div>${tags('recipes', 'Recettes')}${tags('loot', 'Tables de butin')}
	<div class="hint">Pas de fonction libre : pour réagir, un flux écoute l'événement (onglet Événements).</div>`;
}
function evtBody(a) {
	const f = flowsOf(a.id);
	return `<div class="fh" style="font-size:var(--fs-sm);font-weight:500;margin-bottom:3px">${a.kind === 'detector' ? 'Détecté' : 'Obtenu'} → flux à l'écoute</div>
	${f.map((x) => `<div class="use"><span class="kdot" style="--c:var(--kind-adv)"></span><a href="../trigger-mockups/flux.html#f=${x.id}" style="color:inherit;text-decoration:none">${esc(x.name)}</a><span class="where">#${x.id}</span></div>`).join('') || '<div class="hint">Aucun flux.</div>'}
	<button class="btn" data-act="newflow" style="margin-top:4px">+ Nouveau flux</button>
	${a.criteria.length > 1 && a.kind === 'progress' ? '<div class="hint" style="margin-top:6px">Pas d\'événement par critère : un avancement ne déclenche que quand il est complet.</div>' : ''}`;
}
function usedBody(a) {
	const u = usersOf(a.id);
	return u.map((f) => `<div class="use"><span class="kdot" style="--c:var(--kind-adv)"></span>${esc(f.name)} › ${f.tests.find((t) => t.adv === a.id).as === 'action' ? 'Accorder / retirer' : 'A l\'avancement'}<span class="where">flux #${f.id}</span></div>`).join('') || '<div class="hint">Aucun flux ne le teste ni ne l\'accorde.</div>';
}
function jsonBody(a) {
	return `<div class="row" style="margin-bottom:4px"><span class="hint mono grow">data/mapcraft-data/advancement/${a.id}.json</span><button class="btn xs" data-act="copy">Copier</button></div><pre class="codeblock" id="jsonout">${esc(genJson(a))}</pre>
	<div class="hint mono">function/advancement/${a.id}/done.mcfunction${a.kind === 'detector' ? ' : revoke puis tag' : ' : tag seul'}</div>`;
}

// ---------- inspector events ----------
const insp = $('#insp');
const critOf = (el) => adv(sel).criteria[Number(el.dataset.c)];
const condOf = (c) => (c.conditions ??= {});
function cleanup(c) { if (c.conditions && !Object.keys(c.conditions).length) delete c.conditions; }
function fieldDef(c, key) { return key === 'player' ? { key, kind: 'entity', label: '' } : TRIG[c.trigger].fields.find((f) => f.key === key); }
function refreshReq() { const r = $('#reqbody'); if (r) r.innerHTML = reqBody(adv(sel)); softRefresh(); }
const CLICK = {
	del(el) { del(sel); },
	sw(el) { const d = adv(sel).display; d[el.dataset.k] = !d[el.dataset.k]; inspector(); softRefresh(); },
	frame(el) { adv(sel).display.frame = el.dataset.k; inspector(); softRefresh(); },
	bold() { const d = adv(sel).display; d.bold = !d.bold; inspector(); },
	ital() { const d = adv(sel).display; d.italic = !d.italic; inspector(); },
	cfold(el, e) { if (e.target.closest('button')) return; const c = critOf(el); c._open = c._open === false; inspector(); },
	craw(el) { const c = critOf(el); c._raw = !c._raw; inspector(); },
	cmore(el) { const c = critOf(el); c._more = !c._more; inspector(); },
	cdel(el) {
		const a = adv(sel), c = critOf(el); if (a.criteria.length < 2) return;
		a.criteria.splice(Number(el.dataset.c), 1);
		if (Array.isArray(a.requirements)) a.requirements = a.requirements.map((g) => g.filter((n) => n !== c.name)).filter((g) => g.length);
		inspector(); softRefresh();
	},
	pdel(el) { const c = critOf(el), f = fieldDef(c, el.dataset.f), v = condOf(c)[f.key]; delete (f.list ? v[Number(el.dataset.i)] : v)[el.dataset.s]; inspector(); softRefresh(); },
	udel(el) { const c = critOf(el); delete c.conditions[el.dataset.k]; cleanup(c); inspector(); softRefresh(); },
	ladd(el) { const c = critOf(el); (condOf(c)[el.dataset.f] ??= []).push({}); inspector(); },
	ldel(el) { const c = critOf(el); condOf(c)[el.dataset.f].splice(Number(el.dataset.i), 1); inspector(); softRefresh(); },
	req(el) {
		const a = adv(sel), k = el.dataset.k;
		a.requirements = k === 'custom' ? (a.requirements === 'any' ? [a.criteria.map((c) => c.name)] : a.criteria.map((c) => [c.name])) : k;
		refreshReq(); $$('#reqbody .seg button').forEach(() => {});
	},
	chipdel(el) { const a = adv(sel), g = a.requirements[Number(el.dataset.g)]; g.splice(g.indexOf(el.dataset.n), 1); a.requirements = a.requirements.filter((x) => x.length); refreshReq(); },
	gdel(el) { const a = adv(sel); a.requirements.splice(Number(el.dataset.g), 1); refreshReq(); },
	gadd() { adv(sel).requirements.push([]); refreshReq(); },
	tagdel(el) { adv(sel).rewards[el.dataset.k].splice(Number(el.dataset.x), 1); inspector(); softRefresh(); },
	newflow() { const a = adv(sel); toast(`Nouveau flux créé : événement « ${a.kind === 'detector' ? 'Détecté' : 'Obtenu'} : ${a.name} » (maquette, rien n'est enregistré)`); },
	copy(el) { try { navigator.clipboard.writeText(genJson(adv(sel))); } catch (_) { /* file:// may refuse */ } toast('JSON copié'); },
};
insp.addEventListener('click', (e) => {
	const h = e.target.closest('[data-sec]'); if (h) { const k = h.dataset.sec; OPEN[k] = !OPEN[k]; h.parentElement.classList.toggle('closed', !OPEN[k]); $('.tw', h).textContent = OPEN[k] ? '▾' : '▸'; return; }
	const el = e.target.closest('[data-act]'); if (el && CLICK[el.dataset.act] && !['INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName)) CLICK[el.dataset.act](el, e);
});
const INPUT = {
	name(el) { adv(sel).name = el.value; softRefresh(); },
	title(el) { adv(sel).display.title = el.value; softRefresh(); },
	desc(el) { adv(sel).display.description = el.value; softRefresh(); $('#probs').innerHTML = probHtml(adv(sel)); },
	icon(el) { adv(sel).display.icon = el.value; el.previousElementSibling.outerHTML = iconHtml(el.value); softRefresh(); },
	exp(el) { adv(sel).rewards.experience = Number(el.value) || 0; softRefresh(); },
	cname(el) {
		const a = adv(sel), c = critOf(el), v = el.value, ok = NAME_RE.test(v) && !a.criteria.some((x) => x !== c && x.name === v);
		el.classList.toggle('invalid', !ok); if (!ok) return;
		const old = c.name; c.name = v;
		if (Array.isArray(a.requirements)) a.requirements = a.requirements.map((g) => g.map((n) => (n === old ? v : n)));
		$('b.mono', el.closest('.crit')).textContent = v; refreshReq();
	},
	pv(el) {
		const c = critOf(el), f = fieldDef(c, el.dataset.f), cd = condOf(c);
		const o = f.list ? ((cd[f.key] ??= [])[Number(el.dataset.i)] ??= {}) : (cd[f.key] ??= {});
		o[el.dataset.s] = /^\d+$/.test(el.value) ? Number(el.value) : el.value; softRefresh();
	},
	tagadd() {},
};
insp.addEventListener('input', (e) => { const el = e.target.closest('[data-act]'); if (el && INPUT[el.dataset.act]) INPUT[el.dataset.act](el); });
insp.addEventListener('keydown', (e) => {
	const el = e.target; if (el.dataset?.act !== 'tagadd' || e.key !== 'Enter' || !el.value.trim()) return;
	const r = adv(sel).rewards; (r[el.dataset.k] ??= []).push(el.value.trim()); inspector(); softRefresh();
});
const CHANGE = {
	parent(el) { if (el.value === '') { toast('Pour faire un onglet, déplacez la branche en racine : non maquetté (la racine garde son fond).'); inspector(); return; } const to = Number(el.value); const v = verdict(sel, { id: to }); if (v === 'ok') reparent(sel, to); else { if (v !== 'same') toast(v); inspector(); } },
	bg(el) { adv(sel).display.background = el.value; softRefresh(); },
	ctrig(el) { const c = critOf(el); c.trigger = el.value; delete c.conditions; inspector(); softRefresh(); },
	cdim(el) { const c = critOf(el); condOf(c)[el.dataset.f] = el.value; if (!el.value) delete c.conditions[el.dataset.f]; cleanup(c); softRefresh(); },
	padd(el) { if (!el.value) return; const c = critOf(el), f = fieldDef(c, el.dataset.f), cd = condOf(c); const o = f.list ? cd[f.key][Number(el.dataset.i)] : (cd[f.key] ??= {}); o[el.value] = ''; inspector(); },
	cnew(el) { if (!el.value) return; const a = adv(sel); let n = 1; while (a.criteria.some((c) => c.name === `critere_${n}`)) n++; a.criteria.push({ name: `critere_${n}`, trigger: el.value }); if (Array.isArray(a.requirements)) a.requirements.push([`critere_${n}`]); inspector(); softRefresh(); },
	raw(el) { const c = critOf(el); try { const o = JSON.parse(el.value || '{}'); c.conditions = o; cleanup(c); el.classList.remove('invalid'); inspector(); softRefresh(); } catch (_) { el.classList.add('invalid'); toast('JSON invalide : non appliqué'); } },
	chipadd(el) { if (!el.value) return; adv(sel).requirements[Number(el.dataset.g)].push(el.value); refreshReq(); },
};
insp.addEventListener('change', (e) => { const el = e.target.closest('[data-act]'); if (el && CHANGE[el.dataset.act]) CHANGE[el.dataset.act](el); });

// ---------- create / delete ----------
function create(kind) {
	const undo = snapshot(), id = Math.max(...ADV.map((a) => a.id)) + 1;
	if (kind === 'tab') ADV.push({ id, kind: 'progress', name: 'Nouvel onglet', display: { icon: 'minecraft:stone', title: 'Nouvel onglet', description: 'À décrire', frame: 'task', background: BACKGROUNDS[0], show_toast: true, announce_to_chat: false, hidden: false }, criteria: [{ name: 'arrive', trigger: 'tick' }], requirements: 'all', rewards: {} });
	else ADV.push({ id, kind: 'detector', name: 'Nouveau détecteur', criteria: [{ name: 'event', trigger: 'consume_item' }], requirements: 'all' });
	go(id); toast(kind === 'tab' ? 'Onglet créé' : 'Détecteur créé', undo);
}
function del(id) {
	const a = adv(id), k = kids(id);
	const finish = (lift) => {
		const undo = snapshot();
		const gone = lift ? [id] : ADV.filter((x) => x.kind === 'progress' && inBranch(x.id, id)).map((x) => x.id);
		if (lift) for (const c of k) { c.parent = a.parent; if (!a.parent) c.display.background = a.display.background; }
		ADV.splice(0, ADV.length, ...ADV.filter((x) => !gone.includes(x.id)));
		const next = a.parent ?? ADV.find((x) => x.kind === a.kind)?.id; sel = next ?? ADV[0].id;
		closeDlg(); go(sel); toast(`« ${a.name} » supprimé`, undo);
	};
	if (a.kind === 'progress' && k.length) {
		const s = document.createElement('div'); s.className = 'scrim'; s.id = 'dlg';
		s.innerHTML = `<div class="dlg" style="width:420px"><header><b>Supprimer « ${esc(a.name)} »</b></header><div class="body">Cet avancement a ${k.length} enfant${k.length > 1 ? 's' : ''}. Que faire ?</div><footer><button class="btn" id="d-c">Annuler</button><span class="grow"></span><button class="btn" id="d-l">Remonter les enfants</button><button class="btn danger" id="d-b">Supprimer la branche</button></footer></div>`;
		document.body.append(s); $('#d-c').onclick = closeDlg; $('#d-l').onclick = () => finish(true); $('#d-b').onclick = () => finish(false);
	} else finish(false);
}
const closeDlg = () => $('#dlg')?.remove();

// ---------- navigation ----------
function go(id) {
	const a = adv(id); if (!a) return;
	if ((a.kind === 'progress') !== (MODE === 'progress')) { location.href = `${a.kind === 'progress' ? 'progress' : 'detector'}.html#a=${id}`; return; }
	sel = id; history.replaceState(null, '', `#a=${id}`); render();
}
const select = go;
function render() { list(); if (MODE === 'progress') canvas(); else sentence(); inspector(); status(); }
function status() {
	const pr = ADV.reduce((n, a) => n + problems(a).filter((p) => p[0] !== 'info').length, 0);
	$('#st').textContent = `${ADV.filter((a) => !a.parent && a.kind === 'progress').length} onglets · ${ADV.filter((a) => a.kind === 'progress').length} avancements · ${ADV.filter((a) => a.kind === 'detector').length} détecteurs · ${pr} problème${pr > 1 ? 's' : ''}`;
}

$('#list').addEventListener('click', (e) => { const r = e.target.closest('[data-a]'); if (r) go(Number(r.dataset.a)); });
$('#q').addEventListener('input', list);
$('#new').addEventListener('click', (e) => {
	e.stopPropagation(); const m = $('#newmenu'); m.hidden = !m.hidden;
});
$('#newmenu').addEventListener('click', (e) => { const b = e.target.closest('[data-new]'); if (b) { $('#newmenu').hidden = true; create(b.dataset.new); } });
document.addEventListener('click', (e) => { if (!e.target.closest('#new')) $('#newmenu').hidden = true; });
if (MODE === 'progress') {
	$('#addchild').onclick = () => {
		const undo = snapshot(), p = adv(sel), id = Math.max(...ADV.map((a) => a.id)) + 1;
		ADV.push({ id, kind: 'progress', name: 'Nouvel avancement', parent: p.id, display: { icon: 'minecraft:stone', title: 'Nouvel avancement', description: '', frame: 'task', show_toast: true, announce_to_chat: false, hidden: false }, criteria: [{ name: 'critere', trigger: 'impossible' }], requirements: 'all', rewards: {} });
		go(id); toast('Enfant ajouté sous « ' + titleOf(p) + ' »', undo);
	};
	$('#toastbtn').onclick = () => {
		const a = adv(sel), d = a.display; $('.gtoast')?.remove();
		const t = document.createElement('div'); t.className = 'gtoast';
		t.innerHTML = `${iconHtml(d.icon)}<div><b style="color:${d.frame === 'challenge' ? '#c58bff' : '#ffff55'}">${TOAST_HEAD[d.frame]}</b><span style="${d.bold ? 'font-weight:700;' : ''}${d.italic ? 'font-style:italic;' : ''}">${esc(titleOf(a))}</span></div>`;
		$('.canvas').append(t); setTimeout(() => t.remove(), 4000);
	};
} else {
	$('#centre').addEventListener('click', (e) => { const g = e.target.closest('[data-go]'); if (!g) return; const k = g.dataset.go; OPEN[k] = true; inspector(); const s = $(`[data-s="${k}"]`); s.scrollIntoView({ block: 'start' }); s.classList.add('flash'); setTimeout(() => s.classList.remove('flash'), 1200); });
}
function fromHash() {
	const id = Number(new URLSearchParams(location.hash.slice(1)).get('a'));
	if (id && adv(id)) { const a = adv(id); if ((a.kind === 'progress') !== (MODE === 'progress')) { location.replace(`${a.kind === 'progress' ? 'progress' : 'detector'}.html#a=${id}`); return; } sel = id; }
	render();
}
window.addEventListener('hashchange', fromHash);
fromHash();
