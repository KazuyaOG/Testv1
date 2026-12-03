import os
import time
import modal

app = modal.App("ipad-video-studio-ui")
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
        "gradio>=5.0.0",
        "fastapi[standard]",
    )
    .env({"PYTORCH_CUDA_ALLOC_CONF": "expandable_segments:True"})
)

MODEL_PATHS = {
    "wan22": "/models/wan22-14b",
    "ltx25": "/models/ltx-2.5",
}


@app.cls(
    image=image,
    # Leave "!" off H100 so Modal can auto-upgrade to 141GB H200 for free when idle
    gpu="H100",
    volumes={"/models": vol},
    scaledown_window=60,
    enable_memory_snapshot=True,
    timeout=1800,
)
class VideoGenerator:
    @modal.enter(snap=True)
    def setup_env(self):
        import torch

        torch.backends.cuda.matmul.allow_tf32 = True
        self.is_h200_upgrade = torch.cuda.get_device_properties(0).total_memory > 100e9
        vram_gb = torch.cuda.get_device_properties(0).total_memory / 1e9
        if self.is_h200_upgrade:
            print("H200 Free Upgrade Active! Detected >100GB VRAM — bumping default batch_size=2")
            self.default_batch_size = 2
        else:
            print(f"GPU VRAM detected: {vram_gb:.1f} GB — running single-clip H100 sweet-spot")
            self.default_batch_size = 1

        self._loaded_model = None
        self.pipe = None

    def _ensure_model(self, model_key: str):
        import torch

        if self._loaded_model == model_key and self.pipe is not None:
            return

        if model_key == "wan22":
            from diffusers import AutoencoderKLWan, WanPipeline
            from transformers import UMT5EncoderModel

            model_dir = MODEL_PATHS["wan22"]
            vae = AutoencoderKLWan.from_pretrained(model_dir, subfolder="vae", torch_dtype=torch.float32)
            text_encoder = UMT5EncoderModel.from_pretrained(
                model_dir, subfolder="text_encoder", torch_dtype=torch.float8_e4m3fn
            )
            self.pipe = WanPipeline.from_pretrained(
                model_dir,
                vae=vae,
                text_encoder=text_encoder,
                torch_dtype=torch.bfloat16,
            ).to("cuda")
        else:
            from diffusers import LTXPipeline

            model_dir = MODEL_PATHS["ltx25"]
            self.pipe = LTXPipeline.from_pretrained(
                model_dir,
                torch_dtype=torch.bfloat16,
            ).to("cuda")

        self.pipe.vae.enable_tiling(tile_sample_min_width=512, tile_sample_min_height=512)
        try:
            from sageattention import sageattn

            self.pipe.transformer.set_attn_processor(sageattn)
            print("Attention backend: SageAttention / FlashAttention-3 enabled")
        except Exception:
            print("Attention backend: PyTorch Flash SDPA")

        self._loaded_model = model_key

    @modal.method()
    def generate(
        self,
        model_key: str = "wan22",
        prompt: str = "A cinematic tracking shot of ocean waves breaking over volcanic basalt at golden hour, 35mm film grain",
        negative_prompt: str = "blurry, distorted anatomy, watermark, low contrast, static frame",
        width: int = 1280,
        height: int = 720,
        num_frames: int = 81,
        steps: int = 35,
        guidance_scale: float = 5.0,
        batch_size: int | None = None,
    ) -> dict:
        import tempfile
        from diffusers.utils import export_to_video

        self._ensure_model(model_key)
        active_batch = batch_size if batch_size is not None else self.default_batch_size
        fps = 16 if model_key == "wan22" else 24

        started = time.time()
        output = self.pipe(
            prompt=prompt,
            negative_prompt=negative_prompt,
            width=width,
            height=height,
            num_frames=num_frames,
            num_inference_steps=steps,
            guidance_scale=guidance_scale,
            num_videos_per_prompt=active_batch,
        )
        frames_list = output.frames[0]

        with tempfile.NamedTemporaryFile(suffix=".mp4", delete=False) as tmp:
            export_to_video(frames_list, tmp.name, fps=fps)
            with open(tmp.name, "rb") as f:
                video_bytes = f.read()
        os.unlink(tmp.name)

        elapsed = round(time.time() - started, 1)
        status_note = "H200 Free Upgrade Active!" if self.is_h200_upgrade else "Standard H100 Run"
        return {
            "video_bytes": video_bytes,
            "elapsed_sec": elapsed,
            "status_note": status_note,
            "batch_size": active_batch,
        }


