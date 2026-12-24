#!/usr/bin/env bash
# The phone sizes of Pulse's and Traybay's window clips on the homepage
# (clip-app-phone.mp4), encoded from their VP9 WebMs. Run it again whenever a
# clip-app is re-recorded.
#
# On a phone the windows show 280px wide, so 840 pixels at 3x: 874 wide keeps
# them sharp (and both heights even). H.264 only: at this quality it is well
# under VP9's size for these clips, and every phone plays it. Scribe needs no
# file of its own: its full tour.mp4 is already about the size a phone needs.
#   scripts/product-clips/phone-clips.sh
set -euo pipefail
BUILDS=$(cd "$(dirname "$0")/../../public/builds" && pwd)

for spec in "pulse 874 1426" "traybay 874 920"; do
  read -r app w h <<<"$spec"
  ffmpeg -loglevel error -y -i "$BUILDS/$app/clip-app.webm" -an -vf "scale=$w:$h:flags=lanczos,format=yuv420p" \
    -c:v libx264 -preset veryslow -crf 27 -profile:v high -movflags +faststart "$BUILDS/$app/clip-app-phone.mp4"
  ls -l "$BUILDS/$app/clip-app-phone.mp4"
done
