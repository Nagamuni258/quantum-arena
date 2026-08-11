import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MaterialSymbol } from '../components/MaterialSymbol';
import { DebugOverlay } from '../components/DebugOverlay';
import { TabType } from '../types';
import { usePoseClassifier } from '../hooks/usePoseClassifier';

interface AiFormFeedbackViewProps {
  onSelectTab: (tab: TabType) => void;
}

// Friendly coach feedback messages keyed by the dominant predicted class.
const COACH_TIPS: Record<string, string> = {
  'good hammer': 'Solid form — keep the controlled tempo.',
  'bad hammer': 'Form break — reset wrist alignment.',
};

function pickTip(predictions: { className: string; probability: number }[]): string {
  if (!predictions.length) return '"Align yourself in the AI Tracking Zone."';
  const top = [...predictions].sort((a, b) => b.probability - a.probability)[0];
  const tip = COACH_TIPS[top.className.toLowerCase()];
  return tip
    ? `"${tip}"`
    : `"${top.className}: ${Math.round(top.probability * 100)}%"`;
}

export const AiFormFeedbackView: React.FC<AiFormFeedbackViewProps> = ({ onSelectTab }) => {
  const {
    videoRef,
    canvasRef,
    status,
    error,
    predictions,
    pose,
    labels,
    start,
    stop,
  } = usePoseClassifier();

  const [isRecording, setIsRecording] = useState(true);
  const [seconds, setSeconds] = useState(0);
  const [stability, setStability] = useState(0);
  const [coachTip, setCoachTip] = useState('"Warming up the form engine..."');

  // Auto-start camera + model on mount, tear down on unmount.
  useEffect(() => {
    start();
    return () => stop();
  }, [start, stop]);

  // Recording timer.
  useEffect(() => {
    if (!isRecording) return;
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [isRecording]);

  // Map predictions -> stability (confidence in the "good" class) + tip text.
  useEffect(() => {
    if (!predictions.length) return;
    const goodLabel =
      labels.find((l) => l.toLowerCase().includes('good')) ?? labels[0];
    const goodProb = predictions.find(
      (p) => p.className === goodLabel,
    )?.probability ?? 0;
    setStability(Math.round(goodProb * 100));
    setCoachTip(pickTip(predictions));
  }, [predictions, labels]);

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60).toString().padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const topBadProb = useMemo(() => {
    if (!predictions.length) return 0;
    const badLabel = labels.find((l) => l.toLowerCase().includes('bad'));
    if (!badLabel) return 0;
    return predictions.find((p) => p.className === badLabel)?.probability ?? 0;
  }, [predictions, labels]);

  const kneeStressLabel =
    topBadProb > 0.75
      ? 'High'
      : topBadProb > 0.4
        ? 'Medium'
        : topBadProb > 0
          ? 'Low'
          : '—';
  const kneeStressColor =
    topBadProb > 0.75
      ? 'text-error'
      : topBadProb > 0.4
        ? 'text-amber-500'
        : 'text-secondary';

  const containerRef = useRef<HTMLDivElement | null>(null);

  // Sync canvas internal size to displayed size once mounted so the skeleton
  // overlay lines up with the (mirrored) video.
  useEffect(() => {
    const syncSize = () => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (canvas && container) {
        const rect = container.getBoundingClientRect();
        canvas.width = rect.width;
        canvas.height = rect.height;
      }
    };
    syncSize();
    window.addEventListener('resize', syncSize);
    return () => window.removeEventListener('resize', syncSize);
  }, [canvasRef]);

  return (
    <div className="space-y-4 pb-32 animate-in fade-in duration-300 max-w-4xl mx-auto w-full">
      {/* Top Header Controls Bar */}
      <header className="flex justify-between items-center w-full px-2 py-2">
        <button
          onClick={() => {
            stop();
            onSelectTab('workout');
          }}
          className="w-11 h-11 rounded-full bg-surface neo-convex flex items-center justify-center text-primary cursor-pointer active:scale-90"
        >
          <MaterialSymbol icon="close" className="text-xl" />
        </button>

        <div className="px-4 py-1.5 rounded-full bg-surface neo-convex flex items-center gap-2">
          <div
            className={`w-2.5 h-2.5 rounded-full ${isRecording ? 'bg-error animate-pulse shadow-[0_0_8px_#ba1a1a]' : 'bg-on-surface-variant'}`}
          ></div>
          <span className="font-label-caps text-error tracking-widest uppercase text-xs font-bold">
            {isRecording ? (status === 'ready' ? 'Live' : status) : 'Paused'}
          </span>
          <span className="font-title-sm text-on-surface ml-1 text-xs font-extrabold">
            {formatTime(seconds)}
          </span>
        </div>

        <button
          onClick={() => setIsRecording((r) => !r)}
          className="w-11 h-11 rounded-full bg-surface neo-convex flex items-center justify-center text-primary cursor-pointer active:scale-90"
        >
          <MaterialSymbol
            icon={isRecording ? 'pause' : 'play_arrow'}
            className="text-xl"
          />
        </button>
      </header>

      {/* AI Camera Viewport */}
      <div
        ref={containerRef}
        className="relative h-96 w-full rounded-3xl bg-inverse-surface neo-inset-dark overflow-hidden border border-surface/20 shadow-[0_12px_24px_rgba(209,217,230,0.4)] flex items-center justify-center"
      >
        {/* Live webcam feed (mirrored for natural selfie view) */}
        <video
          ref={videoRef}
          className="absolute inset-0 w-full h-full object-cover opacity-90"
          style={{ transform: 'scaleX(-1)' }}
          playsInline
          muted
        />

        {/* Skeleton overlay canvas */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none z-10"
          style={{ transform: 'scaleX(-1)' }}
        />

        {/* Loading / error state */}
        {status === 'error' && (
          <DebugOverlay
            status={status}
            error={error}
            onRetry={start}
            onBack={onSelectTab}
          />
        )}
        {status !== 'ready' && status !== 'error' && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center text-center px-6 bg-inverse-surface/70">
            <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin mb-3" />
            <p className="text-on-surface text-sm font-bold">
              {status === 'loading-model'
                ? 'Loading pose model...'
                : status === 'requesting-camera'
                  ? 'Requesting camera...'
                  : 'Initializing form engine...'}
            </p>
          </div>
        )}

        {/* AI Tracking Zone Overlay Box */}
        {status === 'ready' && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
            <div className="w-[85%] h-[75%] border-2 border-primary/30 rounded-2xl relative bg-primary/5">
              <div className="absolute -top-[2px] -left-[2px] w-6 h-6 border-t-[4px] border-l-[4px] border-primary rounded-tl-lg"></div>
              <div className="absolute -top-[2px] -right-[2px] w-6 h-6 border-t-[4px] border-r-[4px] border-primary rounded-tr-lg"></div>
              <div className="absolute -bottom-[2px] -left-[2px] w-6 h-6 border-b-[4px] border-l-[4px] border-primary rounded-bl-lg"></div>
              <div className="absolute -bottom-[2px] -right-[2px] w-6 h-6 border-b-[4px] border-r-[4px] border-primary rounded-br-lg"></div>

              <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-inverse-surface/90 px-3 py-0.5 rounded-full border border-surface-variant/20">
                <span className="font-label-caps text-[10px] text-primary-fixed uppercase tracking-[0.2em] font-bold">
                  AI Tracking Zone
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Floating Coach Feedback Tag */}
        {status === 'ready' && (
          <div className="absolute top-4 right-4 bg-inverse-surface/90 backdrop-blur-sm px-3 py-1 rounded-lg border border-surface-variant/30 text-right z-20">
            <span className="font-label-caps text-[9px] text-surface-dim uppercase font-bold tracking-wider block">
              Form Engine
            </span>
            <span
              className="font-accent-quote text-secondary-fixed text-base font-bold"
              style={{ fontFamily: "'Caveat', cursive" }}
            >
              {coachTip}
            </span>
          </div>
        )}
      </div>

      {/* Real-Time Metrics Row */}
      <section className="grid grid-cols-2 gap-gutter">
        <div className="bg-surface rounded-2xl p-4 neo-convex flex flex-col gap-1">
          <div className="flex justify-between items-end">
            <span className="font-label-caps text-on-surface-variant text-xs font-bold">
              Good Form Probability
            </span>
            <span className="font-title-sm text-secondary font-bold text-sm">
              {stability}%
            </span>
          </div>
          <div className="h-3 w-full bg-surface rounded-full neo-concave overflow-hidden p-[2px]">
            <div
              className="h-full bg-secondary rounded-full transition-all duration-300"
              style={{ width: `${stability}%` }}
            ></div>
          </div>
        </div>

        <div className="bg-surface rounded-2xl p-4 neo-convex flex flex-col gap-1">
          <div className="flex justify-between items-end">
            <span className="font-label-caps text-on-surface-variant text-xs font-bold">
              Bad Form Risk
            </span>
            <span className={`font-title-sm font-bold text-sm ${kneeStressColor}`}>
              {kneeStressLabel}
            </span>
          </div>
          <div className="h-3 w-full bg-surface rounded-full neo-concave overflow-hidden p-[2px]">
            <div
              className={`h-full rounded-full transition-all duration-300 ${topBadProb > 0.75 ? 'bg-error' : topBadProb > 0.4 ? 'bg-amber-500' : 'bg-secondary'}`}
              style={{ width: `${Math.round(topBadProb * 100)}%` }}
            ></div>
          </div>
        </div>
      </section>

      {/* Per-class breakdown */}
      {predictions.length > 0 && (
        <section className="bg-surface rounded-2xl p-4 neo-convex space-y-2">
          <div className="flex justify-between items-center">
            <span className="font-label-caps text-on-surface-variant text-xs font-bold uppercase tracking-wider">
              Class Probabilities
            </span>
          </div>
          {predictions
            .slice()
            .sort((a, b) => b.probability - a.probability)
            .map((p) => (
              <div key={p.className} className="flex items-center gap-3">
                <span className="font-body-bold text-on-surface text-xs font-bold w-28 truncate">
                  {p.className}
                </span>
                <div className="flex-1 h-2 bg-surface rounded-full neo-concave overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full transition-all duration-200"
                    style={{ width: `${Math.round(p.probability * 100)}%` }}
                  ></div>
                </div>
                <span className="font-title-sm text-on-surface-variant text-xs font-bold w-10 text-right">
                  {Math.round(p.probability * 100)}%
                </span>
              </div>
            ))}
        </section>
      )}

      {/* Pose detection summary */}
      <section className="bg-surface rounded-2xl p-4 neo-convex">
        <div className="flex justify-between items-center">
          <span className="font-label-caps text-on-surface-variant text-xs font-bold uppercase tracking-wider">
            Pose Detection
          </span>
          <span className="font-title-sm text-on-surface text-xs font-bold">
            {pose
              ? `${pose.keypoints.filter((k) => k.score > 0.2).length} / ${pose.keypoints.length} keypoints`
              : '—'}
          </span>
        </div>
      </section>

      {/* Stop Set Primary Action Button */}
      <button
        onClick={() => {
          stop();
          onSelectTab('set-complete');
        }}
        className="w-full py-4 rounded-2xl bg-surface neo-convex flex items-center justify-center gap-3 transition-all duration-200 cursor-pointer active:scale-95 shadow-md"
      >
        <div className="w-9 h-9 rounded-full bg-error neo-concave flex items-center justify-center shrink-0">
          <div className="w-3.5 h-3.5 bg-on-error rounded-sm shadow-md"></div>
        </div>
        <span className="font-headline-md text-on-surface font-black text-base tracking-tight">
          Stop Set & View Set Progress
        </span>
      </button>
    </div>
  );
};

export default AiFormFeedbackView;