#!/usr/bin/env bash
# Generates app/src/core/data/registries.json from the server data reports.
# Usage: gen-registries.sh [--version 26.3]   (needs the jar cached by boot-test.sh)
set -euo pipefail
VERSION=26.3
[ "${1:-}" = "--version" ] && VERSION="$2"

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
JAR="$ROOT/.cache/server/$VERSION/server.jar"
OUT="$ROOT/.cache/reports/$VERSION"
[ -f "$JAR" ] || { echo "FAIL: $JAR missing; run: bash scripts/boot-test.sh tests/boot/ok --version $VERSION"; exit 1; }

# cwd inside .cache: the bundler extracts libraries/, versions/, logs/ into it
mkdir -p "$OUT" "$ROOT/.cache/gen"
cd "$ROOT/.cache/gen"
java -DbundlerMainClass=net.minecraft.data.Main -jar "$JAR" --server --reports --output "$OUT" 2>&1 | tail -5

mkdir -p "$ROOT/app/src/core/data"
node - "$JAR" "$OUT" "$VERSION" "$ROOT/app/src/core/data/registries.json" <<'JS'
const fs = require("fs"), cp = require("child_process");
const [jar, out, version, dest] = process.argv.slice(2);
const vj = JSON.parse(cp.execFileSync("unzip", ["-p", jar, "version.json"], { encoding: "utf8" }));
const reg = JSON.parse(fs.readFileSync(`${out}/reports/registries.json`, "utf8"));
const keys = (n) => {
  if (!reg[n]) throw new Error("missing registry " + n);
  return Object.keys(reg[n].entries).sort();
};
// enchantments are data-driven: take them from the generated data pack
const ench = (dir => fs.readdirSync(dir).filter(f => f.endsWith(".json")).map(f => "minecraft:" + f.slice(0, -5)).sort())(
  `${out}/data/minecraft/enchantment`);
const pv = vj.pack_version;
const r = {
  version, data_major: pv.data_major, data_minor: pv.data_minor,
  resource_major: pv.resource_major, resource_minor: pv.resource_minor,
  block: keys("minecraft:block"), item: keys("minecraft:item"),
  entity_type: keys("minecraft:entity_type"), sound_event: keys("minecraft:sound_event"),
  mob_effect: keys("minecraft:mob_effect"), enchantment: ench,
  trigger_type: keys("minecraft:trigger_type"), recipe_type: keys("minecraft:recipe_serializer"),
};
fs.writeFileSync(dest, JSON.stringify(r, null, 2) + "\n");
console.log(Object.entries(r).map(([k, v]) => k + "=" + (Array.isArray(v) ? v.length : v)).join(" "));
JS
