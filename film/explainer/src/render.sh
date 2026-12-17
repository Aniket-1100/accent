#!/usr/bin/env bash
# Re-renders both formats from scratch (run from film/explainer/ in Git Bash; needs Node, Python + numpy, FFmpeg, Chrome):
#   bash src/render.sh
# For each format: build index.html -> read the sound cues from the timeline -> synthesise the soundtrack ->
# HyperFrames render -> master + mux the audio (re-measured on the encoded file) -> poster + check frames.
# Finally index.html is rebuilt as the square (main) version.
set -euo pipefail
cd "$(dirname "$0")/.."
H="node ${HF_SKILLS:-D:/templates/.agents/skills}/hyperframes/scripts/plugin-cli.mjs"
export HYPERFRAMES_BROWSER_PATH="${HYPERFRAMES_BROWSER_PATH:-C:/Program Files/Google/Chrome/Application/chrome.exe}"
mkdir -p out frames-check
for fmt in square vertical; do
  size=$([ "$fmt" = square ] && echo 1080x1080 || echo 1080x1920)
  node src/build.mjs "$fmt"
  node src/cues.mjs
  python src/audio.py "$fmt"
  $H render --quality delivery -o "out/raw-$fmt.mp4"
  node src/master.mjs "$fmt"
  f="out/simran-explainer-$size.mp4"
  ffmpeg -v error -y -sseof -0.04 -i "$f" -frames:v 1 -q:v 2 "out/poster-$size.jpg"
  mkdir -p "frames-check/$size"
  for t in 0.5 2.5 4.2 6.0 7.8 9.6 11.5 13.0 14.5; do
    ffmpeg -v error -y -ss "$t" -i "$f" -frames:v 1 -q:v 2 "frames-check/$size/t$(printf '%05.2f' "$t").jpg"
  done
  ffmpeg -v error -y -sseof -0.04 -i "$f" -frames:v 1 -q:v 2 "frames-check/$size/t15.00.jpg"
done
node src/build.mjs square
echo "done: out/simran-explainer-1080x1080.mp4, out/simran-explainer-1080x1920.mp4, posters, frames-check/"
