// Regenerates datapack-editor/.../paintbrush/brush/{cube,sphere,diamond}/** and tags/block/not_air.json.
//   node scripts/gen-brush.ts
// Brush blocks come from storage mapcraft_editor:brush: s7 = block of slot 7 (interior), s8 = slot 8 (shell),
// both written by player/get_block. Sphere/diamond = one `fill` per row; cube = a few `fill`s from r/q.
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.join(import.meta.dirname, '..')
const DP = path.join(ROOT, 'datapack-editor/data/mapcraft_editor')
const BRUSH = path.join(DP, 'function/built_in/paintbrush/brush')
const FN = 'mapcraft_editor:built_in/paintbrush/brush'
const SIZES = [3, 5, 7, 9, 11]
const MODES = { all: '', air: ' replace #mapcraft_editor:air', block: ' replace #mapcraft_editor:not_air' } // fill has no "unless" filter
const THRESHOLD: Record<number, [number, number]> = { 3: [2, 0], 5: [6, 3], 7: [12, 6], 9: [21, 14], 11: [30, 22] } // sphere: [outer, inner] x2+y2+z2

type P = [number, number, number]
const at = (v: number) => (v === 0 ? '~' : `~${v}`)
const write = (file: string, lines: string[]) => {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, lines.join('\n') + '\n')
}

// '7' = interior block (s7), '8' = shell block (s8), undefined = not painted
function cell(shape: string, n: number, [x, y, z]: P): '7' | '8' | undefined {
  const r = (n - 1) / 2
  let d: number, outer: number, inner: number
  if (shape === 'sphere') [d, [outer, inner]] = [x * x + y * y + z * z, THRESHOLD[n]]
  else [d, outer, inner] = [Math.abs(x) + Math.abs(y) + Math.abs(z), r, r - 1]
  // shortcut: the original diamond/9 lacks this one block; kept so the placed shape is unchanged
  if (shape === 'diamond' && n === 9 && x === 0 && y === 1 && z === -1) return undefined
  return d <= inner ? '7' : d <= outer ? '8' : undefined
}

// runs of equal blocks along one axis; the axis with the fewest runs wins
function rows(shape: string, n: number): string[] {
  const r = (n - 1) / 2
  let best: string[] | undefined
  for (const axis of [0, 1, 2]) {
    const out: string[] = []
    for (let a = -r; a <= r; a++)
      for (let b = -r; b <= r; b++) {
        let start: number | undefined, cur: string | undefined
        const flush = (end: number) => {
          if (start === undefined) return
          const from: P = [0, 0, 0], to: P = [0, 0, 0]
          const o = [0, 1, 2].filter((i) => i !== axis)
          from[o[0]] = to[o[0]] = a; from[o[1]] = to[o[1]] = b
          from[axis] = start; to[axis] = end
          out.push(`${from.map(at).join(' ')} ${to.map(at).join(' ')} $(s${cur})`)
        }
        for (let t = -r; t <= r + 1; t++) {
          const p: P = [0, 0, 0]
          const o = [0, 1, 2].filter((i) => i !== axis)
          p[o[0]] = a; p[o[1]] = b; p[axis] = t
          const c = t > r ? undefined : cell(shape, n, p)
          if (c !== cur) { flush(t - 1); start = c === undefined ? undefined : t; cur = c }
        }
      }
    if (!best || out.length < best.length) best = out
  }
  return best!
}

const main = (dir: string, pre: string[] = []) => [
  ...pre,
  ...Object.keys(MODES).map((m) => {
    const tags = ['DrawAir', 'DrawAll', 'DrawBlock'].map((t) => `tag=${t === 'Draw' + m[0].toUpperCase() + m.slice(1) ? '' : '!'}${t}`)
    return `execute if entity @s[${tags.join(',')}] run function ${FN}/${dir}/${m} with storage mapcraft_editor:brush`
  }),
]

for (const shape of ['sphere', 'diamond'])
  for (const n of SIZES) {
    const d = path.join(BRUSH, shape, String(n))
    const L = rows(shape, n)
    write(`${d}/main.mcfunction`, main(`${shape}/${n}`))
    for (const [m, f] of Object.entries(MODES)) write(`${d}/${m}.mcfunction`, L.map((l) => `$fill ${l}${f}`))
  }

