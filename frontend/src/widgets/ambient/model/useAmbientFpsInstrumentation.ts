import { useCallback, useEffect, useRef } from 'react';

interface AmbientFpsSnapshot {
  fps: number;
  frameTimeMs: number;
  sampledFrames: number;
  updatedAt: number;
}

interface WindowWithAmbientFps extends Window {
  __AMBIENT_FPS__?: AmbientFpsSnapshot;
}

const SAMPLE_WINDOW_MS = 1000;

export const useAmbientFpsInstrumentation = (enabled: boolean) => {
  const windowStartRef = useRef(0);
  const sampledFramesRef = useRef(0);

  const reportFrame = useCallback(
    (timestamp: number) => {
      if (!enabled) {
        return;
      }

      const win = window as WindowWithAmbientFps;

      if (!windowStartRef.current) {
        windowStartRef.current = timestamp;
        sampledFramesRef.current = 0;
        return;
      }

      sampledFramesRef.current += 1;
      const elapsed = timestamp - windowStartRef.current;

      if (elapsed < SAMPLE_WINDOW_MS) {
        return;
      }

      const frames = sampledFramesRef.current;
      const fps = frames / (elapsed / 1000);
      const frameTimeMs = frames > 0 ? elapsed / frames : 0;

      win.__AMBIENT_FPS__ = {
        fps: Number(fps.toFixed(1)),
        frameTimeMs: Number(frameTimeMs.toFixed(2)),
        sampledFrames: frames,
        updatedAt: performance.now(),
      };

      windowStartRef.current = timestamp;
      sampledFramesRef.current = 0;
    },
    [enabled],
  );

  useEffect(() => {
    if (!enabled) {
      return;
    }

    return () => {
      const win = window as WindowWithAmbientFps;
      delete win.__AMBIENT_FPS__;
    };
  }, [enabled]);

  return reportFrame;
};
