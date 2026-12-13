#!/usr/bin/env bash
# Boots a real Minecraft server with the given datapacks; exit 1 on datapack errors.
# Usage: [BOOT_WAIT=<regex>] boot-test.sh <datapack dir>... [--version 26.4]
set -euo pipefail
VERSION=26.4; PACKS=()
while [ $# -gt 0 ]; do
  case "$1" in --version) VERSION="$2"; shift 2;; *) PACKS+=("$(cd "$1" && pwd)") || exit 1; shift;; esac
done
[ ${#PACKS[@]} -gt 0 ] || { echo "usage: boot-test.sh <datapack dir>... [--version X]"; exit 1; }

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
JAR_DIR="$ROOT/.cache/server/$VERSION"; JAR="$JAR_DIR/server.jar"
RUN="$ROOT/.cache/run${BOOT_RUN:+/$BOOT_RUN}"  # BOOT_RUN=<name>: separate dir for parallel runs

# the expected sha1 is saved next to the jar so the cached copy can be verified offline
if [ ! -f "$JAR" ] || [ "$(sha1sum "$JAR" | cut -d" " -f1)" != "$(cat "$JAR.sha1" 2>/dev/null)" ]; then
  mkdir -p "$JAR_DIR"
  # node prints "<url> <sha1>" for the server download of $VERSION
  vurl=$(curl -fsSL https://piston-meta.mojang.com/mc/game/version_manifest_v2.json | node -e '
    const m=JSON.parse(require("fs").readFileSync(0,"utf8"));const v=m.versions.find(x=>x.id===process.argv[1]);
    if(!v)process.exit(1);console.log(v.url)' "$VERSION") || { echo "FAIL: version $VERSION not in manifest"; exit 1; }
  read -r url sha < <(curl -fsSL "$vurl" | node -e '
    const d=JSON.parse(require("fs").readFileSync(0,"utf8")).downloads.server;console.log(d.url,d.sha1)') \
    || { echo "FAIL: version json"; exit 1; }
  curl -fsSL "$url" -o "$JAR.part" || { echo "FAIL: download"; rm -f "$JAR.part"; exit 1; }
  [ "$(sha1sum "$JAR.part" | cut -d' ' -f1)" = "$sha" ] || { echo "FAIL: sha1 mismatch"; rm -f "$JAR.part"; exit 1; }
  mv "$JAR.part" "$JAR"; echo "$sha" > "$JAR.sha1"
fi

rm -rf "$RUN"; mkdir -p "$RUN/world/datapacks"
i=0; for p in "${PACKS[@]}"; do i=$((i+1)); cp -r "$p" "$RUN/world/datapacks/$i-$(basename "$p")"; done  # index: two packs may share a folder name
echo "eula=true" > "$RUN/eula.txt"
cat > "$RUN/server.properties" <<PROPS
level-type=minecraft\:flat
online-mode=false
server-port=$((20000 + RANDOM % 20000))
spawn-protection=0
view-distance=2
simulation-distance=2
generate-structures=false
spawn-monsters=false
enable-status=false
PROPS

cd "$RUN"
touch stop.flag; rm stop.flag
# stdin feeder: sends "stop" once stop.flag appears (works in Git Bash and Linux, no FIFO)
{ while [ ! -f stop.flag ]; do sleep 0.5; done; echo stop; } | java -jar "$JAR" --nogui > server.log 2>&1 &
JPID=$!
# make sure no java is left behind, even on error/ctrl-c
cleanup() { touch stop.flag; kill "$JPID" 2>/dev/null || true; taskkill //F //PID "$JPID" >/dev/null 2>&1 || true; }
trap cleanup EXIT

rc=0; i=0
until grep -q 'Done (' server.log; do
  sleep 1; i=$((i+1))
  if [ $i -ge 180 ]; then echo "FAIL: timeout waiting for Done"; rc=1; break; fi
  kill -0 "$JPID" 2>/dev/null || { echo "FAIL: server exited early"; rc=1; break; }
done
# BOOT_WAIT=<regex>: keep ticking until the log matches (for schedule-based tests)
if [ $rc -eq 0 ] && [ -n "${BOOT_WAIT:-}" ]; then
  i=0
  until grep -qE "$BOOT_WAIT" server.log; do
    sleep 1; i=$((i+1))
    if [ $i -ge 120 ]; then echo "FAIL: timeout waiting for $BOOT_WAIT"; rc=1; break; fi
    kill -0 "$JPID" 2>/dev/null || { echo "FAIL: server exited early"; rc=1; break; }
  done
fi
touch stop.flag
# graceful stop, up to 30s, then force
for _ in $(seq 60); do kill -0 "$JPID" 2>/dev/null || break; sleep 0.5; done

bad=$(grep -E 'Failed to load datapacks|Registry loading errors|Failed to parse |Failed to load function|Error reading pack metadata|Couldn.t (load|parse)|FAIL:' server.log | grep -v 'No key layers in MapLike' || true)
if [ -n "$bad" ]; then echo "$bad"; rc=1; fi
[ $rc -eq 0 ] && echo "boot OK ($VERSION)"
exit $rc
