// Regenerates data/t/function/case/brush_*.mcfunction and data/t/function/run.mcfunction.
// Expected shapes are read from the CURRENT unshrunk brush code (golden), run from the repo root:
//   node tests/boot/mapcraft-tests/gen.mjs
import fs from 'node:fs'
const B = 'datapack/data/mapcraft/function/built_in/paintbrush/brush'
const OUT = 'tests/boot/mapcraft-tests/data/t/function'
const o = (s) => (s === '~' ? 0 : Number(s.slice(1)))
const R = 20 // x offset of the reference copy
const cases = []
for (const shape of ['cube', 'sphere', 'diamond'])
  for (const size of [3, 5]) {
    const r = (size - 1) / 2
    // golden: pos -> 'dirt' (source y=-63) | 'stone' (source y=-64)
    const D = new Map()
    for (const l of fs.readFileSync(`${B}/${shape}/${size}/all.mcfunction`, 'utf8').split(/\r?\n/)) {
      if (!l.trim() || l.startsWith('#')) continue
      const m = l.match(/^clone ~ (-6[34]) ~ ~ -6[34] ~ (~-?\d*) (~-?\d*) (~-?\d*) replace force$/)
      if (!m) throw new Error('unexpected line: ' + l)
      D.set([m[2], m[3], m[4]].map(o).join(','), m[1] === '-63' ? 'dirt' : 'stone')
    }
    const key = (x, y, z) => [x, y, z].join(',')
    // pre-placed glass: centre, a neighbour, one outside the shape, the corner (in only for cube)
    const glass = [[0, 0, 0], [1, 0, 0], [r + 1, 0, 0], [r, r, r]]
    for (const mode of ['All', 'Air', 'Block']) {
      const exp = new Map()
      for (const g of glass) exp.set(key(...g), 'glass')
      for (const [k, b] of D) {
        const had = exp.has(k)
        if (mode === 'All' || (mode === 'Air' && !had) || (mode === 'Block' && had)) exp.set(k, b)
      }
      const name = `brush_${shape}_${size}_${mode.toLowerCase()}`
      const a = r + 1
      const L = [
        `fill -8 -62 -8 28 -42 8 air`,
        `setblock 0 -64 0 stone`, `setblock 0 -63 0 dirt`,
        ...glass.map(([x, y, z]) => `setblock ${x} ${-50 + y} ${z} glass`),
        `summon marker 0 -50 0 {Tags:["t_brush","Draw${mode}"]}`,
        `execute as @e[tag=t_brush] at @s run function mapcraft:built_in/paintbrush/brush/${shape}/${size}/main`,
        `kill @e[tag=t_brush]`,
        ...[...exp].map(([k, b]) => { const [x, y, z] = k.split(',').map(Number); return `setblock ${R + x} ${-50 + y} ${z} ${b}` }),
        `execute if blocks ${-a} ${-50 - a} ${-a} ${a} ${-50 + a} ${a} ${R - a} ${-50 - a} ${-a} all run say PASS:${name}`,
        `execute unless blocks ${-a} ${-50 - a} ${-a} ${a} ${-50 + a} ${a} ${R - a} ${-50 - a} ${-a} all run say FAIL:${name}`,
      ]
      fs.writeFileSync(`${OUT}/case/${name}.mcfunction`, L.join('\n') + '\n')
      cases.push(name)
    }
  }
fs.writeFileSync(`${OUT}/run.mcfunction`,
  ['forceload add -16 -16 31 15', 'say PASS:trivial', 'function t:get_block',
   ...cases.map((c) => `function t:case/${c}`), 'forceload remove all'].join('\n') + '\n')

// get_block: the real functions test `Inventory:[{Slot:7b,...}]`, which only a player has (a villager's
// Inventory entries carry no Slot). So the adapter is slot7b with `Slot:7b,` stripped, and the table is
// every (item -> block) pair of the current code, checked with a villager holding the item.
// slot8b must equal slot7b apart from the slot number, so one table covers both.
const G = 'datapack/data/mapcraft/function/built_in/player/get_block'
const s7 = fs.readFileSync(`${G}/slot7b.mcfunction`, 'utf8').split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('#'))
const s8 = fs.readFileSync(`${G}/slot8b.mcfunction`, 'utf8').split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('#'))
if (s7.join('\n') !== s8.join('\n').replaceAll('Slot:8b', 'Slot:7b')) throw new Error('slot7b and slot8b differ')
const EMPTY = 'execute unless entity @s[nbt={Inventory:[{Slot:7b}]}] run setblock ~ ~ ~ minecraft:air' // empty slot clears the block
const P = '4 -50 12'
const adapter = [], table = []
for (const l of s7) {
  if (l === EMPTY) { adapter.push(l.replace('[{Slot:7b}]', '[{}]')); continue }
  const m = l.match(/^execute if entity @s\[nbt=\{Inventory:\[\{Slot:7b,id:"(minecraft:\w+)"\}\]\}\] run setblock ~ ~ ~ (minecraft:\w+)$/)
  if (!m) throw new Error('unexpected line: ' + l)
  adapter.push(l.replace('Slot:7b,', ''))
  table.push(`data modify entity @e[tag=t_gb,limit=1] Inventory set value [{id:"${m[1]}",count:1}]`, `setblock ${P} air`,
    `execute as @e[tag=t_gb] positioned ${P} run function t:gb_adapter`,
    `execute unless block ${P} ${m[2]} run say FAIL:get_block_${m[1]}`,
    `execute unless block ${P} ${m[2]} run tag @e[tag=t_gb] add bad`)
}
fs.writeFileSync(`${OUT}/gb_adapter.mcfunction`, adapter.join('\n') + '\n')
fs.writeFileSync(`${OUT}/gb_table.mcfunction`, table.join('\n') + '\n')