# Run with `modal serve web_ui.py` (or `modal deploy web_ui.py`) and open the *.modal.run link in iPad Safari
@app.function(image=image, timeout=1800)
@modal.concurrent(max_inputs=10)
@modal.asgi_app()
def safari_web_ui():
    import tempfile
    import gradio as gr
    from fastapi import FastAPI

    generator = VideoGenerator()

    def run_generation(model_choice, prompt, negative_prompt, resolution, frames, steps, cfg_scale):
        model_key = "wan22" if model_choice.startswith("Wan") else "ltx25"
        w_str, h_str = resolution.split("x")
        result = generator.generate.remote(
            model_key=model_key,
            prompt=prompt,
            negative_prompt=negative_prompt,
            width=int(w_str),
            height=int(h_str),
            num_frames=int(frames),
            steps=int(steps),
            guidance_scale=float(cfg_scale),
        )
        out = tempfile.NamedTemporaryFile(suffix=".mp4", delete=False)
        out.write(result["video_bytes"])
        out.close()
        badge = f"{result['status_note']} · {result['elapsed_sec']}s · batch={result['batch_size']}"
        return out.name, badge

    with gr.Blocks(title="Modal Video Studio — iPad H100", theme=gr.themes.Soft()) as demo:
        gr.Markdown(
            "# Modal Video Studio (iPad Safari)\n"
            "Tap **Generate Video**, then tap the download icon on the video player to save directly to iPad Photos or Files."
        )
        model_in = gr.Radio(
            choices=["Wan 2.2 14B (Best Realism)", "LTX-2.5 Full (Fastest + Audio)"],
            value="Wan 2.2 14B (Best Realism)",
            label="Model (must be pre-loaded in video-models-vol)",
        )
        prompt_in = gr.Textbox(
            label="Prompt",
            lines=3,
            placeholder="A cinematic tracking shot of ocean waves breaking over volcanic basalt at golden hour, 35mm film grain...",
        )
        neg_in = gr.Textbox(
            label="Negative Prompt",
            value="blurry, distorted anatomy, watermark, low contrast, static frame",
        )
        with gr.Row():
            res_in = gr.Dropdown(
                choices=["1280x720", "1920x1088", "832x480"],
                value="1280x720",
                label="Resolution",
            )
            frames_in = gr.Dropdown(
                choices=[81, 121, 161],
                value=81,
                label="Frames (81=5s@16fps, 121=5s@24fps)",
            )
        with gr.Row():
            steps_in = gr.Slider(20, 50, value=35, step=1, label="Inference Steps")
            cfg_in = gr.Slider(1.0, 9.0, value=5.0, step=0.5, label="Guidance (CFG)")
        run_btn = gr.Button("Generate Video", variant="primary", size="lg")
        status_out = gr.Textbox(label="GPU & Runtime Status", interactive=False)
        video_out = gr.Video(label="Generated Clip (Tap download icon to save to iPad)")

        run_btn.click(
            fn=run_generation,
            inputs=[model_in, prompt_in, neg_in, res_in, frames_in, steps_in, cfg_in],
            outputs=[video_out, status_out],
        )

    web_app = FastAPI()
    return gr.mount_gradio_app(web_app, demo, path="/")
