/**
 * usePoseClassifier
 *
 * React hook that wires the live webcam into the Teachable Machine pose
 * model. Owns:
 *   - getUserMedia lifecycle
 *   - model load lifecycle
 *   - the requestAnimationFrame inference loop
 *   - canvas redraws of the skeleton
 *   - last prediction state surfaced to the view
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  loadPoseClassificationModel,
  classifyPose,
  drawPose,
  estimatePose,
  loadModel,
  predictPose,
  type Pose,
  type Landmark,
  type Prediction,
  type CustomPoseNet,
} from '../services/poseClassifier';

export type PoseClassifierStatus =
  | 'idle'
  | 'loading-model'
  | 'requesting-camera'
  | 'ready'
  | 'error';

export interface UsePoseClassifierResult {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  status: PoseClassifierStatus;
  error: string | null;
  predictions: Prediction[];
  pose: Pose | null;
  labels: string[];
  start: () => Promise<void>;
  stop: () => void;
}

export function usePoseClassifier(): UsePoseClassifierResult {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const modelRef = useRef<CustomPoseNet | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const runningRef = useRef<boolean>(false);

  const [status, setStatus] = useState<PoseClassifierStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [pose, setPose] = useState<Pose | null>(null);
  const [labels, setLabels] = useState<string[]>([]);

  const stop = useCallback(() => {
    runningRef.current = false;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    const video = videoRef.current;
    if (video) {
      video.pause();
      video.srcObject = null;
    }
    setStatus('idle');
  }, []);

  const loop = useCallback(async () => {
    if (!runningRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const model = modelRef.current;

    if (video && canvas && model && video.readyState >= 2) {
      const { videoWidth, videoHeight } = video;
      if (videoWidth && videoHeight) {
        if (canvas.width !== videoWidth) canvas.width = videoWidth;
        if (canvas.height !== videoHeight) canvas.height = videoHeight;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          try {
            const { pose: nextPose, posenetOutput } = await estimatePose(
              model,
              video,
              true,
            );
            const nextPreds = await predictPose(model, posenetOutput);
            drawPose(ctx, nextPose);
            setPose(nextPose);
            setPredictions(nextPreds);
          } catch (err) {
            console.warn('pose inference failed', err);
          }
        }
      }
    }

    rafRef.current = requestAnimationFrame(loop);
  }, []);

  // Race a promise against a timeout so we surface the actual failure
  // instead of hanging forever on a silent permission denial or missing device.
  const withTimeout = async <T,>(p: Promise<T>, ms: number, label: string): Promise<T> => {
    return await Promise.race([
      p,
      new Promise<T>((_, reject) =>
        setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms),
      ),
    ]);
  };

  const start = useCallback(async () => {
    if (runningRef.current) return;
    setError(null);

    // Pre-flight: surface common environmental blockers before we even
    // try to load the model or the camera.
    if (typeof window !== 'undefined') {
      if (!window.isSecureContext) {
        const msg = 'Page is not a secure context. Camera requires HTTPS or localhost.';
        setError(msg);
        setStatus('error');
        return;
      }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        const msg = 'navigator.mediaDevices.getUserMedia is unavailable in this browser.';
        setError(msg);
        setStatus('error');
        return;
      }
    }

    let stream: MediaStream | null = null;
    try {
      setStatus('loading-model');
      console.log('[pose] loading model...');
      const model = await withTimeout(loadModel(), 60000, 'Model load');
      modelRef.current = model;
      setLabels(model.getClassLabels());
      console.log('[pose] model ready, labels =', model.getClassLabels());

      setStatus('requesting-camera');
      console.log('[pose] requesting camera...');
      stream = await withTimeout(
        navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: 'user',
            width: { ideal: 640 },
            height: { ideal: 480 },
          },
        }),
        20000,
        'Camera request',
      );
      streamRef.current = stream;

      const video = videoRef.current;
      if (!video) {
        stream.getTracks().forEach((t) => t.stop());
        throw new Error('Video element not mounted');
      }
      video.srcObject = stream;
      video.muted = true;
      video.playsInline = true;
      await withTimeout(video.play(), 10000, 'Video play');

      runningRef.current = true;
      setStatus('ready');
      console.log('[pose] inference loop starting');
      rafRef.current = requestAnimationFrame(loop);
    } catch (err) {
      if (stream) stream.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      const raw = err instanceof Error ? err.message : String(err);
      const friendly =
        /Permission|NotAllowed/i.test(raw)
          ? `Camera permission denied: ${raw}`
          : /NotFound|Requested device not found/i.test(raw)
            ? `No camera found on this device: ${raw}`
            : /secure context/i.test(raw)
              ? raw
              : /timed out/i.test(raw)
                ? `${raw} (check browser permission prompt, OS camera privacy settings, or another app using the camera)`
                : raw;
      console.error('[pose] startup failed', err);
      setError(friendly);
      setStatus('error');
    }
  }, [loop]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  return {
    videoRef,
    canvasRef,
    status,
    error,
    predictions,
    pose,
    labels,
    start,
    stop,
  };
}