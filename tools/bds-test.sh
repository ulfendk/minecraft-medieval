#!/usr/bin/env bash
# Smoke test: load the packs into a Bedrock Dedicated Server (Docker), summon one
# of every entity, run the add-on's self test (items, rewards, the warhorse's barding,
# the lance, the portcullis) and the castle test (the castle and its residents, the kit
# tower, a trebuchet breaking a wall), and fail if they don't pass or the content log
# reports errors.
# Usage: tools/bds-test.sh   (run `npm run build` first)
set -euo pipefail

cd "$(dirname "$0")/.."
NAME=medieval-bds-test
DATA="$PWD/build/bds"
LEVEL=medieval_test
IMAGE=${BDS_IMAGE:-itzg/minecraft-bedrock-server:latest}
TIMEOUT=${BDS_TIMEOUT:-600}

uuid() { node -e "console.log(require('./build/$1/manifest.json').header.uuid)"; }
version() { node -e "console.log(JSON.stringify(require('./build/$1/manifest.json').header.version))"; }

docker rm -f "$NAME" >/dev/null 2>&1 || true
rm -rf "$DATA"
mkdir -p "$DATA/behavior_packs" "$DATA/resource_packs" "$DATA/worlds/$LEVEL"
cp -R build/behavior_pack "$DATA/behavior_packs/medieval_bp"
cp -R build/resource_pack "$DATA/resource_packs/medieval_rp"
echo "[{\"pack_id\":\"$(uuid behavior_pack)\",\"version\":$(version behavior_pack)}]" > "$DATA/worlds/$LEVEL/world_behavior_packs.json"
echo "[{\"pack_id\":\"$(uuid resource_pack)\",\"version\":$(version resource_pack)}]" > "$DATA/worlds/$LEVEL/world_resource_packs.json"

docker run -d --name "$NAME" --cap-add SYS_PTRACE \
  -e EULA=TRUE \
  -e LEVEL_NAME="$LEVEL" \
  -e LEVEL_TYPE=FLAT \
  -e GAMEMODE=creative \
  -e CONTENT_LOG_FILE_ENABLED=true \
  -e CONTENT_LOG_CONSOLE_OUTPUT_ENABLED=true \
  -e CONTENT_LOG_LEVEL=info \
  -v "$DATA:/data" \
  "$IMAGE" >/dev/null

cleanup() { docker rm -f "$NAME" >/dev/null 2>&1 || true; }
[ -n "${BDS_KEEP:-}" ] || trap cleanup EXIT

echo "Waiting for server (timeout ${TIMEOUT}s)..."
start=$(date +%s)
until docker logs "$NAME" 2>&1 | grep -q "Server started"; do
  if ! docker ps -q -f name="$NAME" | grep -q .; then
    docker logs "$NAME" 2>&1 | tail -50
    echo "Server container exited early"; exit 1
  fi
  if (( $(date +%s) - start > TIMEOUT )); then
    docker logs "$NAME" 2>&1 | tail -50
    echo "Timed out waiting for server"; exit 1
  fi
  sleep 5
done

send() { docker exec -u 0 "$NAME" send-command "$@"; }
send tickingarea add circle 0 0 0 4 medieval_test true
send tickingarea add circle -45 0 45 3 medieval_castle true
send tickingarea add circle 20 0 -70 3 medieval_siege true
send tickingarea add circle 42 0 42 2 medieval_lair true
send gamerule dodaylightcycle false
send gamerule domobspawning false
send difficulty easy
send time set noon
sleep 5
x=0
# One of every entity in the built pack (CI runs this job without node_modules).
for id in $(ls build/behavior_pack/entities | sed 's/\.json$//'); do
  send summon "medieval:$id" "$x" -60 6
  x=$((x + 3))
done
sleep 5
send scriptevent medieval:selftest
send scriptevent medieval:castletest
# The castle, tower and siege tests wait for the marker blocks to tick and the boulder to land (up to 30 s).
for _ in $(seq 1 30); do
  sleep 2
  [ "$(docker logs "$NAME" 2>&1 | grep -cE "(castle|tower|siege|warhorse|lair) (PASS|FAIL)")" -ge 5 ] && break
done
LOG=$(docker logs "$NAME" 2>&1)
echo "$LOG" | grep -iE "knights|medieval|error|warn|\[Scripting\]" | grep -vE "send-command|^\s*$" | tail -100 || true

if ! echo "$LOG" | grep -q "\[Knights & Castles\] loaded"; then
  echo "FAIL: add-on script did not report loading"; exit 1
fi
passes=$(echo "$LOG" | grep -c "selftest PASS" || true)
if echo "$LOG" | grep -q "selftest FAIL" || [ "$passes" -lt 1 ]; then
  echo "FAIL: the self test did not pass"; exit 1
fi
for t in castle tower siege warhorse lair; do
  if ! echo "$LOG" | grep -q "$t PASS"; then
    echo "FAIL: the $t test did not pass"; exit 1
  fi
done
if echo "$LOG" | grep -E "ERROR|\[error\]|Error\]" | grep -viE "Failed to connect|network|telemetry" | grep -q .; then
  echo "FAIL: content log has errors"; exit 1
fi
echo "PASS: Bedrock Dedicated Server loaded the packs without errors"
