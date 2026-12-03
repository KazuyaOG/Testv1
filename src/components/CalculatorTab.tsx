import { Clock, Cpu, DollarSign, Film, Minus, Plus } from 'lucide-react';
import { GpuTier } from '../types';
import {
  calculateCreditEstimate,
  clampSecondsPerClip,
  GPU_SPECS,
  MONTHLY_FREE_CREDIT_USD,
} from '../utils/calculator';

interface CalculatorTabProps {
  selectedGpu: GpuTier;
  onSelectGpu: (gpu: GpuTier) => void;
  secondsPerClip: number;
  onChangeSeconds: (seconds: number) => void;
}

const DURATION_PRESETS = [25, 45, 60, 90, 120];

export function CalculatorTab({
  selectedGpu,
  onSelectGpu,
  secondsPerClip,
  onChangeSeconds,
}: CalculatorTabProps) {
  const estimate = calculateCreditEstimate(selectedGpu, secondsPerClip);
  const allEstimates = (['H100', 'H200', 'B200+'] as GpuTier[]).map((tier) =>
    calculateCreditEstimate(tier, secondsPerClip)
  );

  const adjustSeconds = (delta: number) => {
    onChangeSeconds(clampSecondsPerClip(secondsPerClip + delta));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-50 text-balance">
            $30 Free Credit &amp; Runtime Calculator
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl">
            Estimate how many video clips your monthly ${MONTHLY_FREE_CREDIT_USD} Modal Starter credit covers across H100, H200, and B200+ GPUs.
          </p>
        </div>
      </section>

      {/* Controls */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* GPU Tier Selector */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
            <Cpu className="w-4 h-4 text-emerald-400" aria-hidden="true" />
            <span>Select Modal GPU Tier</span>
          </h2>
          <div className="space-y-2.5">
            {(['H100', 'H200', 'B200+'] as GpuTier[]).map((tier) => {
              const spec = GPU_SPECS[tier];
              const active = selectedGpu === tier;
              return (
                <button
                  key={tier}
                  type="button"
                  onClick={() => onSelectGpu(tier)}
                  className={`w-full min-h-[60px] p-4 rounded-xl border text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                    active
                      ? 'border-emerald-500 bg-emerald-500/10'
                      : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-base font-semibold text-slate-100">{spec.label}</span>
                    <span className="text-sm font-mono tabular-nums text-emerald-400 font-semibold shrink-0">
                      ${spec.hourlyRate.toFixed(2)}/hr
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-400 mt-1">{spec.summary}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Seconds per Clip Slider */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <label
              htmlFor="clip-duration-slider"
              className="text-sm font-semibold text-slate-100 flex items-center gap-2"
            >
              <Clock className="w-4 h-4 text-indigo-400" aria-hidden="true" />
              <span>Seconds per Video Clip</span>
            </label>
            <span className="text-2xl font-mono font-semibold tabular-nums text-emerald-400">
              {estimate.secondsPerClip}s
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Decrease seconds per clip by 5"
              onClick={() => adjustSeconds(-5)}
              className="min-h-[48px] min-w-[48px] rounded-xl border border-slate-700 bg-slate-950 hover:bg-slate-800 flex items-center justify-center text-slate-100 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <Minus className="w-5 h-5" aria-hidden="true" />
            </button>
            <input
              id="clip-duration-slider"
              type="range"
              min={20}
              max={120}
              step={1}
              value={estimate.secondsPerClip}
              onChange={(e) => onChangeSeconds(Number(e.target.value))}
              className="touch-slider flex-1 min-w-0"
            />
            <button
              type="button"
              aria-label="Increase seconds per clip by 5"
              onClick={() => adjustSeconds(5)}
              className="min-h-[48px] min-w-[48px] rounded-xl border border-slate-700 bg-slate-950 hover:bg-slate-800 flex items-center justify-center text-slate-100 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <Plus className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <div className="space-y-2">
            <div className="text-xs text-slate-400">Quick Runtime Presets</div>
            <div className="flex flex-wrap gap-2">
              {DURATION_PRESETS.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => onChangeSeconds(sec)}
                  className={`min-h-[44px] px-4 py-2 rounded-xl border text-sm font-mono tabular-nums transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                    estimate.secondsPerClip === sec
                      ? 'border-indigo-500 bg-indigo-600 text-white font-semibold'
                      : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            Typical H100 runtime with SageAttention &amp; FP8 Text Encoder: ~30–45s for LTX-2.5 (1080p) and ~50–75s for Wan 2.2 14B (720p, 35 steps).
          </p>
        </div>
      </section>

      {/* Live Readout KPI Cards */}
      <section aria-label="Monthly Credit Estimates" className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
            <Clock className="w-4 h-4 text-indigo-400" aria-hidden="true" />
            <span>Total Free GPU Hours</span>
          </div>
          <div
            data-testid="total-free-hours"
            className="text-3xl sm:text-4xl font-semibold font-mono tabular-nums text-slate-50"
          >
            {estimate.totalFreeHours.toFixed(2)} hrs
          </div>
          <div className="text-xs sm:text-sm font-mono tabular-nums text-slate-400">
            {Math.round(estimate.totalFreeMinutes)} minutes on {estimate.gpu}
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-500/40 bg-slate-900/90 p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-medium text-emerald-300">
            <Film className="w-4 h-4 text-emerald-400" aria-hidden="true" />
            <span>Estimated Free Clips / Month</span>
          </div>
          <div
            data-testid="estimated-free-clips"
            className="text-3xl sm:text-4xl font-semibold font-mono tabular-nums text-emerald-400"
          >
            {estimate.estimatedClipsPerMonth} clips
          </div>
          <div className="text-xs sm:text-sm font-mono tabular-nums text-slate-300">
            At {estimate.secondsPerClip}s per clip within $30 credit
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
            <DollarSign className="w-4 h-4 text-indigo-400" aria-hidden="true" />
            <span>Cost per Video Clip</span>
          </div>
          <div
            data-testid="cost-per-clip"
            className="text-3xl sm:text-4xl font-semibold font-mono tabular-nums text-slate-50"
          >
            ${estimate.costPerClipUsd.toFixed(3)}
          </div>
          <div className="text-xs sm:text-sm font-mono tabular-nums text-slate-400">
            {(estimate.costPerClipUsd * 100).toFixed(1)} cents per generation
          </div>
        </div>
      </section>

      {/* Side-by-Side Comparison Table */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-100">
            $30 Credit Comparison at {estimate.secondsPerClip}s / Clip
          </h2>
          <span className="text-xs text-slate-400">
            Per-second billing · Zero idle charges with scaledown_window=60
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400">
                <th className="py-3 px-5 font-medium">GPU Tier</th>
                <th className="py-3 px-5 font-medium text-right">Hourly Rate</th>
                <th className="py-3 px-5 font-medium text-right">Free Hours</th>
                <th className="py-3 px-5 font-medium text-right">Clips / Month</th>
                <th className="py-3 px-5 font-medium text-right">Cost / Clip</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-sm">
              {allEstimates.map((row) => {
                const isSelected = row.gpu === selectedGpu;
                return (
                  <tr
                    key={row.gpu}
                    className={isSelected ? 'bg-emerald-500/10 text-slate-50' : 'text-slate-300'}
                  >
                    <td className="py-3.5 px-5 font-medium whitespace-nowrap">
                      {GPU_SPECS[row.gpu].label}
                    </td>
                    <td className="py-3.5 px-5 font-mono tabular-nums text-right whitespace-nowrap">
                      ${row.hourlyRate.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-5 font-mono tabular-nums text-right whitespace-nowrap">
                      {row.totalFreeHours.toFixed(2)} hrs
                    </td>
                    <td className="py-3.5 px-5 font-mono tabular-nums text-right font-semibold whitespace-nowrap text-emerald-400">
                      {row.estimatedClipsPerMonth}
                    </td>
                    <td className="py-3.5 px-5 font-mono tabular-nums text-right whitespace-nowrap">
                      ${row.costPerClipUsd.toFixed(3)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
