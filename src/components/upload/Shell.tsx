import { ShieldCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import { Backdrop } from '../ui/Backdrop';
import { Wordmark } from '../ui/Logo';

export const FLOW = ['Welcome', 'Get your data', 'Upload', 'Analyze', 'Review'] as const;

export function Shell({ step, children, onHome }: { step: number; children: ReactNode; onHome?: () => void }) {
  return (
    <div className="relative min-h-full overflow-x-hidden bg-ink">
      <Backdrop
        glows={[
          { color: '#5B21B6', x: '12%', y: '8%', size: '55vmax' },
          { color: '#FF3D8B', x: '92%', y: '18%', size: '36vmax' },
          { color: '#FF8A3D', x: '78%', y: '105%', size: '40vmax' },
          { color: '#1D4ED8', x: '0%', y: '95%', size: '38vmax' },
        ]}
        className="opacity-60"
      />
      <div className="relative z-10 mx-auto flex min-h-full max-w-6xl flex-col px-5 pb-10 pt-5 sm:px-8">
        <header className="flex items-center justify-between gap-4">
          <button onClick={onHome} className="rounded-xl" aria-label="Instagram Wrapped home">
            <Wordmark />
          </button>
          <ol className="hidden items-center gap-1.5 md:flex" aria-label="Progress">
            {FLOW.map((label, i) => (
              <li key={label} aria-current={i === step ? 'step' : undefined}
                className={`rounded-full px-3 py-1 text-[13px] transition-colors ${i === step ? 'glass text-mist' : i < step ? 'text-mist/70' : 'text-haze/50'}`}>
                {label}
              </li>
            ))}
          </ol>
          <span className="flex items-center gap-1.5 text-[13px] text-haze">
            <ShieldCheck size={16} className="text-emerald-300" aria-hidden />
            <span className="hidden sm:inline">Processed on your device</span>
            <span className="sm:hidden">On-device</span>
          </span>
        </header>
        <main className="flex flex-1 flex-col">{children}</main>
        <footer className="mt-10 text-[12px] text-haze/60">
          Instagram Wrapped is an independent tool and isn’t affiliated with Instagram or Meta.
        </footer>
      </div>
    </div>
  );
}
