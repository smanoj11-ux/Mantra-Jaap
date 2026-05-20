import { useState, useEffect, useRef, useCallback } from 'react';

interface Props {
  onVoiceDetected: (detected: boolean, volume: number) => void;
  enabled: boolean;
}

export default function VoiceDetector({ onVoiceDetected, enabled }: Props) {
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const animationRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const startListening = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const Ctx = window.AudioContext || (window as any).webkitAudioContext;
      const audioContext = new Ctx();
      audioContextRef.current = audioContext;

      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      analyserRef.current = analyser;

      const source = audioContext.createMediaStreamSource(stream);
      sourceRef.current = source;
      source.connect(analyser);

      setIsListening(true);
      setError(null);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const detect = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);

        const average = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
        const volume = average / 255;

        // Voice detected if volume above threshold
        const detected = volume > 0.15 && enabled;
        onVoiceDetected(detected, volume);

        animationRef.current = requestAnimationFrame(detect);
      };

      detect();
    } catch (err) {
      setError('Microphone access denied. Please enable microphone permissions.');
      console.error(err);
    }
  }, [enabled, onVoiceDetected]);

  const stopListening = useCallback(() => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
    if (sourceRef.current) {
      sourceRef.current.disconnect();
    }
    if (analyserRef.current) {
      analyserRef.current.disconnect();
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
    }

    setIsListening(false);
    onVoiceDetected(false, 0);
  }, [onVoiceDetected]);

  useEffect(() => {
    if (enabled && !isListening) {
      startListening();
    } else if (!enabled && isListening) {
      stopListening();
    }
    return () => stopListening();
  }, [enabled, isListening, startListening, stopListening]);

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={isListening ? stopListening : startListening}
        className={`px-3 py-1.5 rounded-lg text-xs font-cinzel tracking-wider transition-all ${
          isListening
            ? 'bg-emerald-500/30 text-emerald-300 border-emerald-400/60'
            : 'bg-purple-900/30 text-purple-300 border-purple-700/50'
        } border`}
      >
        {isListening ? '🎤 Listening...' : '🎤 Enable Mic'}
      </button>
      {error && (
        <span className="text-[10px] text-red-400/80">{error}</span>
      )}
    </div>
  );
}

export function VolumeMeter({ volume }: { volume: number }) {
  return (
    <div className="w-32 h-4 bg-black/40 rounded-full overflow-hidden border border-purple-800/40">
      <div
        className="h-full transition-all duration-100"
        style={{
          width: `${volume * 100}%`,
          background: `linear-gradient(90deg, 
            ${volume > 0.7 ? '#ef4444' : volume > 0.4 ? '#fbbf24' : '#10b981'}, 
            ${volume > 0.7 ? '#dc2626' : volume > 0.4 ? '#f59e0b' : '#059669'})`,
          boxShadow: volume > 0.3 ? `0 0 10px ${volume > 0.7 ? '#ef4444' : '#fbbf24'}` : 'none',
        }}
      />
    </div>
  );
}
