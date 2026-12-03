import { Cpu, Minus, Plus, RotateCcw, Sparkles, Terminal, Zap } from 'lucide-react';
import {
  AttentionBackend,
  DiffusionDtype,
  FrameOption,
  GpuTier,
  InterfaceMode,
  ModelId,
  ResolutionOption,
  TextEncoderQuant,
  VideoConfig,
} from '../types';
import { GPU_SPECS } from '../utils/calculator';
import {
  DEFAULT_VIDEO_CONFIG,
  generateVideoScript,
  getModelPresetDefaults,
  getScriptFilename,
} from '../utils/scriptGenerator';
import { CodeBlock } from './CodeBlock';

interface ConfiguratorTabProps {
  config: VideoConfig;
  onChange: (next: VideoConfig) => void;
}

interface TouchSwitchProps {
  label: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}

function TouchSwitch({ label, description, checked, onToggle }: TouchSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className={`w-full min-h-[56px] p-3.5 rounded-xl border text-left flex items-center justify-between gap-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
        checked
          ? 'border-emerald-500/40 bg-slate-950/90'
          : 'border-slate-800 bg-slate-950/40 hover:border-slate-700'
      }`}
    >
      <div className="min-w-0">
        <div className="text-sm font-medium text-slate-100">{label}</div>
        <div className="text-xs text-slate-400 mt-0.5 leading-snug">{description}</div>
      </div>
      <span
        aria-hidden="true"
        className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 flex items-center ${
          checked ? 'bg-emerald-500 justify-end' : 'bg-slate-700 justify-start'
        }`}
      >
        <span className="w-5 h-5 rounded-full bg-slate-950 shadow-sm" />
      </span>
    </button>
  );
}

export function ConfiguratorTab({ config, onChange }: ConfiguratorTabProps) {
  const filename = getScriptFilename(config);
  const generatedCode = generateVideoScript(config);
  const launchCommand =
    config.interfaceMode === 'gradio'
      ? 'modal serve web_ui.py'
      : 'modal run generate_video.py --prompt "cinematic ocean storm at dusk"';

  const handleModelSelect = (model: ModelId) => {
    const preset = getModelPresetDefaults(model);
    onChange({
      ...config,
      ...preset,
    });
  };

  const setField = <K extends keyof VideoConfig>(key: K, value: VideoConfig[K]) => {
    onChange({ ...config, [key]: value });
  };

  const adjustSteps = (delta: number) => {
    const next = Math.min(40, Math.max(30, config.steps + delta));
    setField('steps', next);
  };

  const adjustCfg = (delta: number) => {
    const next = Math.min(9.0, Math.max(1.0, Math.round((config.cfgScale + delta) * 10) / 10));
    setField('cfgScale', next);
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-50 text-balance">
            H100 Sweet-Spot Configurator
          </h1>
          <p className="text-sm sm:text-base text-slate-300">
            Tune precision, memory, and Gradio Safari UI options to generate a ready-to-run Modal Python script.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onChange(DEFAULT_VIDEO_CONFIG)}
          className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-slate-200 text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
        >
          <RotateCcw className="w-4 h-4 text-slate-400" aria-hidden="true" />
          <span>Reset H100 Defaults</span>
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Column: Controls */}
        <div className="xl:col-span-5 space-y-5 min-w-0">
          {/* Interface Mode */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-100">Interface Mode</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(
                [
                  {
                    id: 'gradio',
                    title: 'iPad Safari Web App',
                    sub: 'modal serve + Gradio UI',
                  },
                  {
                    id: 'cli',
                    title: 'CLI Script',
                    sub: 'modal run in terminal',
                  },
                ] as { id: InterfaceMode; title: string; sub: string }[]
              ).map((opt) => {
                const active = config.interfaceMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setField('interfaceMode', opt.id)}
                    className={`min-h-[56px] p-3 rounded-xl border text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                      active
                        ? 'border-emerald-500 bg-emerald-500/10 text-slate-50'
                        : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="text-sm font-semibold">{opt.title}</div>
                    <div className="text-xs font-mono text-slate-400 mt-0.5">{opt.sub}</div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Model Selector */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-100">Video Model</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleModelSelect('wan22')}
                className={`min-h-[60px] p-3.5 rounded-xl border text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                  config.model === 'wan22'
                    ? 'border-indigo-500 bg-indigo-500/15 text-slate-50'
                    : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Sparkles className="w-4 h-4 text-indigo-400 shrink-0" aria-hidden="true" />
                  <span>Wan 2.2 14B</span>
                </div>
                <div className="text-xs text-slate-400 mt-1">Best Realism &amp; Physics</div>
              </button>

              <button
                type="button"
                onClick={() => handleModelSelect('ltx25')}
                className={`min-h-[60px] p-3.5 rounded-xl border text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                  config.model === 'ltx25'
                    ? 'border-indigo-500 bg-indigo-500/15 text-slate-50'
                    : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Zap className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                  <span>LTX-2.5 Full</span>
                </div>
                <div className="text-xs text-slate-400 mt-1">Best Speed + Native Audio</div>
              </button>
            </div>
          </section>

          {/* GPU Strategy */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <Cpu className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                <span>GPU Strategy</span>
              </h2>
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                ${GPU_SPECS[config.gpu].hourlyRate.toFixed(2)}/hr
              </span>
            </div>
            <div className="space-y-2">
              {(['H100', 'H200', 'B200+'] as GpuTier[]).map((tier) => {
                const spec = GPU_SPECS[tier];
                const active = config.gpu === tier;
                return (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setField('gpu', tier)}
                    className={`w-full min-h-[56px] p-3.5 rounded-xl border text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                      active
                        ? 'border-emerald-500 bg-emerald-500/10'
                        : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold text-slate-100">
                        gpu=&quot;{spec.modalArg}&quot;
                        {tier === 'H100' && (
                          <span className="ml-2 text-xs font-normal text-emerald-400">
                            Recommended
                          </span>
                        )}
                      </span>
                      <span className="text-xs font-mono tabular-nums text-slate-300 shrink-0">
                        ~${spec.hourlyRate.toFixed(2)}/hr · {spec.vramGb}GB
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">{spec.summary}</p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* H100 Sweet-Spot Memory & Speed Switches */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-100">
              H100 Memory &amp; Speed Switches
            </h2>

            {/* Diffusion Weights */}
            <div className="space-y-1.5">
              <div className="text-xs text-slate-400">Diffusion Weights Precision</div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'bf16', label: 'BF16 (Full Fidelity)' },
                    { id: 'fp8', label: 'FP8 (Ultra-Light)' },
                  ] as { id: DiffusionDtype; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setField('diffusionDtype', opt.id)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                      config.diffusionDtype === opt.id
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                        : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Text Encoder Quantization */}
            <div className="space-y-1.5">
              <div className="text-xs text-slate-400">Text Encoder (Saves ~10GB VRAM)</div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'fp8', label: 'FP8 Quantized' },
                    { id: 'bf16', label: 'BF16 Unquantized' },
                  ] as { id: TextEncoderQuant; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setField('textEncoderQuant', opt.id)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                      config.textEncoderQuant === opt.id
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                        : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Attention Backend */}
            <div className="space-y-1.5">
              <div className="text-xs text-slate-400">Attention Backend</div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'sage_fa3', label: 'SageAttention / FA-3' },
                    { id: 'sdpa', label: 'PyTorch SDPA' },
                  ] as { id: AttentionBackend; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setField('attentionBackend', opt.id)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                      config.attentionBackend === opt.id
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                        : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              <TouchSwitch
                label="Tiled VAE (tile_size=512)"
                description="Prevents VRAM spikes during final MP4 frame decoding."
                checked={config.tiledVae}
                onToggle={() => setField('tiledVae', !config.tiledVae)}
              />
              <TouchSwitch
                label="Auto-Shutdown & Fast Boot"
                description="Sets scaledown_window=60 and enable_memory_snapshot=True."
                checked={config.autoShutdown}
                onToggle={() => setField('autoShutdown', !config.autoShutdown)}
              />
              <TouchSwitch
                label="Smart H200 Upgrade Batch Boost"
                description="Checks >100GB VRAM, logs 'H200 Free Upgrade Active!' & sets batch_size=2."
                checked={config.h200BatchBoost}
                onToggle={() => setField('h200BatchBoost', !config.h200BatchBoost)}
              />
            </div>
          </section>

          {/* Generation Sliders */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-100">Generation Parameters</h2>

            {/* Resolution */}
            <div className="space-y-1.5">
              <div className="text-xs text-slate-400">Resolution</div>
              <div className="grid grid-cols-3 gap-2">
                {(['1280x720', '1920x1088', '832x480'] as ResolutionOption[]).map((res) => (
                  <button
                    key={res}
                    type="button"
                    onClick={() => setField('resolution', res)}
                    className={`min-h-[44px] px-2 py-2 rounded-xl border text-xs sm:text-sm font-mono tabular-nums transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                      config.resolution === res
                        ? 'border-indigo-500 bg-indigo-500/15 text-indigo-200 font-semibold'
                        : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {res}
                  </button>
                ))}
              </div>
            </div>

            {/* Clip Length */}
            <div className="space-y-1.5">
              <div className="text-xs text-slate-400">Clip Length</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(
                  [
                    { frames: 81, label: '81f · 5s @ 16fps' },
                    { frames: 121, label: '121f · 5s @ 24fps' },
                    { frames: 161, label: '161f · Extended' },
                  ] as { frames: FrameOption; label: string }[]
                ).map((item) => (
                  <button
                    key={item.frames}
                    type="button"
                    onClick={() => setField('frames', item.frames)}
                    className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-xs font-mono tabular-nums transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                      config.frames === item.frames
                        ? 'border-indigo-500 bg-indigo-500/15 text-indigo-200 font-semibold'
                        : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Inference Steps */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="steps-slider" className="text-xs text-slate-300 font-medium">
                  Inference Steps
                </label>
                <span className="text-sm font-mono tabular-nums text-emerald-400 font-semibold">
                  {config.steps} steps
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Decrease inference steps"
                  onClick={() => adjustSteps(-1)}
                  className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-700 bg-slate-950 hover:bg-slate-800 flex items-center justify-center text-slate-200 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                >
                  <Minus className="w-4 h-4" aria-hidden="true" />
                </button>
                <input
                  id="steps-slider"
                  type="range"
                  min={30}
                  max={40}
                  step={1}
                  value={config.steps}
                  onChange={(e) => setField('steps', Number(e.target.value))}
                  className="touch-slider flex-1 min-w-0"
                />
                <button
                  type="button"
                  aria-label="Increase inference steps"
                  onClick={() => adjustSteps(1)}
                  className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-700 bg-slate-950 hover:bg-slate-800 flex items-center justify-center text-slate-200 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Guidance CFG */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="cfg-slider" className="text-xs text-slate-300 font-medium">
                  Guidance Scale (CFG)
                </label>
                <span className="text-sm font-mono tabular-nums text-emerald-400 font-semibold">
                  CFG {config.cfgScale.toFixed(1)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Decrease guidance scale"
                  onClick={() => adjustCfg(-0.5)}
                  className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-700 bg-slate-950 hover:bg-slate-800 flex items-center justify-center text-slate-200 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                >
                  <Minus className="w-4 h-4" aria-hidden="true" />
                </button>
                <input
                  id="cfg-slider"
                  type="range"
                  min={1.0}
                  max={9.0}
                  step={0.5}
                  value={config.cfgScale}
                  onChange={(e) => setField('cfgScale', Number(e.target.value))}
                  className="touch-slider flex-1 min-w-0"
                />
                <button
                  type="button"
                  aria-label="Increase guidance scale"
                  onClick={() => adjustCfg(0.5)}
                  className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-700 bg-slate-950 hover:bg-slate-800 flex items-center justify-center text-slate-200 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Live Script Preview */}
        <div className="xl:col-span-7 xl:sticky xl:top-20 space-y-4 min-w-0">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-200">
                <Terminal className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                <span>Launch Command</span>
              </div>
              <div className="text-xs font-mono text-slate-400">
                {config.model === 'wan22' ? 'Wan 2.2 14B' : 'LTX-2.5 Full'} · {config.gpu} · {config.resolution} · {config.frames}f
              </div>
            </div>
            <CodeBlock label="Run in iPad Terminal" code={launchCommand} />
          </div>

          <CodeBlock
            filename={filename}
            code={generatedCode}
            showDownload
            maxHeightClass="max-h-[640px]"
          />
        </div>
      </div>
    </div>
  );
}
