import { ModelId, VideoConfig } from '../types';

export const DEFAULT_VIDEO_CONFIG: VideoConfig = {
  interfaceMode: 'gradio',
  model: 'wan22',
  gpu: 'H100',
  diffusionDtype: 'bf16',
  textEncoderQuant: 'fp8',
  attentionBackend: 'sage_fa3',
  tiledVae: true,
  autoShutdown: true,
  resolution: '1280x720',
  frames: 81,
  steps: 35,
  cfgScale: 5.0,
  h200BatchBoost: true,
};

export function getModelPresetDefaults(model: ModelId): Partial<VideoConfig> {
  if (model === 'ltx25') {
    return {
      model: 'ltx25',
      resolution: '1920x1088',
      frames: 121,
      steps: 30,
      cfgScale: 3.0,
    };
  }
  return {
    model: 'wan22',
    resolution: '1280x720',
    frames: 81,
    steps: 35,
    cfgScale: 5.0,
  };
}

export function getScriptFilename(config: VideoConfig): string {
  return config.interfaceMode === 'gradio' ? 'web_ui.py' : 'generate_video.py';
}

export function generateDownloadWeightsScript(model: ModelId): string {
  const isWan = model === 'wan22';
  const repoId = isWan ? 'Wan-AI/Wan2.2-T2V-A14B-Diffusers' : 'Lightricks/LTX-2.5';
  const localDir = isWan ? '/models/wan22-14b' : '/models/ltx-2.5';
  const label = isWan ? 'Wan 2.2 14B (Diffusers)' : 'LTX-2.5 Full (Video + Native Audio)';

  return `import modal

# Step 4: Pre-load ${label} onto persistent volume using a cheap CPU container
app = modal.App("download-video-weights")

vol = modal.Volume.from_name("video-models-vol", create_if_missing=True)

image = (
    modal.Image.debian_slim(python_version="3.11")
    .pip_install("huggingface_hub[hf_transfer]")
    .env({"HF_HUB_ENABLE_HF_TRANSFER": "1"})
)


@app.function(
    image=image,
    volumes={"/models": vol},
    cpu=4,
    memory=8192,
    timeout=3600,
)
def fetch_weights():
    from huggingface_hub import snapshot_download

    print("Downloading ${label} to persistent volume: ${localDir}")
    snapshot_download(
        repo_id="${repoId}",
        local_dir="${localDir}",
        local_dir_use_symlinks=False,
    )
    vol.commit()
    print("Weights committed to video-models-vol successfully.")


@app.local_entrypoint()
def main():
    fetch_weights.remote()
`;
}