// cube: shell (s8) of radius r around an interior (s7) of radius q = r - 1
for (const n of SIZES) {
  const r = (n - 1) / 2
  write(`${BRUSH}/cube/${n}/main.mcfunction`, main('cube', [`data merge storage mapcraft_editor:brush {r:${r},q:${r - 1}}`]))
}
const R = '$(r)', Q = '$(q)'
const box = (x1: string, y1: string, z1: string, x2: string, y2: string, z2: string, b: string, f: string) =>
  `$fill ~${x1} ~${y1} ~${z1} ~${x2} ~${y2} ~${z2} $(${b})${f}`
for (const [m, f] of Object.entries(MODES))
  write(`${BRUSH}/cube/${m}.mcfunction`, m === 'all'
    ? [`$fill ~-${R} ~-${R} ~-${R} ~${R} ~${R} ~${R} $(s8) outline`, box(`-${Q}`, `-${Q}`, `-${Q}`, Q, Q, Q, 's7', '')]
    : [ // 7 disjoint boxes: a filter looks at the original blocks only if no box overlaps another
      box(`-${R}`, `-${R}`, `-${R}`, `-${R}`, R, R, 's8', f), box(R, `-${R}`, `-${R}`, R, R, R, 's8', f),
      box(`-${Q}`, `-${R}`, `-${R}`, Q, R, `-${R}`, 's8', f), box(`-${Q}`, `-${R}`, R, Q, R, R, 's8', f),
      box(`-${Q}`, `-${R}`, `-${Q}`, Q, `-${R}`, Q, 's8', f), box(`-${Q}`, R, `-${Q}`, Q, R, Q, 's8', f),
      box(`-${Q}`, `-${Q}`, `-${Q}`, Q, Q, Q, 's7', f),
    ])

// every block except air, for `fill … replace #mapcraft_editor:not_air` (block lists from scripts/gen-registries.sh).
// One pack serves every supported version: a block missing from one of them is optional, or the tag fails to load there.
const air = new Set(['minecraft:air', 'minecraft:cave_air', 'minecraft:void_air'])
const REG = path.join(ROOT, 'app/src/core/data/registries')
const lists: string[][] = fs.readdirSync(REG).filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(fs.readFileSync(path.join(REG, f), 'utf8')).block)
const blocks = [...new Set(lists.flat())].sort()
write(`${DP}/tags/block/not_air.json`, [JSON.stringify({ replace: false, values: blocks.filter((b) => !air.has(b)).map((b) => lists.every((l) => l.includes(b)) ? b : { id: b, required: false }) }, null, '\t')])

// Cursor models (resource pack) + cursor/shape (datapack): the cursor shows the silhouette edges of the shape the brush fills,
// drawn in a 16-unit cube that cursor/shape scales by the width (so every edge stays 0.05 block thick).
// The item_display item is glass with custom_model_data; assets/minecraft/items/glass.json picks the model, plain glass without the pack.
const RP = path.join(ROOT, 'resource-pack/assets')
const TYPES = ['sphere', 'cube', 'diamond'] // MC_BrushType 0, 1, 2

// solid voxels of the shape (indices 0..n-1), inner cavities filled so only the outer hull is drawn
function solid(shape: string, n: number): (i: number, j: number, k: number) => boolean {
  const r = (n - 1) / 2, N = n + 2, key = (i: number, j: number, k: number) => (i + 1) * N * N + (j + 1) * N + (k + 1)
  const inShape = (i: number, j: number, k: number) =>
    i >= 0 && j >= 0 && k >= 0 && i < n && j < n && k < n && (shape === 'cube' || cell(shape, n, [i - r, j - r, k - r]) !== undefined)
  const out = new Set<number>(), todo: P[] = [[-1, -1, -1]]
  out.add(key(-1, -1, -1))
  while (todo.length) {
    const [i, j, k] = todo.pop()!
    for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
      const p: P = [i + a, j + b, k + c]
      if (p.some((v) => v < -1 || v > n) || out.has(key(...p)) || inShape(...p)) continue
      out.add(key(...p)); todo.push(p)
    }
  }
  return (i, j, k) => i >= 0 && j >= 0 && k >= 0 && i < n && j < n && k < n && !out.has(key(i, j, k))
}

