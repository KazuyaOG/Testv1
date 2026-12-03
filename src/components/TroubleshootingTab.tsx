import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { CodeBlock } from './CodeBlock';

interface TipItem {
  id: string;
  category: string;
  title: string;
  summary: string;
  steps: string[];
  snippet?: {
    label: string;
    code: string;
  };
}

const TIPS: TipItem[] = [
  {
    id: 'modal-setup-safari',
    category: 'Authentication',
    title: 'How to complete modal setup authentication smoothly inside iPad Safari',
    summary:
      'GitHub Codespaces forwards localhost ports through a separate Safari tab, which iPad popup blockers or cross-site tracking settings can occasionally interrupt.',
    steps: [
      'When you run modal setup in Codespaces, Safari may block the automatic popup or fail to reach the localhost redirect inside the container.',
      'Instead of retrying the redirect, open modal.com in a second Safari tab, go to Settings → API Tokens, and tap New Token.',
      'Copy the modal token set command shown on screen and paste it directly into your Codespaces or a-Shell terminal.',
      'Verify your connection with modal profile current — it should print your workspace name immediately.',
    ],
    snippet: {
      label: 'Manual Token Auth (Bypasses Safari Redirect)',
      code: `modal token set --token-id ak-YOUR_TOKEN_ID --token-secret as-YOUR_SECRET\nmodal profile current`,
    },
  },
  {
    id: 'ipad-sleep-background',
    category: 'Background Runs & Downloads',
    title: 'How to keep your iPad screen awake or let Modal finish in the background without losing your video',
    summary:
      'All diffusion inference runs on Modal’s cloud H100 servers—not on your iPad—so even if Safari sleeps, you can keep your render safe.',
    steps: [
      'For CLI runs (modal run --detach): pass the --detach flag so Modal keeps running on the H100 even if your iPad locks or Codespaces disconnects.',
      'For Gradio Web UI (modal serve): Safari pauses long-running WebSockets if you switch apps for several minutes. When generating a 60-second clip, set iPad Settings → Display & Brightness → Auto-Lock to 5 Minutes or Never while rendering.',
      'Better yet, deploy permanently with modal deploy web_ui.py so your *.modal.run URL stays live 24/7 (only billing per second while actively generating, then scaling down to $0 after 60s).',
      'To save finished MP4s in Safari: tap the download arrow on the Gradio video player, tap Download, then tap the Safari Downloads icon → Share → Save Video (saves directly to Photos) or Save to Files.',
    ],
    snippet: {
      label: 'Deploy Permanent Safari URL (Zero Idle Cost)',
      code: `modal deploy web_ui.py\n# Tail live GPU logs anytime from your iPad:\nmodal app logs ipad-video-studio-ui`,
    },
  },
  {
    id: 'h200-free-upgrade',
    category: 'GPU Scheduling',
    title: 'Why leaving "!" off gpu="H100" unlocks free 141GB H200 upgrades',
    summary:
      'Modal’s scheduler treats gpu="H100" as a minimum capability tier rather than a strict hardware lock, automatically promoting you to an idle H200 at the $3.95/hr H100 price.',
    steps: [
      'Writing gpu="H100!" with an exclamation mark forces Modal to wait strictly for an 80GB H100 card and prevents automatic upgrades.',
      'Writing gpu="H100" (without "!") allows Modal to place your container on an available 141GB NVIDIA H200 at zero extra hourly cost whenever H200 capacity is idle.',
      'Our generated script runs torch.cuda.get_device_properties(0).total_memory > 100e9 inside @modal.enter() to detect the extra 61GB VRAM automatically.',
      'When detected, it logs "H200 Free Upgrade Active!" and can automatically bump batch_size=2 so you generate two variations in parallel.',
    ],
    snippet: {
      label: 'H200 Auto-Upgrade Detection Snippet',
      code: `if torch.cuda.get_device_properties(0).total_memory > 100e9:\n    print("H200 Free Upgrade Active!")\n    self.default_batch_size = 2`,
    },
  },
  {
    id: 'prevent-oom-80gb',
    category: 'VRAM Optimization',
    title: 'Fitting Wan 2.2 14B on 80GB H100 without slow CPU offloading',
    summary:
      'Unquantized UMT5-XXL + BF16 14B diffusion + full-frame VAE decode exceeds 80GB during peak decode. Two switches keep 100% of tensors in HBM3 VRAM.',
    steps: [
      'Keep Text Encoder set to FP8 Quantized (saves ~10GB VRAM with virtually zero prompt-following degradation).',
      'Keep Tiled VAE (tile_sample_min_width=512) enabled so temporal/spatial decoding runs in low-memory tiles instead of a single 18GB spike.',
      'Keep PYTORCH_CUDA_ALLOC_CONF="expandable_segments:True" in your container env to prevent memory fragmentation across multiple clips.',
    ],
  },
];

export function TroubleshootingTab() {
  const [openIds, setOpenIds] = useState<string[]>(['modal-setup-safari', 'h200-free-upgrade']);

  const toggleItem = (id: string) => {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-50 text-balance">
            iPad Troubleshooting &amp; Pro-Tips
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl">
            Tap any card below for Safari workarounds, background execution tips, and H100/H200 scheduling details.
          </p>
        </div>
      </section>

      <div className="space-y-3">
        {TIPS.map((tip) => {
          const isOpen = openIds.includes(tip.id);
          return (
            <article
              key={tip.id}
              className={`rounded-2xl border transition-colors ${
                isOpen
                  ? 'border-indigo-500/40 bg-slate-900/80'
                  : 'border-slate-800 bg-slate-900/50 hover:border-slate-700'
              }`}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggleItem(tip.id)}
                className="w-full min-h-[64px] p-5 text-left flex items-center justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 rounded-2xl"
              >
                <div className="space-y-1 min-w-0">
                  <div className="text-xs font-mono text-emerald-400">{tip.category}</div>
                  <h2 className="text-base sm:text-lg font-semibold text-slate-100 leading-snug">
                    {tip.title}
                  </h2>
                </div>
                <ChevronDown
                  className={`w-5 h-5 text-slate-400 shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-indigo-400' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {isOpen && (
                <div className="px-5 pb-5 pt-1 space-y-4 border-t border-slate-800/80">
                  <p className="text-sm sm:text-base text-slate-300 leading-relaxed pt-3">
                    {tip.summary}
                  </p>
                  <ul className="space-y-2 text-sm text-slate-300 list-disc pl-5 leading-relaxed">
                    {tip.steps.map((step, idx) => (
                      <li key={idx}>{step}</li>
                    ))}
                  </ul>
                  {tip.snippet && (
                    <CodeBlock label={tip.snippet.label} code={tip.snippet.code} />
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
