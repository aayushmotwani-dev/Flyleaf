#!/bin/bash
# Installs the test build in an iPhone simulator and lets test/phone.js use it: test/phone.sh <App.app> <folder for pictures>
set -u
APP=$1; OUT=$2; ID=app.flyleaf.desk; LOG=$OUT/log.txt
mkdir -p "$OUT"; : > "$LOG"

PHONE=$(xcrun simctl list devices available | grep -E '^ +iPhone' | grep -oE '[0-9A-F-]{36}' | head -1)
xcrun simctl list devices | grep "$PHONE"
xcrun simctl boot "$PHONE"; xcrun simctl bootstatus "$PHONE" -b > /dev/null
xcrun simctl install "$PHONE" "$APP" || exit 1

run() { # starts the app and waits for this DONE line, taking the pictures it asks for
  xcrun simctl launch --console-pty --terminate-running-process "$PHONE" "$ID" >> "$LOG" 2>&1 &
  if [ -n "${2:-}" ]; then # the app clears its inbox when it starts, so the file comes after that
    sleep 12; mkdir -p "$(dirname "$2")"; cp "$OUT/River.epub" "$2"
    xcrun simctl openurl "$PHONE" "file://$2" || echo "SMOKE FAILED the simulator did not take the file" >> "$LOG"
  fi
  for _ in $(seq 1 240); do
    for picture in $(grep -oE 'SMOKE PICTURE [0-9a-z-]+' "$LOG" | cut -d' ' -f3 | sort -u); do
      [ -f "$OUT/$picture.png" ] || xcrun simctl io "$PHONE" screenshot "$OUT/$picture.png" > /dev/null 2>&1
    done
    grep -qE "SMOKE DONE ($1|with an error)" "$LOG" && break
    sleep 1
  done
  xcrun simctl terminate "$PHONE" "$ID"; sleep 2
}
run 'first run'
run 'second run'

# A book from outside, the way the Files app hands it over
HOME_OF_APP=$(xcrun simctl get_app_container "$PHONE" "$ID" data)
run 'third run' "$HOME_OF_APP/Documents/Inbox/River.epub"

grep -oE 'SMOKE .*' "$LOG"
grep -q 'SMOKE DONE third run' "$LOG" && ! grep -q 'SMOKE FAILED' "$LOG"
