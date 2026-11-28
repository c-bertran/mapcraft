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

// every block except air, for `fill … replace #mapcraft_editor:not_air` (block list from scripts/gen-registries.sh)
const air = new Set(['minecraft:air', 'minecraft:cave_air', 'minecraft:void_air'])
const blocks: string[] = JSON.parse(fs.readFileSync(path.join(ROOT, 'app/src/core/data/registries.json'), 'utf8')).block
write(`${DP}/tags/block/not_air.json`, [JSON.stringify({ replace: false, values: blocks.filter((b) => !air.has(b)) }, null, '\t')])
