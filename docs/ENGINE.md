# Local engine

The free, self-hosted route for real generation, beside fal.ai and demo mode.
Started 2026-12-19. Not yet connected to the app (stage 3).

## What is installed on the owner's Mac (M4, 24 GB)

- **ComfyUI** in `~/ComfyUI`, with its own Python 3.12 environment in `~/ComfyUI/.venv`.
  Start it with `cd ~/ComfyUI && .venv/bin/python main.py --listen 127.0.0.1 --port 8188`.
- **GGUF loader add-on** in `~/ComfyUI/custom_nodes/ComfyUI-GGUF`, needed because the
  compact model files below use that format.
- **Wan 2.2 TI2V 5B** video model (Apache 2.0 per the Wan-AI model page), about 9.4 GB:
  - `models/unet/Wan2.2-TI2V-5B-Q5_K_M.gguf` (QuantStack)
  - `models/text_encoders/umt5-xxl-encoder-Q5_K_M.gguf` (city96)
  - `models/vae/wan2.2_vae.safetensors` (Comfy-Org)

## Measured on this Mac

| Clip | Steps | Time |
|---|---|---|
| 832x480, 25 frames (1 second) | 20 | 12 minutes (about 30 seconds a step) |
| 1280x704, 121 frames (5 seconds) | 20 | see the session log; started 2026-12-19 |

## Finishing step

`scripts/finish-video.sh in.mp4 out.mp4 [720p|1080p|4k] [24|30|60]`

Converts any clip to a chosen size and frame rate with FFmpeg only: Lanczos scaling
and motion-compensated frame interpolation. A 5-second 720p 24 fps clip becomes
4K 60 fps in about 26 seconds. It does not invent detail; an AI upscaler
(Real-ESRGAN or SeedVR2) and an AI interpolator (RIFE) replace the two filters later.

## Next

1. Finish the 720p timing and decide whether video stays on the Mac or moves to a rented GPU.
2. Add an image model.
3. Add a `local` provider in `lib/providers` that queues jobs to ComfyUI's API.
