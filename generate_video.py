import os
import time
import modal

app = modal.App("ipad-video-studio-cli")
vol = modal.Volume.from_name("video-models-vol", create_if_missing=True)

image = (
    modal.Image.debian_slim(python_version="3.11")
    .apt_install("ffmpeg", "libgl1", "libglib2.0-0")
    .pip_install(
        "torch>=2.5.0",
        "diffusers>=0.32.2",
        "transformers>=4.49.0",
        "accelerate>=1.3.0",
        "safetensors",
        "sentencepiece",
        "imageio[ffmpeg]",
        "sageattention",
        "flash-attn",
    )
    .env({"PYTORCH_CUDA_ALLOC_CONF": "expandable_segments:True"})
)


@app.cls(
    image=image,
    # Leave "!" off H100 so Modal can auto-upgrade to 141GB H200 for free when idle
    gpu="H100",
    volumes={"/models": vol},
    scaledown_window=60,
    enable_memory_snapshot=True,
    timeout=1800,
)
class VideoCLI:
    @modal.enter(snap=True)
    def init_cuda(self):
        import torch

        torch.backends.cuda.matmul.allow_tf32 = True
        self.is_h200_upgrade = torch.cuda.get_device_properties(0).total_memory > 100e9
        vram_gb = torch.cuda.get_device_properties(0).total_memory / 1e9
        if self.is_h200_upgrade:
            print("H200 Free Upgrade Active! Detected >100GB VRAM")
        else:
            print(f"GPU VRAM detected: {vram_gb:.1f} GB")

    @modal.method()
    def generate(
        self,
        model: str = "wan22",
        prompt: str = "A cinematic tracking shot of ocean waves breaking over volcanic basalt at golden hour, 35mm film grain",
        negative_prompt: str = "blurry, distorted anatomy, watermark, low contrast, static frame",
        width: int = 1280,
        height: int = 720,
        num_frames: int = 81,
        steps: int = 35,
        guidance_scale: float = 5.0,
    ) -> dict:
        import tempfile
        import torch
        from diffusers.utils import export_to_video

        if model == "wan22":
            from diffusers import AutoencoderKLWan, WanPipeline
            from transformers import UMT5EncoderModel

            model_dir = "/models/wan22-14b"
            vae = AutoencoderKLWan.from_pretrained(model_dir, subfolder="vae", torch_dtype=torch.float32)
            text_encoder = UMT5EncoderModel.from_pretrained(
                model_dir, subfolder="text_encoder", torch_dtype=torch.float8_e4m3fn
            )
            pipe = WanPipeline.from_pretrained(
                model_dir,
                vae=vae,
                text_encoder=text_encoder,
                torch_dtype=torch.bfloat16,
            ).to("cuda")
            fps = 16
        else:
            from diffusers import LTXPipeline

            model_dir = "/models/ltx-2.5"
            pipe = LTXPipeline.from_pretrained(model_dir, torch_dtype=torch.bfloat16).to("cuda")
            fps = 24

        pipe.vae.enable_tiling(tile_sample_min_width=512, tile_sample_min_height=512)
        try:
            from sageattention import sageattn

            pipe.transformer.set_attn_processor(sageattn)
        except Exception:
            pass

        started = time.time()
        frames_list = pipe(
            prompt=prompt,
            negative_prompt=negative_prompt,
            width=width,
            height=height,
            num_frames=num_frames,
            num_inference_steps=steps,
            guidance_scale=guidance_scale,
        ).frames[0]

        with tempfile.NamedTemporaryFile(suffix=".mp4", delete=False) as tmp:
            export_to_video(frames_list, tmp.name, fps=fps)
            with open(tmp.name, "rb") as f:
                video_bytes = f.read()
        os.unlink(tmp.name)

        elapsed = round(time.time() - started, 1)
        status_note = "H200 Free Upgrade Active!" if self.is_h200_upgrade else "Standard H100 Run"
        return {"video_bytes": video_bytes, "elapsed_sec": elapsed, "status_note": status_note}


@app.local_entrypoint()
def main(
    model: str = "wan22",
    prompt: str = "A cinematic tracking shot of ocean waves breaking over volcanic basalt at golden hour, 35mm film grain",
    output_path: str = "output_video.mp4",
):
    result = VideoCLI().generate.remote(model=model, prompt=prompt)
    with open(output_path, "wb") as f:
        f.write(result["video_bytes"])
    print(f"[{result['status_note']}] Saved {output_path} in {result['elapsed_sec']}s")
