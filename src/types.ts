export type TabId = 'wizard' | 'configurator' | 'calculator' | 'tips';

export type ModelId = 'wan22' | 'ltx25';

export type InterfaceMode = 'cli' | 'gradio';

export type GpuTier = 'H100' | 'H200' | 'B200+';

export type DiffusionDtype = 'bf16' | 'fp8';

export type TextEncoderQuant = 'fp8' | 'bf16';

export type AttentionBackend = 'sage_fa3' | 'sdpa';

export type ResolutionOption = '1280x720' | '1920x1088' | '832x480';

export type FrameOption = 81 | 121 | 161;

export type TerminalOption = 'codespaces' | 'ashell';

export interface VideoConfig {
  interfaceMode: InterfaceMode;
  model: ModelId;
  gpu: GpuTier;
  diffusionDtype: DiffusionDtype;
  textEncoderQuant: TextEncoderQuant;
  attentionBackend: AttentionBackend;
  tiledVae: boolean;
  autoShutdown: boolean;
  resolution: ResolutionOption;
  frames: FrameOption;
  steps: number;
  cfgScale: number;
  h200BatchBoost: boolean;
}

export interface GpuSpec {
  id: GpuTier;
  label: string;
  hourlyRate: number;
  vramGb: number;
  summary: string;
  modalArg: string;
}

export interface CreditEstimate {
  gpu: GpuTier;
  hourlyRate: number;
  monthlyCreditUsd: number;
  secondsPerClip: number;
  totalFreeHours: number;
  totalFreeMinutes: number;
  estimatedClipsPerMonth: number;
  costPerClipUsd: number;
}
