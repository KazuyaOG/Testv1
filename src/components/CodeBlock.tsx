import { useState } from 'react';
import { Check, Copy, Download, Terminal } from 'lucide-react';
import { copyToClipboard, downloadTextFile } from '../utils/clipboard';

interface CodeBlockProps {
  code: string;
  filename?: string;
  label?: string;
  showDownload?: boolean;
  maxHeightClass?: string;
}

export function CodeBlock({
  code,
  filename,
  label,
  showDownload = false,
  maxHeightClass = 'max-h-[460px]',
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const ok = await copyToClipboard(code);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = () => {
    if (!filename) return;
    downloadTextFile(filename, code);
  };

  return (
    <div className="w-full min-w-0 rounded-xl border border-slate-800 bg-slate-950 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-slate-900/90 border-b border-slate-800">
        <div className="flex items-center gap-2 min-w-0">
          <Terminal className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
          <span className="font-mono text-xs sm:text-sm text-slate-200 truncate">
            {filename || label || 'Command'}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {showDownload && filename && (
            <button
              type="button"
              onClick={handleDownload}
              aria-label={`Download ${filename}`}
              className="min-h-[44px] px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 active:scale-[0.98] text-slate-100 text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
            >
              <Download className="w-4 h-4 text-indigo-400 shrink-0" aria-hidden="true" />
              <span>Download .py</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            aria-label={copied ? `Copied ${filename || label || 'code'}` : `Copy ${filename || label || 'code'}`}
            className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
              copied
                ? 'bg-emerald-600 text-white'
                : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold'
            }`}
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className={`w-full overflow-x-auto overflow-y-auto ${maxHeightClass}`}>
        <pre className="p-4 text-xs sm:text-[13px] leading-relaxed text-slate-200 font-mono whitespace-pre">
          <code>{code}</code>
        </pre>
      </div>
    </div>
  );
}
