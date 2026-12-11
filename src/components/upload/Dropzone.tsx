import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, FileArchive, FolderUp, Lock } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { Button } from '../ui/Button';

const ACCEPT = '.zip,.json,application/zip,application/json';

export function Dropzone({ onFiles, error, onBack }: { onFiles: (files: File[]) => void; error?: string; onBack: () => void }) {
  const [over, setOver] = useState(false);
  const [localError, setLocalError] = useState<string>();
  const input = useRef<HTMLInputElement>(null);
  const folderInput = useRef<HTMLInputElement>(null);

  const accept = useCallback(
    (list: FileList | File[] | null) => {
      const files = Array.from(list ?? []);
      if (!files.length) return;
      const usable = files.filter((f) => /\.(zip|json)$/i.test(f.name));
      if (!usable.length) {
        const html = files.some((f) => /\.html?$/i.test(f.name));
        setLocalError(
          html
            ? 'That looks like an HTML export. Request a new export with the format set to JSON, then upload the ZIP.'
            : 'Upload the .zip file Instagram sent you, or the .json files inside it.',
        );
        return;
      }
      setLocalError(undefined);
      onFiles(usable);
    },
    [onFiles],
  );

  const shownError = localError ?? error;

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center py-10">
      <h1 className="headline text-[clamp(38px,5.6vw,64px)]">Drop in your export.</h1>
      <p className="mt-4 max-w-xl text-[17px] leading-relaxed text-haze">
        Use the original ZIP from Instagram. If your export came in several parts, add them all at once. Loose JSON files work too.
      </p>

      <motion.div
        role="button"
        tabIndex={0}
        aria-label="Choose your Instagram export ZIP file"
        onClick={() => input.current?.click()}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), input.current?.click())}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); accept(e.dataTransfer.files); }}
        animate={{ scale: over ? 1.015 : 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 24 }}
        className="group relative mt-8 cursor-pointer overflow-hidden rounded-[32px] p-[1.5px]"
      >
        <div className={`absolute inset-0 transition-opacity duration-500 ${over ? 'opacity-100' : 'opacity-50 group-hover:opacity-80'}`}
          style={{ background: 'conic-gradient(from 140deg, #FFB35C, #FF3D8B, #8B5CF6, #3D7BFF, #FFB35C)' }} />
        <div className="relative flex flex-col items-center rounded-[31px] bg-ink/90 px-6 py-14 text-center backdrop-blur-xl sm:py-20">
          <motion.div
            animate={over ? { y: -8, rotate: -6 } : { y: 0, rotate: 0 }}
            className="grid h-20 w-20 place-items-center rounded-[24px] bg-gradient-to-br from-ember via-pink to-violet shadow-[0_20px_60px_-15px_rgba(255,61,139,.8)]"
          >
            <FileArchive size={34} className="text-white" />
          </motion.div>
          <p className="headline mt-6 text-[26px]">{over ? 'Let go to start' : 'Drag your ZIP here'}</p>
          <p className="mt-2 text-[15px] text-haze">or click to choose a .zip or .json file</p>
        </div>
      </motion.div>
      <input ref={input} type="file" accept={ACCEPT} multiple hidden onChange={(e) => { accept(e.target.files); e.target.value = ''; }} />
      <input
        ref={folderInput}
        type="file"
        hidden
        multiple
        {...({ webkitdirectory: '', directory: '' } as Record<string, string>)}
        onChange={(e) => { accept(e.target.files); e.target.value = ''; }}
      />

      <AnimatePresence>
        {shownError && (
          <motion.p
            role="alert"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-5 flex gap-2.5 rounded-2xl bg-pink/10 p-4 text-[15px] text-pink-100 ring-1 ring-pink/30"
          >
            <AlertCircle size={18} className="mt-0.5 shrink-0 text-pink" />
            {shownError}
          </motion.p>
        )}
      </AnimatePresence>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-[14px] text-haze">
          <Lock size={15} className="text-emerald-300" /> Your file is read in this tab and never uploaded anywhere.
        </p>
        <div className="flex gap-1">
          <Button variant="ghost" size="sm" onClick={() => folderInput.current?.click()} icon={<FolderUp size={15} />}>Unzipped folder</Button>
          <Button variant="ghost" size="sm" onClick={onBack}>How do I get my export?</Button>
        </div>
      </div>
    </section>
  );
}
