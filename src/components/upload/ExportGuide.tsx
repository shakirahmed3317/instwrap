import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight, AtSign, Bell, CalendarRange, Check, Download, ExternalLink, FileJson, HardDriveDownload, Image,
  KeyRound, Layers, LayoutGrid, Menu, Monitor, MousePointerClick, PackageCheck, ShieldCheck, Smartphone, UserRound, X, type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '../ui/Button';

type Step = { icon: LucideIcon; text: string; hint?: string };

const MOBILE: Step[] = [
  { icon: Smartphone, text: 'Open Instagram.' },
  { icon: UserRound, text: 'Go to your profile.' },
  { icon: Menu, text: 'Tap the three-line menu in the top-right corner.' },
  { icon: LayoutGrid, text: 'Open Accounts Center.', hint: 'Some accounts show “Meta Account” instead.' },
  { icon: ShieldCheck, text: 'Go to Your information and permissions.' },
  { icon: Download, text: 'Select Download your information.' },
  { icon: MousePointerClick, text: 'Select Download or transfer information.' },
  { icon: AtSign, text: 'Choose your Instagram account.' },
  { icon: Layers, text: 'Select All available information.' },
  { icon: HardDriveDownload, text: 'Choose Download to device.' },
  { icon: CalendarRange, text: 'Set the date range to All time.' },
  { icon: FileJson, text: 'Set the format to JSON.' },
  { icon: Image, text: 'Pick the highest media quality, if you like.', hint: 'Optional. Media isn’t used for your Wrapped, so low quality makes a smaller file.' },
  { icon: PackageCheck, text: 'Create the export.' },
];

const DESKTOP: Step[] = [
  { icon: Monitor, text: 'Open Meta Accounts Center in your browser.', hint: 'accountscenter.facebook.com' },
  { icon: ShieldCheck, text: 'Go to Your information and permissions.' },
  { icon: Download, text: 'Select Download your information.' },
  { icon: MousePointerClick, text: 'Choose Download or transfer information.' },
  { icon: AtSign, text: 'Select your Instagram account.' },
  { icon: Layers, text: 'Select All available information.' },
  { icon: HardDriveDownload, text: 'Choose Download to device.' },
  { icon: CalendarRange, text: 'Set the date range to All time.' },
  { icon: FileJson, text: 'Select JSON as the format.' },
  { icon: PackageCheck, text: 'Create the export.' },
];

const SETTINGS = [
  { label: 'Format', good: 'JSON', bad: 'HTML' },
  { label: 'Destination', good: 'Download to device', bad: 'Transfer to another service' },
  { label: 'Information', good: 'All available information', bad: 'Some of your information' },
  { label: 'Date range', good: 'All time', bad: 'Last year' },
];

export function ExportGuide({ onContinue }: { onContinue: () => void }) {
  const [tab, setTab] = useState<'mobile' | 'desktop'>('mobile');
  const steps = tab === 'mobile' ? MOBILE : DESKTOP;
  return (
    <section className="py-10 lg:py-14">
      <div className="max-w-2xl">
        <h1 className="headline text-[clamp(38px,5.6vw,64px)]">First, ask Instagram for your data.</h1>
        <p className="mt-4 text-[17px] leading-relaxed text-haze">
          It takes about two minutes to request. Instagram then prepares the file, which can take anywhere from a few minutes to a couple of days, and sends you a notification when it’s ready.
        </p>
      </div>

      <div role="tablist" aria-label="Device" className="glass mt-8 inline-flex rounded-full p-1">
        {([['mobile', 'iPhone or Android', Smartphone], ['desktop', 'Computer', Monitor]] as const).map(([id, label, Icon]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`relative flex h-10 items-center gap-2 rounded-full px-5 text-[14px] font-medium transition-colors ${tab === id ? 'text-ink' : 'text-haze hover:text-mist'}`}
          >
            {tab === id && <motion.span layoutId="tabpill" className="absolute inset-0 rounded-full bg-mist" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
            <Icon size={16} className="relative" />
            <span className="relative">{label}</span>
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
        <AnimatePresence mode="wait">
          <motion.ol
            key={tab}
            initial={{ opacity: 0, x: -14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 14 }}
            transition={{ duration: 0.28 }}
            className="relative"
          >
            <span aria-hidden className="absolute bottom-6 left-[21px] top-6 w-px bg-gradient-to-b from-pink/60 via-violet/40 to-volt/10" />
            {steps.map((s, i) => (
              <li key={s.text} className="relative flex gap-4 py-2.5">
                <span className="relative z-10 grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-plum ring-1 ring-white/10">
                  <s.icon size={19} className="text-mist" />
                </span>
                <div className="pt-1">
                  <p className="text-[16px] text-mist">
                    <span className="mr-2 font-display font-bold tabular-nums text-haze">{i + 1}</span>
                    {s.text}
                  </p>
                  {s.hint && <p className="mt-0.5 text-[14px] text-haze">{s.hint}</p>}
                </div>
              </li>
            ))}
          </motion.ol>
        </AnimatePresence>

        <aside className="lg:sticky lg:top-8 lg:self-start">
          <div className="glass rounded-[28px] p-5">
            <p className="headline text-[22px]">Pick these settings</p>
            <p className="mt-1 text-[14px] text-haze">They’re what make the Wrapped complete.</p>
            <ul className="mt-4 space-y-2.5">
              {SETTINGS.map((s) => (
                <li key={s.label} className="rounded-2xl bg-ink/50 p-3.5">
                  <p className="text-[13px] text-haze">{s.label}</p>
                  <p className="mt-1 flex items-center gap-2 text-[15px] font-semibold text-mist">
                    <span className="grid h-5 w-5 place-items-center rounded-full bg-emerald-400 text-ink"><Check size={13} strokeWidth={3} /></span>
                    {s.good}
                  </p>
                  <p className="mt-1 flex items-center gap-2 text-[13px] text-haze/70 line-through decoration-haze/40">
                    <span className="grid h-5 w-5 place-items-center rounded-full bg-white/10 no-underline"><X size={12} /></span>
                    {s.bad}
                  </p>
                </li>
              ))}
            </ul>
            <div className="mt-4 space-y-2 text-[14px] text-haze">
              <p className="flex gap-2"><PackageCheck size={16} className="mt-0.5 shrink-0 text-mist" />Keep the ZIP as it is. Don’t unzip it, just upload it here.</p>
              <p className="flex gap-2"><Bell size={16} className="mt-0.5 shrink-0 text-mist" />Watch for a notification from Instagram when it’s ready.</p>
              <p className="flex gap-2"><KeyRound size={16} className="mt-0.5 shrink-0 text-mist" />We never ask for your password or an Instagram login.</p>
            </div>
            <a
              href="https://accountscenter.facebook.com/info_and_permissions/dyi/"
              target="_blank"
              rel="noopener noreferrer"
              className="glass mt-5 flex h-12 items-center justify-center gap-2 rounded-full text-[15px] font-semibold text-mist transition-colors hover:bg-white/15"
            >
              Open Meta Accounts Center <ExternalLink size={16} />
            </a>
          </div>
          <Button size="lg" className="mt-4 w-full" onClick={onContinue} icon={<ArrowRight size={18} />}>
            I have my ZIP file
          </Button>
        </aside>
      </div>
    </section>
  );
}