export function generateVideoScript(config: VideoConfig): string {
  const isWan = config.model === 'wan22';
  const isGradio = config.interfaceMode === 'gradio';
  const [widthStr, heightStr] = config.resolution.split('x');
  const width = Number(widthStr);
  const height = Number(heightStr);
  const fps = isWan ? 16 : 24;

  const modelName = isWan ? 'Wan 2.2 14B' : 'LTX-2.5 Full';
  const modelDir = isWan ? '/models/wan22-14b' : '/models/ltx-2.5';
  const appName = isGradio ? 'ipad-video-studio-ui' : 'ipad-video-studio-cli';

  const gpuComment =
    config.gpu === 'H100'
      ? '# Notice: no "!" suffix on H100 so Modal can auto-upgrade to 141GB H200 for free when idle'
      : `# Strict ${config.gpu} GPU allocation requested`;

  const attnPackage =
    config.attentionBackend === 'sage_fa3'
      ? '"sageattention", "flash-attn",'
      : '';

  const gradioPackage = isGradio ? '"gradio>=5.0.0", "fastapi[standard]",' : '';

  const snapshotDecoratorLines = config.autoShutdown
    ? [
        '    scaledown_window=60,',
        '    enable_memory_snapshot=True,',
      ]
    : [
        '    scaledown_window=300,',
      ];

  const vaeLine = config.tiledVae
    ? '        self.pipe.vae.enable_tiling(tile_sample_min_width=512, tile_sample_min_height=512)'
    : '        # Tiled VAE disabled (uses full-frame VAE decode)';

  const attnSetupBlock =
    config.attentionBackend === 'sage_fa3'
      ? `        # Prefer SageAttention / FlashAttention-3 for maximum H100/H200 throughput
        try:
            from sageattention import sageattn
            self.pipe.transformer.set_attn_processor(sageattn)
            print("Attention backend: SageAttention / FlashAttention-3 enabled")
        except Exception:
            print("Attention backend: Falling back to PyTorch Flash SDPA")`
      : '        print("Attention backend: PyTorch SDPA")';

  const textEncoderBlock =
    config.textEncoderQuant === 'fp8'
      ? `        # FP8 quantized text encoder saves ~10GB VRAM so everything stays on 80GB H100 without CPU offload
        text_encoder_dtype = torch.float8_e4m3fn`
      : `        # Full BF16 text encoder (highest precision; uses extra VRAM)
        text_encoder_dtype = torch.bfloat16`;

  const diffusionDtypePy = config.diffusionDtype === 'bf16' ? 'torch.bfloat16' : 'torch.float8_e4m3fn';

  const batchLogicBlock = config.h200BatchBoost
    ? `        # Smart H200 Auto-Upgrade Detection (>100GB VRAM unlocks free H200 headroom)
        self.is_h200_upgrade = torch.cuda.get_device_properties(0).total_memory > 100e9
        vram_gb = torch.cuda.get_device_properties(0).total_memory / 1e9
        if self.is_h200_upgrade:
            print("H200 Free Upgrade Active! Detected >100GB VRAM — bumping default batch_size=2")
            self.default_batch_size = 2
        else:
            print(f"GPU VRAM detected: {vram_gb:.1f} GB — running single-clip H100 sweet-spot")
            self.default_batch_size = 1`
    : `        self.is_h200_upgrade = torch.cuda.get_device_properties(0).total_memory > 100e9
        if self.is_h200_upgrade:
            print("H200 Free Upgrade Active! Detected >100GB VRAM")
        self.default_batch_size = 1`;

  const pipelineLoadBlock = isWan
    ? `        from diffusers import WanPipeline, AutoencoderKLWan
        from transformers import UMT5EncoderModel

        vae = AutoencoderKLWan.from_pretrained("${modelDir}", subfolder="vae", torch_dtype=torch.float32)
        text_encoder = UMT5EncoderModel.from_pretrained("${modelDir}", subfolder="text_encoder", torch_dtype=text_encoder_dtype)
        self.pipe = WanPipeline.from_pretrained(
            "${modelDir}",
            vae=vae,
            text_encoder=text_encoder,
            torch_dtype=${diffusionDtypePy},
        ).to("cuda")`
    : `        from diffusers import LTXPipeline

        self.pipe = LTXPipeline.from_pretrained(
            "${modelDir}",
            torch_dtype=${diffusionDtypePy},
        ).to("cuda")`;

  const inferenceCallBlock = isWan
    ? `        output = self.pipe(
            prompt=prompt,
            negative_prompt=negative_prompt,
            width=width,
            height=height,
            num_frames=num_frames,
            num_inference_steps=steps,
            guidance_scale=guidance_scale,
            num_videos_per_prompt=active_batch,
        )
        frames_list = output.frames[0]`
    : `        output = self.pipe(
            prompt=prompt,
            negative_prompt=negative_prompt,
            width=width,
            height=height,
            num_frames=num_frames,
            num_inference_steps=steps,
            guidance_scale=guidance_scale,
            num_videos_per_prompt=active_batch,
        )
        frames_list = output.frames[0]`;

  const commonHeader = `import io
import os
import time
import modal

app = modal.App("${appName}")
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
        ${attnPackage}
        ${gradioPackage}
    )
    .env({"PYTORCH_CUDA_ALLOC_CONF": "expandable_segments:True"})
)


@app.cls(
    image=image,
    ${gpuComment}
    gpu="${config.gpu}",
    volumes={"/models": vol},
${snapshotDecoratorLines.join('\n')}
    timeout=1800,
)
class VideoGenerator:
    @modal.enter(snap=${config.autoShutdown ? 'True' : 'False'})
    def load_model(self):
        import torch

        torch.backends.cuda.matmul.allow_tf32 = True
${batchLogicBlock}
${textEncoderBlock}
${pipelineLoadBlock}
${vaeLine}
${attnSetupBlock}

    @modal.method()
    def generate(
        self,
        prompt: str,
        negative_prompt: str = "blurry, distorted anatomy, watermark, low contrast, static frame",
        width: int = ${width},
        height: int = ${height},
        num_frames: int = ${config.frames},
        steps: int = ${config.steps},
        guidance_scale: float = ${config.cfgScale.toFixed(1)},
        batch_size: int | None = None,
    ) -> dict:
        import tempfile
        from diffusers.utils import export_to_video

        active_batch = batch_size if batch_size is not None else self.default_batch_size
        started = time.time()
${inferenceCallBlock}
        with tempfile.NamedTemporaryFile(suffix=".mp4", delete=False) as tmp:
            export_to_video(frames_list, tmp.name, fps=${fps})
            with open(tmp.name, "rb") as f:
                video_bytes = f.read()
        os.unlink(tmp.name)

        elapsed = round(time.time() - started, 1)
        status_note = "H200 Free Upgrade Active!" if self.is_h200_upgrade else "Standard ${config.gpu} Run"
        return {
            "video_bytes": video_bytes,
            "elapsed_sec": elapsed,
            "status_note": status_note,
            "batch_size": active_batch,
        }`;

  if (isGradio) {
    return `${commonHeader}


# iPad Safari Web UI: Run with \`modal serve web_ui.py\` and open the *.modal.run link in Safari
@app.function(image=image, timeout=1800)
@modal.concurrent(max_inputs=10)
@modal.asgi_app()
def safari_web_ui():
    import tempfile
    import gradio as gr
    from fastapi import FastAPI

    generator = VideoGenerator()

    def run_generation(prompt, negative_prompt, steps, cfg_scale):
        result = generator.generate.remote(
            prompt=prompt,
            negative_prompt=negative_prompt,
            steps=int(steps),
            guidance_scale=float(cfg_scale),
        )
        out = tempfile.NamedTemporaryFile(suffix=".mp4", delete=False)
        out.write(result["video_bytes"])
        out.close()
        badge = f"{result['status_note']} · {result['elapsed_sec']}s · batch={result['batch_size']}"
        return out.name, badge

    with gr.Blocks(title="${modelName} on Modal (${config.gpu})", theme=gr.themes.Soft()) as demo:
        gr.Markdown("# ${modelName} — iPad Safari Studio\\nTap **Generate Video**, then tap the video share/download icon to save straight to iPad Photos or Files.")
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
            steps_in = gr.Slider(20, 50, value=${config.steps}, step=1, label="Inference Steps")
            cfg_in = gr.Slider(1.0, 9.0, value=${config.cfgScale.toFixed(1)}, step=0.5, label="Guidance (CFG)")
        run_btn = gr.Button("Generate Video", variant="primary", size="lg")
        status_out = gr.Textbox(label="GPU & Runtime Status", interactive=False)
        video_out = gr.Video(label="Generated Clip (Tap download icon to save to iPad)")

        run_btn.click(
            fn=run_generation,
            inputs=[prompt_in, neg_in, steps_in, cfg_in],
            outputs=[video_out, status_out],
        )

    web_app = FastAPI()
    return gr.mount_gradio_app(web_app, demo, path="/")
`;
  }

  return `${commonHeader}


# CLI Mode: Run in GitHub Codespaces / a-Shell with \`modal run generate_video.py --prompt "..."\`
@app.local_entrypoint()
def main(
    prompt: str = "A cinematic tracking shot of ocean waves breaking over volcanic basalt at golden hour, 35mm film grain",
    output_path: str = "output_${config.model}.mp4",
):
    result = VideoGenerator().generate.remote(prompt=prompt)
    with open(output_path, "wb") as f:
        f.write(result["video_bytes"])
    print(f"[{result['status_note']}] Saved {output_path} in {result['elapsed_sec']}s (batch={result['batch_size']})")
`;
}
