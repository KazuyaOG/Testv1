import { useEffect, useState } from 'react';
import { Calculator, CheckSquare, Download, HelpCircle, Sliders } from 'lucide-react';
import { CalculatorTab } from './components/CalculatorTab';
import { ConfiguratorTab } from './components/ConfiguratorTab';
import { SetupWizardTab } from './components/SetupWizardTab';
import { TroubleshootingTab } from './components/TroubleshootingTab';
import { GpuTier, TabId, VideoConfig } from './types';
import { downloadTextFile } from './utils/clipboard';
import {
  DEFAULT_VIDEO_CONFIG,
  generateVideoScript,
  getScriptFilename,
} from './utils/scriptGenerator';

const STORAGE_KEY_STEPS = 'modal_video_studio_completed_steps_v1';

const TABS: { id: TabId; label: string; shortLabel: string; icon: typeof CheckSquare }[] = [
  { id: 'wizard', label: 'Setup Wizard', shortLabel: 'Wizard', icon: CheckSquare },
  { id: 'configurator', label: 'Configurator', shortLabel: 'Configure', icon: Sliders },
  { id: 'calculator', label: 'Credit Calculator', shortLabel: 'Credits', icon: Calculator },
  { id: 'tips', label: 'iPad Tips', shortLabel: 'iPad Tips', icon: HelpCircle },
];

function readSavedSteps(): number[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_STEPS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((n): n is number => typeof n === 'number' && n >= 1 && n <= 5);
    }
    return [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('wizard');
  const [completedSteps, setCompletedSteps] = useState<number[]>(() => readSavedSteps());
  const [config, setConfig] = useState<VideoConfig>(DEFAULT_VIDEO_CONFIG);
  const [calcGpu, setCalcGpu] = useState<GpuTier>('H100');
  const [secondsPerClip, setSecondsPerClip] = useState<number>(45);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_STEPS, JSON.stringify(completedSteps));
    } catch {
      // Ignore storage quota errors in private browsing
    }
  }, [completedSteps]);

  const handleToggleStep = (stepNumber: number) => {
    setCompletedSteps((prev) =>
      prev.includes(stepNumber)
        ? prev.filter((s) => s !== stepNumber)
        : [...prev, stepNumber].sort((a, b) => a - b)
    );
  };

  const handleResetProgress = () => {
    setCompletedSteps([]);
  };

  const handleDownloadActiveScript = () => {
    const filename = getScriptFilename(config);
    const code = generateVideoScript(config);
    downloadTextFile(filename, code);
  };

  const activeFilename = getScriptFilename(config);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 h-14 lg:h-16 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/90">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3 lg:gap-6">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('wizard');
            }}
            className="text-base sm:text-lg font-bold tracking-tight text-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 rounded-lg"
          >
            Modal Video Studio
          </a>

          {/* Landscape iPad / Desktop 4-Tab Nav */}
          <nav
            aria-label="Primary sections"
            role="tablist"
            className="hidden lg:flex items-center gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[44px] px-3.5 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                    isActive
                      ? 'bg-emerald-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleDownloadActiveScript}
              aria-label={`Export ${activeFilename}`}
              className="min-h-[44px] px-3.5 sm:px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:scale-[0.98] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="sm:hidden">Export .py</span>
              <span className="hidden sm:inline">Export {activeFilename}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="top" className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 lg:pb-12">
        {activeTab === 'wizard' && (
          <SetupWizardTab
            completedSteps={completedSteps}
            onToggleStep={handleToggleStep}
            onResetProgress={handleResetProgress}
            onOpenConfigurator={() => setActiveTab('configurator')}
          />
        )}

        {activeTab === 'configurator' && (
          <ConfiguratorTab
            config={config}
            onChange={(next) => setConfig(next)}
          />
        )}

        {activeTab === 'calculator' && (
          <CalculatorTab
            selectedGpu={calcGpu}
            onSelectGpu={setCalcGpu}
            secondsPerClip={secondsPerClip}
            onChangeSeconds={setSecondsPerClip}
          />
        )}

        {activeTab === 'tips' && <TroubleshootingTab />}
      </main>

      {/* iPad Portrait / Split-View / Mobile Thumb Tab Bar */}
      <nav
        aria-label="Touch section navigation"
        role="tablist"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-slate-950/95 backdrop-blur-md border-t border-slate-800 grid grid-cols-4 items-center px-1"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                isActive ? 'text-emerald-400 font-semibold' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span className="text-[11px] leading-none whitespace-nowrap">{tab.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
