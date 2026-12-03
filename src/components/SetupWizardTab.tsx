import { useState } from 'react';
import {
  Check,
  CreditCard,
  Globe,
  HardDrive,
  Laptop,
  RotateCcw,
  Sliders,
  Terminal,
} from 'lucide-react';
import { ModelId, TerminalOption } from '../types';
import { generateDownloadWeightsScript } from '../utils/scriptGenerator';
import { CodeBlock } from './CodeBlock';

interface SetupWizardTabProps {
  completedSteps: number[];
  onToggleStep: (stepNumber: number) => void;
  onResetProgress: () => void;
  onOpenConfigurator: () => void;
}

const TOTAL_STEPS = 5;

export function SetupWizardTab({
  completedSteps,
  onToggleStep,
  onResetProgress,
  onOpenConfigurator,
}: SetupWizardTabProps) {
  const [terminalOption, setTerminalOption] = useState<TerminalOption>('codespaces');
  const [downloadModel, setDownloadModel] = useState<ModelId>('wan22');

  const completedCount = completedSteps.length;
  const progressPercent = Math.round((completedCount / TOTAL_STEPS) * 100);
  const downloadScript = generateDownloadWeightsScript(downloadModel);

  const isDone = (step: number) => completedSteps.includes(step);

  return (
    <div className="space-y-6">
      {/* Progress Overview Header */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-50 text-balance">
              iPad Deployment Checklist
            </h1>
            <p className="text-sm sm:text-base text-slate-300 max-w-2xl">
              Run Wan 2.2 14B and LTX-2.5 on NVIDIA H100 GPUs directly from iPad Safari using your $30/month Modal credit.
            </p>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <div className="text-right">
              <div className="text-xl sm:text-2xl font-semibold font-mono tabular-nums text-emerald-400">
                {completedCount} / {TOTAL_STEPS}
              </div>
              <div className="text-xs text-slate-400">Steps completed</div>
            </div>
            {completedCount > 0 && (
              <button
                type="button"
                onClick={onResetProgress}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-slate-200 text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
              >
                <RotateCcw className="w-4 h-4 text-slate-400" aria-hidden="true" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        <div
          className="mt-5 h-2.5 w-full rounded-full bg-slate-950 border border-slate-800 overflow-hidden"
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Setup wizard completion"
        >
          <div
            className="h-full bg-emerald-500 transition-transform duration-300 origin-left"
            style={{ transform: `scaleX(${progressPercent / 100})` }}
          />
        </div>
      </section>

      {/* Step 1 */}
      <article
        className={`rounded-2xl border p-5 sm:p-6 transition-colors ${
          isDone(1)
            ? 'border-emerald-500/40 bg-slate-900/90'
            : 'border-slate-800 bg-slate-900/60'
        }`}
      >
        <div className="flex items-start gap-4">
          <button
            type="button"
            role="checkbox"
            aria-checked={isDone(1)}
            aria-label="Mark Step 1: Modal Account & $30 Safety Cap complete"
            onClick={() => onToggleStep(1)}
            className={`min-h-[48px] min-w-[48px] rounded-xl border-2 flex items-center justify-center shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
              isDone(1)
                ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                : 'bg-slate-950 border-slate-700 hover:border-emerald-500/60 text-transparent'
            }`}
          >
            <Check className="w-6 h-6 stroke-[2.75]" aria-hidden="true" />
          </button>

          <div className="flex-1 min-w-0 space-y-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-xs font-mono font-medium text-emerald-400">Step 01</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="text-xs text-slate-400">Safari Browser · ~3 min</span>
            </div>
            <h2 className="text-lg sm:text-xl font-semibold text-slate-50 flex items-center gap-2.5">
              <CreditCard className="w-5 h-5 text-indigo-400 shrink-0" aria-hidden="true" />
              <span>Modal Account &amp; $30 Safety Cap</span>
            </h2>
            <ol className="space-y-2 text-sm sm:text-base text-slate-300 list-decimal pl-5 leading-relaxed">
              <li>
                Open <span className="font-mono text-slate-100">modal.com</span> in iPad Safari and sign up with GitHub or Google to activate the <strong className="text-slate-100">$30/month Starter credit</strong>.
              </li>
              <li>
                Open <strong className="text-slate-100">Settings &rarr; Billing</strong> and add a payment card. Adding a card unlocks H100 and H200 GPUs immediately without charging you.
              </li>
              <li>
                In <strong className="text-slate-100">Billing &rarr; Spending Limits</strong>, enable a strict <strong className="text-emerald-400">$30 hard workspace spending limit</strong> so containers halt automatically before $0.01 is ever billed to your card.
              </li>
            </ol>
          </div>
        </div>
      </article>

      {/* Step 2 */}
      <article
        className={`rounded-2xl border p-5 sm:p-6 transition-colors ${
          isDone(2)
            ? 'border-emerald-500/40 bg-slate-900/90'
            : 'border-slate-800 bg-slate-900/60'
        }`}
      >
        <div className="flex items-start gap-4">
          <button
            type="button"
            role="checkbox"
            aria-checked={isDone(2)}
            aria-label="Mark Step 2: Free Cloud Terminal on iPad complete"
            onClick={() => onToggleStep(2)}
            className={`min-h-[48px] min-w-[48px] rounded-xl border-2 flex items-center justify-center shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
              isDone(2)
                ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                : 'bg-slate-950 border-slate-700 hover:border-emerald-500/60 text-transparent'
            }`}
          >
            <Check className="w-6 h-6 stroke-[2.75]" aria-hidden="true" />
          </button>

          <div className="flex-1 min-w-0 space-y-4">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-xs font-mono font-medium text-emerald-400">Step 02</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="text-xs text-slate-400">Zero Local PC Needed</span>
            </div>
            <h2 className="text-lg sm:text-xl font-semibold text-slate-50 flex items-center gap-2.5">
              <Laptop className="w-5 h-5 text-indigo-400 shrink-0" aria-hidden="true" />
              <span>Free Cloud Terminal on iPad</span>
            </h2>

            {/* Terminal Method Switcher */}
            <div className="inline-flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-slate-950 border border-slate-800">
              <button
                type="button"
                onClick={() => setTerminalOption('codespaces')}
                className={`min-h-[44px] px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                  terminalOption === 'codespaces'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-300 hover:text-white hover:bg-slate-900'
                }`}
              >
                GitHub Codespaces (Safari)
              </button>
              <button
                type="button"
                onClick={() => setTerminalOption('ashell')}
                className={`min-h-[44px] px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                  terminalOption === 'ashell'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-300 hover:text-white hover:bg-slate-900'
                }`}
              >
                a-Shell / Blink (iPad App)
              </button>
            </div>

            {terminalOption === 'codespaces' ? (
              <div className="space-y-3 text-sm sm:text-base text-slate-300 leading-relaxed">
                <p>
                  Create or open any free private GitHub repository in iPad Safari, then tap{' '}
                  <strong className="text-slate-100">Code &rarr; Codespaces &rarr; Create codespace on main</strong>. You get 60 free hours/month of full Linux terminal + file explorer directly inside Safari.
                </p>
                <CodeBlock
                  label="Run in Codespaces terminal"
                  code={`pip install -U modal\nmodal setup`}
                />
                <p className="text-sm text-slate-400">
                  <strong className="text-slate-200">iPad Safari auth tip:</strong> If tapping the printed <span className="font-mono text-slate-200">modal.com/token-flow/...</span> link opens in a new tab without completing the localhost callback inside Codespaces, go to <strong className="text-slate-200">modal.com &rarr; Settings &rarr; API Tokens &rarr; New Token</strong> and paste the printed <span className="font-mono text-slate-200">modal token set</span> command into your terminal.
                </p>
              </div>
            ) : (
              <div className="space-y-3 text-sm sm:text-base text-slate-300 leading-relaxed">
                <p>
                  Prefer a native iPad terminal? Install free <strong className="text-slate-100">a-Shell</strong> from the App Store (or <strong className="text-slate-100">Blink Shell</strong> with Python/SSH) and run Split View next to Safari.
                </p>
                <CodeBlock
                  label="Run in a-Shell or Blink"
                  code={`pip install modal\nmodal token set --token-id ak-... --token-secret as-...`}
                />
                <p className="text-sm text-slate-400">
                  Copy your token directly from <strong className="text-slate-200">modal.com/settings/tokens</strong> in Safari so authentication never depends on local callback ports.
                </p>
              </div>
            )}
          </div>
        </div>
      </article>

      {/* Step 3 */}
      <article
        className={`rounded-2xl border p-5 sm:p-6 transition-colors ${
          isDone(3)
            ? 'border-emerald-500/40 bg-slate-900/90'
            : 'border-slate-800 bg-slate-900/60'
        }`}
      >
        <div className="flex items-start gap-4">
          <button
            type="button"
            role="checkbox"
            aria-checked={isDone(3)}
            aria-label="Mark Step 3: Create Persistent Storage Volume complete"
            onClick={() => onToggleStep(3)}
            className={`min-h-[48px] min-w-[48px] rounded-xl border-2 flex items-center justify-center shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
              isDone(3)
                ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                : 'bg-slate-950 border-slate-700 hover:border-emerald-500/60 text-transparent'
            }`}
          >
            <Check className="w-6 h-6 stroke-[2.75]" aria-hidden="true" />
          </button>

          <div className="flex-1 min-w-0 space-y-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-xs font-mono font-medium text-emerald-400">Step 03</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="text-xs text-slate-400">Persistent NVMe Cache</span>
            </div>
            <h2 className="text-lg sm:text-xl font-semibold text-slate-50 flex items-center gap-2.5">
              <HardDrive className="w-5 h-5 text-indigo-400 shrink-0" aria-hidden="true" />
              <span>Create Persistent Storage Volume</span>
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Create a permanent Modal Volume once so 30GB+ open-weights models stay cached across every run and never burn paid H100 GPU minutes re-downloading from Hugging Face.
            </p>
            <CodeBlock
              label="Create Modal Volume"
              code="modal volume create video-models-vol"
            />
          </div>
        </div>
      </article>

      {/* Step 4 */}
      <article
        className={`rounded-2xl border p-5 sm:p-6 transition-colors ${
          isDone(4)
            ? 'border-emerald-500/40 bg-slate-900/90'
            : 'border-slate-800 bg-slate-900/60'
        }`}
      >
        <div className="flex items-start gap-4">
          <button
            type="button"
            role="checkbox"
            aria-checked={isDone(4)}
            aria-label="Mark Step 4: Pre-Load Weights on Cheap CPU complete"
            onClick={() => onToggleStep(4)}
            className={`min-h-[48px] min-w-[48px] rounded-xl border-2 flex items-center justify-center shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
              isDone(4)
                ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                : 'bg-slate-950 border-slate-700 hover:border-emerald-500/60 text-transparent'
            }`}
          >
            <Check className="w-6 h-6 stroke-[2.75]" aria-hidden="true" />
          </button>

          <div className="flex-1 min-w-0 space-y-4">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-xs font-mono font-medium text-emerald-400">Step 04</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="text-xs text-slate-400">CPU-Only Download (~$0.03 total)</span>
            </div>
            <h2 className="text-lg sm:text-xl font-semibold text-slate-50 flex items-center gap-2.5">
              <Terminal className="w-5 h-5 text-indigo-400 shrink-0" aria-hidden="true" />
              <span>Pre-Load Weights on Cheap CPU</span>
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Save this script as <span className="font-mono text-slate-100">download_weights.py</span> and run <span className="font-mono text-emerald-400">modal run download_weights.py</span>. It uses high-speed <span className="font-mono text-slate-200">hf_transfer</span> on a pennies-per-hour CPU worker.
            </p>

            <div className="inline-flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-slate-950 border border-slate-800">
              <button
                type="button"
                onClick={() => setDownloadModel('wan22')}
                className={`min-h-[44px] px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                  downloadModel === 'wan22'
                    ? 'bg-emerald-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-slate-900'
                }`}
              >
                Wan 2.2 14B
              </button>
              <button
                type="button"
                onClick={() => setDownloadModel('ltx25')}
                className={`min-h-[44px] px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                  downloadModel === 'ltx25'
                    ? 'bg-emerald-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-slate-900'
                }`}
              >
                LTX-2.5 Full
              </button>
            </div>

            <CodeBlock
              filename="download_weights.py"
              code={downloadScript}
              showDownload
              maxHeightClass="max-h-[340px]"
            />

            <CodeBlock
              label="Execute CPU weight pre-loader"
              code="modal run download_weights.py"
            />
          </div>
        </div>
      </article>

      {/* Step 5 */}
      <article
        className={`rounded-2xl border p-5 sm:p-6 transition-colors ${
          isDone(5)
            ? 'border-emerald-500/40 bg-slate-900/90'
            : 'border-slate-800 bg-slate-900/60'
        }`}
      >
        <div className="flex items-start gap-4">
          <button
            type="button"
            role="checkbox"
            aria-checked={isDone(5)}
            aria-label="Mark Step 5: Launch & Download Videos to iPad complete"
            onClick={() => onToggleStep(5)}
            className={`min-h-[48px] min-w-[48px] rounded-xl border-2 flex items-center justify-center shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
              isDone(5)
                ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                : 'bg-slate-950 border-slate-700 hover:border-emerald-500/60 text-transparent'
            }`}
          >
            <Check className="w-6 h-6 stroke-[2.75]" aria-hidden="true" />
          </button>

          <div className="flex-1 min-w-0 space-y-4">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-xs font-mono font-medium text-emerald-400">Step 05</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="text-xs text-slate-400">Generate &amp; Save to iPad Photos / Files</span>
            </div>
            <h2 className="text-lg sm:text-xl font-semibold text-slate-50 flex items-center gap-2.5">
              <Globe className="w-5 h-5 text-indigo-400 shrink-0" aria-hidden="true" />
              <span>Launch &amp; Download Videos to iPad</span>
            </h2>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-3 min-w-0">
                <div className="text-xs font-mono text-indigo-400">Option A · CLI Mode</div>
                <h3 className="text-base font-semibold text-slate-100">
                  Run via Codespaces Terminal
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Generate an <span className="font-mono text-slate-100">.mp4</span> file into your Codespace workspace, then tap and hold the file in the sidebar and choose <strong className="text-slate-100">Download</strong> to save straight to the iPad Files app.
                </p>
                <CodeBlock
                  label="CLI Command"
                  code='modal run generate_video.py --prompt "cinematic golden hour desert dunes"'
                />
              </div>

              <div className="rounded-xl border border-emerald-500/30 bg-slate-950/70 p-4 space-y-3 min-w-0">
                <div className="text-xs font-mono text-emerald-400">Option B · Recommended for iPad</div>
                <h3 className="text-base font-semibold text-slate-100">
                  Safari Gradio Web UI
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Launch a private <span className="font-mono text-slate-100">*.modal.run</span> web app directly in iPad Safari. Type prompts with touch sliders and tap the video player&apos;s download icon to save directly to Photos or Files.
                </p>
                <CodeBlock
                  label="Serve Safari Web App"
                  code="modal serve web_ui.py"
                />
              </div>
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={onOpenConfigurator}
                className="min-h-[48px] px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:scale-[0.98] text-white text-sm sm:text-base font-semibold inline-flex items-center gap-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
              >
                <Sliders className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Customize &amp; Export Script in H100 Configurator</span>
              </button>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
