#!/bin/bash
# Rebuild the five four-second, silent homepage excerpts from the campaign films.
set -euo pipefail
cd "$(dirname "$0")/.."
out=media/reel
mkdir -p "$out"
temp=$(mktemp -d)
trap 'rm -rf "$temp"' EXIT
shot() {
  local source=$1 start=$2 frames=$3 crop=$4
  local file="$temp/line-$(wc -l < "$temp/shots.txt" | tr -d ' ').mp4"
  ffmpeg -loglevel error -ss "$start" -i "assets/video/$source.mp4" \
    -map 0:v:0 -an -vf "fps=25,$crop,scale=1280:720:flags=lanczos,setsar=1,format=yuv420p" \
    -frames:v "$frames" -c:v libx264 -crf 23 -preset medium -g 25 -sc_threshold 0 "$file"
  printf "file '%s'\n" "$file" >> "$temp/shots.txt"
}
touch "$temp/shots.txt"
shot apple-relax-skating 1.84 48 "crop=1088:612:192:0"
shot apple-relax-skating 9.16 52 null
shot apple-watch-saudi 5.84 44 "crop=1136:640:76:12"
shot apple-watch-saudi 7.68 21 "crop=1136:640:72:12"
shot apple-watch-saudi 8.60 35 "crop=1136:640:68:16"
shot lr-land-of 95.68 65 "crop=944:530:70:156"
shot lr-land-of 98.52 35 "crop=944:530:50:90"
shot fab-heartbeat 26.32 39 "crop=944:530:180:92"
shot fab-heartbeat 28.16 26 "crop=944:530:144:92"
shot fab-heartbeat 36.32 35 "crop=944:530:156:92"
shot apple-switchers-tahani 3.52 100 null
ffmpeg -loglevel error -y -f concat -safe 0 -i "$temp/shots.txt" -c copy \
  -movflags +faststart "$out/cut.mp4"
# The editorial notes and the no-autoplay view use the same five stills.
for pair in 0:0.00 1:6.28 2:10.12 3:15.40 4:16.76; do
  ffmpeg -loglevel error -y -ss "${pair#*:}" -i "$out/cut.mp4" -frames:v 1 \
    -q:v 2 "$out/frame-${pair%:*}.jpg" -vf scale=160:90 -frames:v 1 \
    -q:v 4 "$out/thumb-${pair%:*}.jpg"
done