// one thin box per run of crease edges (an edge is drawn when its 4 voxels are not 0, 4 or 2 side by side)
function edgeModel(shape: string, n: number) {
  const s = (v: number) => Number(v.toFixed(4)), u = 16 / n, h = 0.4 / n, full = solid(shape, n)
  const faces = Object.fromEntries(['north', 'south', 'east', 'west', 'up', 'down'].map((f) => [f, { texture: '#all' }]))
  const elements: object[] = []
  for (const a of [0, 1, 2]) {
    const [b, c] = [0, 1, 2].filter((x) => x !== a)
    for (let U = 0; U <= n; U++)
      for (let V = 0; V <= n; V++) {
        let start = -1
        for (let t = 0; t <= n; t++) {
          let draw = false
          if (t < n) {
            const occ = [[U - 1, V - 1], [U, V - 1], [U - 1, V], [U, V]].map(([p, q]) => {
              const v: P = [0, 0, 0]; v[a] = t; v[b] = p; v[c] = q
              return full(...v)
            })
            const cnt = occ.filter(Boolean).length
            draw = cnt === 1 || cnt === 3 || (cnt === 2 && occ[0] === occ[3])
          }
          if (draw && start < 0) start = t
          if (!draw && start >= 0) {
            const from: number[] = [0, 0, 0], to: number[] = [0, 0, 0]
            from[a] = s(start * u - h); to[a] = s(t * u + h)
            from[b] = s(U * u - h); to[b] = s(U * u + h)
            from[c] = s(V * u - h); to[c] = s(V * u + h)
            elements.push({ from, to, faces })
            start = -1
          }
        }
      }
  }
  return { textures: { all: 'mapcraft:block/cursor', particle: 'mapcraft:block/cursor' }, elements }
}

const json = (v: unknown) => [JSON.stringify(v, null, '\t')]
const cursors: [string, string, number, number][] = [['mapcraft:cursor', 'mapcraft:item/cursor', 1, 1]] // [cmd, model, key, width]
write(`${RP}/mapcraft/models/item/cursor.json`, json(edgeModel('cube', 1)))
TYPES.forEach((shape, type) => {
  for (const n of SIZES) {
    write(`${RP}/mapcraft/models/item/brush/${shape}_${n}.json`, json(edgeModel(shape, n)))
    cursors.push([`mapcraft:brush/${shape}_${n}`, `mapcraft:item/brush/${shape}_${n}`, type * 100 + n, n])
  }
})
write(`${RP}/minecraft/items/glass.json`, json({
  model: {
    type: 'minecraft:select', property: 'minecraft:custom_model_data', index: 0,
    cases: cursors.map(([when, model]) => ({ when, model: { type: 'minecraft:model', model } })),
    fallback: { type: 'minecraft:model', model: 'minecraft:block/glass' },
  },
}))
write(path.join(DP, 'function/built_in/cursor/shape.mcfunction'), [
  '# Generated by scripts/gen-brush.ts. Run as the player (from cursor/width_draw): cursor One gets the model and size of key #shape (MC_BrushType*100 + width, 1 = one block).',
  'scoreboard players operation @s MC_CursorShape = #shape MC_Calc',
  'scoreboard players operation #cursor_owner MC_Calc = @s MC_PlayerID',
  ...cursors.map(([cmd, , k, n]) =>
    `execute if score #shape MC_Calc matches ${k} as @e[tag=Cursor,tag=One] if score @s MC_CursorTemp = #cursor_owner MC_Calc run data merge entity @s {item:{id:"minecraft:glass",count:1,components:{"minecraft:custom_model_data":{strings:["${cmd}"]}}},transformation:{translation:[0f,${n / 2}f,0f],scale:[${n}f,${n}f,${n}f]}}`),
])
