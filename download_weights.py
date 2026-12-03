import modal

app = modal.App("download-video-weights")

vol = modal.Volume.from_name("video-models-vol", create_if_missing=True)

image = (
    modal.Image.debian_slim(python_version="3.11")
    .pip_install("huggingface_hub[hf_transfer]")
    .env({"HF_HUB_ENABLE_HF_TRANSFER": "1"})
)

MODEL_REPOS = {
    "wan22": ("Wan-AI/Wan2.2-T2V-A14B-Diffusers", "/models/wan22-14b"),
    "ltx25": ("Lightricks/LTX-2.5", "/models/ltx-2.5"),
}


@app.function(
    image=image,
    volumes={"/models": vol},
    cpu=4,
    memory=8192,
    timeout=3600,
)
def fetch_weights(model: str = "wan22"):
    from huggingface_hub import snapshot_download

    if model not in MODEL_REPOS:
        raise ValueError(f"Unsupported model '{model}'. Choose from: {list(MODEL_REPOS.keys())}")

    repo_id, local_dir = MODEL_REPOS[model]
    print(f"Downloading {repo_id} to persistent volume: {local_dir}")
    snapshot_download(
        repo_id=repo_id,
        local_dir=local_dir,
        local_dir_use_symlinks=False,
    )
    vol.commit()
    print(f"Weights for {model} committed to video-models-vol successfully.")


@app.local_entrypoint()
def main(model: str = "wan22"):
    fetch_weights.remote(model=model)
