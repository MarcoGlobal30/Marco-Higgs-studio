#!/usr/bin/env bash
# Finishing step: takes any clip and writes it at a chosen size and frame rate.
#   scripts/finish-video.sh in.mp4 out.mp4 [720p|1080p|4k] [24|30|60]
# "Fast" mode only: FFmpeg's Lanczos scaling and motion-compensated frame
# interpolation. No AI model is involved, so detail is not invented; the AI
# upscaler and interpolator replace these two filters later (docs/ENGINE.md).
set -euo pipefail

in="${1:?input file}"; out="${2:?output file}"; res="${3:-1080p}"; fps="${4:-30}"

case "$res" in
  720p) h=720 ;; 1080p) h=1080 ;; 4k) h=2160 ;;
  *) echo "Size must be 720p, 1080p or 4k." >&2; exit 2 ;;
esac
case "$fps" in 24|30|60) ;; *) echo "Frame rate must be 24, 30 or 60." >&2; exit 2 ;; esac

IFS=, read -r src_h src_rate < <(ffprobe -v error -select_streams v:0 \
  -show_entries stream=height,r_frame_rate -of csv=p=0 "$in")
src_fps=$(awk -F/ '{ printf "%.3f", $1 / ($2 ? $2 : 1) }' <<<"$src_rate")

filters=()
# Scale first when shrinking, last when enlarging, so interpolation always
# runs on the smaller picture.
if [ "$h" -lt "$src_h" ]; then filters+=("scale=-2:${h}:flags=lanczos"); fi
if awk "BEGIN { exit !($fps > $src_fps + 0.01) }"; then
  filters+=("minterpolate=fps=${fps}:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1")
else
  filters+=("fps=${fps}")
fi
if [ "$h" -gt "$src_h" ]; then filters+=("scale=-2:${h}:flags=lanczos"); fi
vf=$(IFS=,; echo "${filters[*]}")

ffmpeg -hide_banner -loglevel error -y -i "$in" -vf "$vf" \
  -c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p \
  -c:a copy -movflags +faststart "$out"
