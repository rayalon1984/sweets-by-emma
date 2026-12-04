#!/usr/bin/env bash
# Compress a phone video into a short muted loop for the feed, plus a poster frame.
# Usage: scripts/add-video.sh <input-video> <name>   ->  public/videos/<name>.mp4 + <name>.jpg
set -euo pipefail
in="$1"; name="$2"
out_dir="$(cd "$(dirname "$0")/.." && pwd)/public/videos"
mkdir -p "$out_dir"
# 720px tall portrait, max 15 s, no audio, H.264 for every phone. CRF 28 keeps most loops far under the 25 MiB Cloudflare file limit.
ffmpeg -y -i "$in" -t 15 -an -vf "scale=-2:'min(1280,ih)',fps=30" -c:v libx264 -preset slow -crf 28 -pix_fmt yuv420p -movflags +faststart "$out_dir/$name.mp4"
ffmpeg -y -i "$out_dir/$name.mp4" -frames:v 1 -q:v 3 "$out_dir/$name.jpg"
size=$(stat -f%z "$out_dir/$name.mp4" 2>/dev/null || stat -c%s "$out_dir/$name.mp4")
if [ "$size" -gt 25000000 ]; then echo "Too big ($size bytes): raise CRF or shorten." >&2; exit 1; fi
echo "Added public/videos/$name.mp4 ($size bytes) and poster $name.jpg"
