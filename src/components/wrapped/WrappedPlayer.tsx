import { AnimatePresence, motion, useReducedMotion, type PanInfo } from 'framer-motion';
import { ChevronLeft, ChevronRight, Download, LayoutGrid, X } from 'lucide-react';
import { useCallback, useMemo, useRef, useState } from 'react';
import type { WrappedData } from '../../types/wrapped';
import { useKeyboard } from '../../hooks/useKeyboard';
import { IconButton } from '../ui/Button';
import { downloadBlob, shareBlob, slideToBlob } from './exportImage';
import { SectionMenu } from './SectionMenu';
import { buildSlides } from './slides';
import { RecapSlide } from './slides/ClosingSlides';
import { THEMES } from './themes';

export function WrappedPlayer({ w, onExit }: { w: WrappedData; onExit: () => void }) {
  const slides = useMemo(() => buildSlides(w), [w]);
  const [[index, dir], setPos] = useState<[number, number]>([0, 1]);
  const [menu, setMenu] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string>();
  const cardRef = useRef<HTMLDivElement>(null);
  const dragged = useRef(false);
  const reduce = useReducedMotion();

  const go = useCallback((to: number) => {
    setPos(([cur]) => {
      const next = Math.max(0, Math.min(slides.length - 1, to));
      return next === cur ? [cur, 0] : [next, next > cur ? 1 : -1];
    });
  }, [slides.length]);
  const next = useCallback(() => go(index + 1), [go, index]);
  const prev = useCallback(() => go(index - 1), [go, index]);

  const flash = (msg: string) => { setToast(msg); setTimeout(() => setToast(undefined), 2600); };
  const fileName = `instagram-wrapped-${w.period.id}-${slides[index].id}.png`;

  const save = useCallback(async () => {
    if (!cardRef.current || busy) return;
    setBusy(true);
    try {
      const r = await downloadBlob(await slideToBlob(cardRef.current), fileName);
      if (r === 'saved') flash('Image saved');
    } catch {
      flash('Couldn’t create the image. Try again.');
    } finally { setBusy(false); }
  }, [busy, fileName]);

  const share = useCallback(async () => {
    if (!cardRef.current || busy) return;
    setBusy(true);
    try {
      const blob = await slideToBlob(cardRef.current);
      const result = await shareBlob(blob, fileName, `My Instagram Wrapped: I’m ${w.personality.name}. Make yours at https://instwrap.com`);
      if (result === 'downloaded') flash('Sharing isn’t available here, so the image was saved instead');
    } catch {
      flash('Couldn’t create the image. Try again.');
    } finally { setBusy(false); }
  }, [busy, fileName, w.personality.name]);

  const keys = useMemo(() => ({
    ArrowRight: (e: KeyboardEvent) => { e.preventDefault(); next(); },
    ArrowLeft: (e: KeyboardEvent) => { e.preventDefault(); prev(); },
    ' ': (e: KeyboardEvent) => { if ((e.target as HTMLElement)?.tagName === 'BUTTON') return; e.preventDefault(); next(); },
    Home: () => go(0),
    End: () => go(slides.length - 1),
    Escape: () => (menu ? setMenu(false) : onExit()),
  }), [next, prev, go, slides.length, menu, onExit]);
  useKeyboard(keys);

  const onTap = (e: React.MouseEvent<HTMLDivElement>) => {
    if (dragged.current) { dragged.current = false; return; }
    const rect = e.currentTarget.getBoundingClientRect();
    if (e.clientX - rect.left < rect.width * 0.3) prev(); else next();
  };
  const onDragEnd = (_: unknown, info: PanInfo) => {
    dragged.current = Math.abs(info.offset.x) > 8;
    if (info.offset.x < -60 || info.velocity.x < -400) next();
    else if (info.offset.x > 60 || info.velocity.x > 400) prev();
  };

  const def = slides[index];
  const theme = THEMES[def.theme];
  const isRecap = def.id === 'recap';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink">
      {/* Ambient light behind the card on larger screens */}
      <motion.div
        aria-hidden
        key={def.theme}
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.55 }}
        transition={{ duration: 0.8 }}
        className="pointer-events-none absolute inset-0 hidden sm:block"
        style={{ background: `radial-gradient(60% 70% at 50% 50%, ${theme.glows[0].color}, transparent 70%), radial-gradient(40% 50% at 20% 80%, ${theme.glows[1].color}, transparent 70%)`, filter: 'blur(60px)' }}
      />

      <button onClick={prev} disabled={index === 0} aria-label="Previous slide"
        className="absolute hidden h-12 w-12 place-items-center rounded-full glass text-mist transition-opacity hover:bg-white/15 disabled:opacity-0 sm:grid"
        style={{ left: 'calc(50% - min(94dvh, 880px) * 9 / 32 - 80px)' }}>
        <ChevronLeft />
      </button>
      <button onClick={next} disabled={index === slides.length - 1} aria-label="Next slide"
        className="absolute hidden h-12 w-12 place-items-center rounded-full glass text-mist transition-opacity hover:bg-white/15 disabled:opacity-0 sm:grid"
        style={{ right: 'calc(50% - min(94dvh, 880px) * 9 / 32 - 80px)' }}>
        <ChevronRight />
      </button>

      <section
        aria-roledescription="carousel"
        aria-label="Your Instagram Wrapped"
        className="relative h-[100dvh] w-full overflow-hidden bg-ink sm:h-[min(94dvh,880px)] sm:w-auto sm:rounded-[28px] sm:shadow-[0_40px_120px_-30px_rgba(0,0,0,.9)] sm:ring-1 sm:ring-white/10"
      >
        <div className="relative h-full w-full sm:aspect-[9/16] sm:w-auto" style={{ containerType: 'size' }}>
          {/* Capture target for image export */}
          <div ref={cardRef} className="absolute inset-0" style={{ containerType: 'size' }}>
            <AnimatePresence initial={false} custom={dir} mode="popLayout">
              <motion.div
                key={def.id}
                custom={dir}
                className="absolute inset-0 touch-pan-y"
                variants={{
                  enter: (d: number) => (reduce ? { opacity: 0 } : { x: `${d * 18}%`, opacity: 0, scale: 0.96 }),
                  center: { x: 0, opacity: 1, scale: 1 },
                  exit: (d: number) => (reduce ? { opacity: 0 } : { x: `${d * -18}%`, opacity: 0, scale: 0.96 }),
                }}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ type: 'spring', stiffness: 260, damping: 30, mass: 0.9, opacity: { duration: 0.35 } }}
                drag={reduce ? false : 'x'}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.18}
                onDragEnd={onDragEnd}
                onClick={onTap}
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${slides.length}: ${def.title}`}
              >
                {isRecap ? (
                  <RecapSlide w={w} onNext={next} onReplay={() => go(0)} onShare={share} onSave={save} sharing={busy} />
                ) : (
                  def.Component && <def.Component w={w} onNext={next} />
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Controls overlay (not exported) */}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-20 px-[4cqw] pt-[max(3.5cqw,env(safe-area-inset-top))]">
            <div className="flex gap-[1cqw]" role="progressbar" aria-valuemin={1} aria-valuemax={slides.length} aria-valuenow={index + 1} aria-label="Slide progress">
              {slides.map((s, i) => (
                <span key={s.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/25">
                  <motion.span
                    className="block h-full rounded-full bg-white"
                    initial={false}
                    animate={{ width: i < index ? '100%' : i === index ? '100%' : '0%' }}
                    transition={{ duration: i === index ? 0.6 : 0.2, ease: [0.16, 1, 0.3, 1] }}
                  />
                </span>
              ))}
            </div>
            <div className="pointer-events-auto mt-[2cqw] flex items-center justify-between">
              <span className="pl-[1cqw] text-[3.2cqw] font-medium text-white/80">{def.title}</span>
              <div className="flex items-center">
                <IconButton label="Save this slide as an image" onClick={save} disabled={busy}><Download size={19} /></IconButton>
                <IconButton label="Jump to a section" onClick={() => setMenu(true)}><LayoutGrid size={19} /></IconButton>
                <IconButton label="Close Wrapped" onClick={onExit}><X size={21} /></IconButton>
              </div>
            </div>
          </div>

          <AnimatePresence>
            {menu && <SectionMenu slides={slides} current={index} onPick={(i) => { go(i); setMenu(false); }} onClose={() => setMenu(false)} />}
          </AnimatePresence>
          <AnimatePresence>
            {toast && (
              <motion.p role="status" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}
                className="absolute inset-x-[6cqw] bottom-[16cqw] z-30 rounded-2xl bg-ink/85 px-4 py-3 text-center text-[3.4cqw] text-white backdrop-blur">
                {toast}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </section>
      <p className="absolute bottom-3 hidden text-[12px] text-haze/70 [@media(min-height:1000px)]:lg:block">Use ← → to move, Esc to close</p>
    </div>
  );
}
