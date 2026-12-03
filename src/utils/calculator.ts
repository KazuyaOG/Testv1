import { CreditEstimate, GpuSpec, GpuTier } from '../types';

export const MONTHLY_FREE_CREDIT_USD = 30;

export const GPU_SPECS: Record<GpuTier, GpuSpec> = {
  H100: {
    id: 'H100',
    label: 'NVIDIA H100 (80GB)',
    hourlyRate: 3.95,
    vramGb: 80,
    summary: 'Unlocks free automatic upgrades to 141GB H200 when idle.',
    modalArg: 'H100',
  },
  H200: {
    id: 'H200',
    label: 'NVIDIA H200 (141GB)',
    hourlyRate: 4.54,
    vramGb: 141,
    summary: 'Strict 141GB HBM3e VRAM for zero-compromise BF16 + batching.',
    modalArg: 'H200',
  },
  'B200+': {
    id: 'B200+',
    label: 'NVIDIA B200+ (192GB)',
    hourlyRate: 7.49,
    vramGb: 192,
    summary: 'Flagship Blackwell throughput for fastest 1080p generation.',
    modalArg: 'B200+',
  },
};

export function clampSecondsPerClip(seconds: number): number {
  if (!Number.isFinite(seconds)) return 45;
  return Math.min(120, Math.max(20, Math.round(seconds)));
}

export function calculateCreditEstimate(
  gpu: GpuTier,
  secondsPerClip: number,
  monthlyCreditUsd: number = MONTHLY_FREE_CREDIT_USD
): CreditEstimate {
  const spec = GPU_SPECS[gpu];
  const safeSeconds = clampSecondsPerClip(secondsPerClip);
  const totalFreeHours = monthlyCreditUsd / spec.hourlyRate;
  const totalFreeMinutes = totalFreeHours * 60;
  const totalFreeSeconds = totalFreeHours * 3600;
  const estimatedClipsPerMonth = Math.floor(totalFreeSeconds / safeSeconds);
  const costPerClipUsd = (spec.hourlyRate / 3600) * safeSeconds;

  return {
    gpu,
    hourlyRate: spec.hourlyRate,
    monthlyCreditUsd,
    secondsPerClip: safeSeconds,
    totalFreeHours,
    totalFreeMinutes,
    estimatedClipsPerMonth,
    costPerClipUsd,
  };
}
