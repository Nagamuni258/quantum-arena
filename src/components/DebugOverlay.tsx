/**
 * Debug overlay for the AI form feedback view.
 *
 * Surfaces the exact failure mode of the pose pipeline so we can tell
 * apart: no camera permission, no camera device, secure-context missing,
 * model 404, TF backend crash, etc.
 */

import React, { useEffect, useState } from 'react';
import { MaterialSymbol } from '../components/MaterialSymbol';
import { TabType } from '../types';

interface DebugOverlayProps {
  status: string;
  error: string | null;
  onRetry: () => void;
  onBack: (tab: TabType) => void;
}

interface ProbeResult {
  secureContext: boolean;
  hasMediaDevices: boolean;
  hasGetUserMedia: boolean;
  cameraPermission: string | 'unknown';
  modelReachable: boolean | 'unknown';
  origin: string;
  hostname: string;
}

async function probe(): Promise<ProbeResult> {
  const out: ProbeResult = {
    secureContext: window.isSecureContext,
    hasMediaDevices: !!navigator.mediaDevices,
    hasGetUserMedia: !!(
      navigator.mediaDevices && navigator.mediaDevices.getUserMedia
    ),
    cameraPermission: 'unknown',
    modelReachable: 'unknown',
    origin: window.location.origin,
    hostname: window.location.hostname,
  };
  try {
    const res = await fetch(
      `${import.meta.env.BASE_URL}my-pose-model/metadata.json`,
      { method: 'HEAD' },
    );
    out.modelReachable = res.ok;
  } catch {
    out.modelReachable = false;
  }
  try {
    if (navigator.permissions && navigator.permissions.query) {
      const p = await navigator.permissions.query({
        name: 'camera' as PermissionName,
      });
      out.cameraPermission = p.state;
    }
  } catch {
    /* permissions API not supported for camera in this browser */
  }
  return out;
}

export const DebugOverlay: React.FC<DebugOverlayProps> = ({
  status,
  error,
  onRetry,
  onBack,
}) => {
  const [info, setInfo] = useState<ProbeResult | null>(null);

  useEffect(() => {
    probe().then(setInfo).catch(() => setInfo(null));
  }, [status]);

  return (
    <div className="absolute inset-0 z-30 flex flex-col items-center justify-center text-center px-6 bg-inverse-surface/95 overflow-y-auto py-6">
      <MaterialSymbol icon="error" className="text-error text-4xl mb-2" />
      <p className="text-on-surface text-sm font-bold mb-1">
        {status === 'error' ? 'Camera / model failed to start' : 'Initializing form engine'}
      </p>
      {error && (
        <p className="text-on-surface-variant text-xs max-w-md mb-3 break-words">
          {error}
        </p>
      )}
      {info && (
        <div className="text-left bg-surface/10 border border-surface/30 rounded-xl p-3 mb-3 max-w-md w-full text-[11px] font-mono text-on-surface space-y-1">
          <div>
            <span className="text-on-surface-variant">origin:</span> {info.origin}
          </div>
          <div>
            <span className="text-on-surface-variant">secureContext:</span>{' '}
            <span className={info.secureContext ? 'text-secondary' : 'text-error'}>
              {String(info.secureContext)}
            </span>
          </div>
          <div>
            <span className="text-on-surface-variant">mediaDevices:</span>{' '}
            <span className={info.hasMediaDevices ? 'text-secondary' : 'text-error'}>
              {String(info.hasMediaDevices)}
            </span>
          </div>
          <div>
            <span className="text-on-surface-variant">getUserMedia:</span>{' '}
            <span className={info.hasGetUserMedia ? 'text-secondary' : 'text-error'}>
              {String(info.hasGetUserMedia)}
            </span>
          </div>
          <div>
            <span className="text-on-surface-variant">camera permission:</span>{' '}
            {info.cameraPermission}
          </div>
          <div>
            <span className="text-on-surface-variant">model reachable:</span>{' '}
            <span
              className={
                info.modelReachable === true
                  ? 'text-secondary'
                  : info.modelReachable === false
                    ? 'text-error'
                    : 'text-amber-500'
              }
            >
              {String(info.modelReachable)}
            </span>
          </div>
        </div>
      )}
      <div className="flex gap-2">
        <button
          onClick={onRetry}
          className="px-4 py-2 rounded-full bg-primary text-on-primary text-xs font-bold"
        >
          Retry
        </button>
        <button
          onClick={() => onBack('workout')}
          className="px-4 py-2 rounded-full bg-surface text-on-surface text-xs font-bold"
        >
          Back
        </button>
      </div>
    </div>
  );
};

export default DebugOverlay;