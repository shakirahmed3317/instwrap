import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Period } from './types/wrapped';
import { availablePeriods, buildWrapped } from './lib/analytics';
import { useImport } from './hooks/useImport';
import { Shell } from './components/upload/Shell';
import { Welcome } from './components/upload/Welcome';
import { ExportGuide } from './components/upload/ExportGuide';
import { Dropzone } from './components/upload/Dropzone';
import { Analyzing } from './components/upload/Analyzing';
import { DataSummary } from './components/upload/DataSummary';
import { Generating } from './components/upload/Generating';
import { WrappedPlayer } from './components/wrapped/WrappedPlayer';

type Screen = 'welcome' | 'guide' | 'upload' | 'summary' | 'generating' | 'wrapped';

export default function App() {
  const [screen, setScreen] = useState<Screen>('welcome');
  const { state, start, reset } = useImport();
  const [periodId, setPeriodId] = useState<string>();

  const data = state.status === 'done' ? state.data : undefined;
  const periods = useMemo(() => (data ? availablePeriods(data) : []), [data]);
  const period: Period | undefined = periods.find((p) => p.id === periodId) ?? periods[0];
  const wrapped = useMemo(() => (data && period ? buildWrapped(data, period) : undefined), [data, period]);

  // Move to the summary as soon as parsing finishes.
  useEffect(() => {
    if (state.status === 'done') setScreen((s) => (s === 'upload' ? 'summary' : s));
  }, [state.status]);

  const clear = useCallback(() => {
    reset();
    setPeriodId(undefined);
    setScreen('upload');
  }, [reset]);

  useEffect(() => { window.scrollTo(0, 0); }, [screen]);

  const noData = data && !period;
  const uploadError = state.status === 'error' ? state.message
    : noData ? (data.meta.looksLikeHtmlExport
      ? 'This export is in HTML format. Request a new one with the format set to JSON, then upload that ZIP.'
      : 'We couldn’t find any Instagram activity in that file. Make sure it’s the export ZIP from Instagram, in JSON format.')
    : undefined;

  const step = screen === 'welcome' ? 0 : screen === 'guide' ? 1 : state.status === 'working' ? 3 : screen === 'upload' ? 2 : 4;

  return (
    <MotionConfig reducedMotion="user">
      <Shell step={step} onHome={() => (state.status === 'done' && !noData ? setScreen('summary') : setScreen('welcome'))}>
        <AnimatePresence mode="wait">
          <motion.div
            key={state.status === 'working' ? 'analyzing' : screen}
            className="flex flex-1 flex-col"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          >
            {state.status === 'working' ? (
              <Analyzing progress={state.progress} fileName={state.fileName} bytes={state.bytes} onCancel={clear} />
            ) : screen === 'welcome' ? (
              <Welcome onStart={() => setScreen('guide')} onHaveFile={() => setScreen('upload')} />
            ) : screen === 'guide' ? (
              <ExportGuide onContinue={() => setScreen('upload')} />
            ) : screen === 'upload' || !wrapped || !data || !period ? (
              <Dropzone onFiles={start} error={uploadError} onBack={() => setScreen('guide')} />
            ) : (
              <DataSummary
                data={data}
                wrapped={wrapped}
                periods={periods}
                period={period}
                onPeriod={(p) => setPeriodId(p.id)}
                onPlay={() => setScreen('generating')}
                onClear={clear}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </Shell>
      <AnimatePresence>
        {screen === 'generating' && <Generating key="gen" name={data?.profile.name} onDone={() => setScreen('wrapped')} />}
      </AnimatePresence>
      {screen === 'wrapped' && wrapped && <WrappedPlayer w={wrapped} onExit={() => setScreen('summary')} />}
    </MotionConfig>
  );
}
