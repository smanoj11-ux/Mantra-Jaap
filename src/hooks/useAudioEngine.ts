import { useRef, useState, useCallback, useEffect } from 'react';

export interface AudioEngineState {
  isPlaying: boolean;
  droneVolume: number;
  bellVolume: number;
  hasInteracted: boolean;
}

export function useAudioEngine() {
  const ctxRef = useRef<AudioContext | null>(null);
  const droneNodesRef = useRef<{ osc: OscillatorNode; gain: GainNode }[]>([]);
  const masterGainRef = useRef<GainNode | null>(null);
  const [state, setState] = useState<AudioEngineState>({
    isPlaying: false,
    droneVolume: 0.3,
    bellVolume: 0.5,
    hasInteracted: false,
  });

  const ensureContext = useCallback(() => {
    if (!ctxRef.current) {
      const Ctx = window.AudioContext || (window as any).webkitAudioContext;
      if (!Ctx) return null;
      ctxRef.current = new Ctx();
      masterGainRef.current = ctxRef.current.createGain();
      masterGainRef.current.gain.value = 0.5;
      masterGainRef.current.connect(ctxRef.current.destination);
    }
    if (ctxRef.current.state === 'suspended') {
      ctxRef.current.resume();
    }
    setState((s) => ({ ...s, hasInteracted: true }));
    return ctxRef.current;
  }, []);

  // Om drone: layered sine waves at fundamental + harmonics for rich pad
  const startDrone = useCallback(
    (baseFreq: number) => {
      const ctx = ensureContext();
      if (!ctx || !masterGainRef.current) return;

      stopDrone();

      const harmonics = [
        { freq: baseFreq, gain: 0.4, type: 'sine' as OscillatorType },
        { freq: baseFreq * 2, gain: 0.2, type: 'sine' as OscillatorType },
        { freq: baseFreq * 3, gain: 0.1, type: 'sine' as OscillatorType },
        { freq: baseFreq * 1.5, gain: 0.15, type: 'triangle' as OscillatorType },
        { freq: baseFreq * 0.5, gain: 0.25, type: 'sine' as OscillatorType },
      ];

      harmonics.forEach((h) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.value = h.freq;
        osc.type = h.type;
        // Slight detuning for warmth
        osc.detune.value = (Math.random() - 0.5) * 8;
        gain.gain.setValueAtTime(0, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(h.gain * state.droneVolume, ctx.currentTime + 2);

        osc.connect(gain);
        gain.connect(masterGainRef.current!);
        osc.start();
        droneNodesRef.current.push({ osc, gain });
      });

      setState((s) => ({ ...s, isPlaying: true }));
    },
    [ensureContext, state.droneVolume]
  );

  const stopDrone = useCallback(() => {
    const ctx = ctxRef.current;
    if (!ctx) return;
    droneNodesRef.current.forEach(({ osc, gain }) => {
      try {
        gain.gain.cancelScheduledValues(ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 1);
        setTimeout(() => {
          try {
            osc.stop();
            osc.disconnect();
            gain.disconnect();
          } catch {}
        }, 1100);
      } catch {}
    });
    droneNodesRef.current = [];
    setState((s) => ({ ...s, isPlaying: false }));
  }, []);

  const playBell = useCallback(() => {
    const ctx = ensureContext();
    if (!ctx || !masterGainRef.current) return;

    // Layered bell: multiple harmonics with exponential decay
    const baseFreq = 520;
    const partials = [1, 2.76, 4.07, 5.4, 6.7];
    const now = ctx.currentTime;

    partials.forEach((mult, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = baseFreq * mult;
      osc.type = 'sine';
      const amp = (0.3 / (i + 1)) * state.bellVolume;
      gain.gain.setValueAtTime(amp, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 3 - i * 0.3);
      osc.connect(gain);
      gain.connect(masterGainRef.current!);
      osc.start(now);
      osc.stop(now + 3);
    });
  }, [ensureContext, state.bellVolume]);

  const playChantPulse = useCallback(() => {
    const ctx = ensureContext();
    if (!ctx || !masterGainRef.current) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = 220;
    osc.type = 'sine';
    gain.gain.setValueAtTime(0.08 * state.droneVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(masterGainRef.current!);
    osc.start(now);
    osc.stop(now + 0.3);
  }, [ensureContext, state.droneVolume]);

  const setDroneVolume = useCallback((v: number) => {
    setState((s) => ({ ...s, droneVolume: v }));
    droneNodesRef.current.forEach(({ gain }) => {
      try {
        gain.gain.setTargetAtTime(v * 0.4, ctxRef.current!.currentTime, 0.1);
      } catch {}
    });
  }, []);

  const setBellVolume = useCallback((v: number) => {
    setState((s) => ({ ...s, bellVolume: v }));
  }, []);

  useEffect(() => {
    return () => {
      droneNodesRef.current.forEach(({ osc, gain }) => {
        try {
          osc.stop();
          osc.disconnect();
          gain.disconnect();
        } catch {}
      });
      if (ctxRef.current) {
        ctxRef.current.close();
      }
    };
  }, []);

  return {
    state,
    startDrone,
    stopDrone,
    playBell,
    playChantPulse,
    setDroneVolume,
    setBellVolume,
    ensureContext,
  };
}
