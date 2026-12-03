# Modal Video Studio — iPad Codespaces & H100 Setup

This repository is pre-configured for **GitHub Codespaces on iPad Safari** with Python 3.11 and the Modal CLI automatically installed via `.devcontainer/devcontainer.json`.

## Quickstart from iPad Safari

1. **Modal Account & $30 Hard Limit**
   - Sign in at `modal.com` in iPad Safari, add a card under **Settings → Billing** (unlocks H100/H200 GPUs), and set a **$30 hard spending limit**.

2. **Open GitHub Codespaces**
   - Tap **Code → Codespaces → Create codespace on main** in Safari.
   - `modal` is pre-installed automatically. Authenticate with:
     ```bash
     modal setup
     ```
     *(If the iPad Safari localhost callback doesn't complete, create a token at **modal.com → Settings → API Tokens** and run `modal token set --token-id ... --token-secret ...`.)*

3. **Create Persistent Storage Volume**
   ```bash
   modal volume create video-models-vol
   ```

4. **Pre-Load Weights on Cheap CPU (~$0.03)**
   ```bash
   # Wan 2.2 14B (default):
   modal run download_weights.py

   # Or LTX-2.5 Full:
   modal run download_weights.py --model ltx25
   ```

5. **Run on H100 (with automatic free H200 upgrades)**
   - **Option A — iPad Safari Web UI (Gradio):**
     ```bash
     modal serve web_ui.py
     ```
     Open the printed `*.modal.run` URL in Safari, generate clips, and tap the download button on the video player to save directly to Photos or Files.
   - **Option B — CLI Mode:**
     ```bash
     modal run generate_video.py --prompt "cinematic golden hour desert dunes"
     ```
     Tap and hold `output_video.mp4` in the Codespaces sidebar and choose **Download** to save to iPad Files.
