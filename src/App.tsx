import { useState, useCallback, useRef, useEffect } from 'react';
import type { Mantra } from './data/mantras';
import { MANTRAS } from './data/mantras';
import Visualizer from './components/Visualizer';
import ChakraWheel, { ChakraInfo } from './components/ChakraWheel';
import InteractiveMandala from './components/InteractiveMandala';
import VoiceDetector, { VolumeMeter } from './components/VoiceDetector';
import GestureControls from './components/GestureControls';
import MantraCard from './components/MantraCard';
import { useAudioEngine } from './hooks/useAudioEngine';
import { usePractice } from './hooks/usePractice';

type ViewMode = 'visualizer' | 'mandala' | 'chakra' | 'library';
type TabMode = 'chant' | 'practice' | 'settings';

export default function App() {
  const [selectedMantra, setSelectedMantra] = useState<Mantra>(MANTRAS[0]);
  const [chantCount, setChantCount] = useState(0);
  const [viewMode, setViewMode] = useState<ViewMode>('visualizer');
  const [tabMode, setTabMode] = useState<TabMode>('chant');
  const [activeChakra, setActiveChakra] = useState(3);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [voiceDetected, setVoiceDetected] = useState(false);
  const [voiceVolume, setVoiceVolume] = useState(0);
  const gestureSensitivity: 'low' | 'medium' | 'high' = 'medium';
  const [searchQuery, setSearchQuery] = useState('');

  const audio = useAudioEngine();
  const practice = usePractice();
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioDataRef = useRef<Uint8Array>(new Uint8Array(32));

  void ({} as { isFavorite: boolean; mantraPracticeCount: number });

  // Setup audio analyser for visualizer
  useEffect(() => {
    if (audio.state.isPlaying) {
      const ctx = (audio as any).ctxRef?.current as AudioContext | null;
      if (ctx) {
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        analyserRef.current = analyser;
        audioDataRef.current = new Uint8Array(analyser.frequencyBinCount);
      }
    }
  }, [audio.state.isPlaying]);

  // Get audio data for visualizer
  const getAudioData = useCallback(() => {
    if (analyserRef.current) {
      analyserRef.current.getByteFrequencyData(audioDataRef.current as any);
      return audioDataRef.current as any;
    }
    return undefined;
  }, []);

  const handleChant = useCallback(() => {
    setChantCount((c) => c + 1);
    practice.recordChant(selectedMantra, 1);
    audio.playChantPulse();

    // Auto-ring bell on mala completion
    if ((chantCount + 1) % 108 === 0) {
      audio.playBell();
    }
  }, [selectedMantra, chantCount, practice, audio]);

  const handleBell = useCallback(() => {
    audio.playBell();
  }, [audio]);

  const handleMantraSelect = useCallback((m: Mantra) => {
    setSelectedMantra(m);
    setChantCount(0);
    if (audio.state.isPlaying) {
      audio.stopDrone();
      setTimeout(() => audio.startDrone(m.audioNote), 1200);
    }
  }, [audio]);

  const handleVoiceDetected = useCallback((detected: boolean, volume: number) => {
    setVoiceDetected(detected);
    setVoiceVolume(volume);
    // Auto-chant on voice detection
    if (detected && volume > 0.3) {
      // Debounced auto-chant could go here
    }
  }, []);

  const filteredMantras = MANTRAS.filter((m) =>
    m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.sanskrit.includes(searchQuery) ||
    m.transliteration.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="w-screen h-screen relative overflow-hidden cosmic-bg">
      {/* Background effects */}
      <div className="absolute inset-0 cosmic-stars opacity-60" />
      <div className="absolute inset-0 mandala-bg opacity-20" />

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-black/90 backdrop-blur-lg border-t border-purple-900/40">
        <div className="flex">
          {([
            { id: 'chant', label: 'CHANT', icon: '📿' },
            { id: 'practice', label: 'PRACTICE', icon: '📊' },
            { id: 'settings', label: 'SETTINGS', icon: '⚙️' },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setTabMode(tab.id as TabMode)}
              className={`flex-1 py-3 text-center ${
                tabMode === tab.id ? 'text-amber-300' : 'text-purple-300/50'
              }`}
            >
              <div className="text-xl mb-0.5">{tab.icon}</div>
              <div className="text-[9px] font-cinzel tracking-widest">{tab.label}</div>
            </button>
          ))}
        </div>
      </nav>

      {/* Main content */}
      <div className="h-full flex flex-col md:flex-row">
        {/* Left sidebar - Mantra library (desktop) */}
        <aside className={`${tabMode === 'practice' ? 'flex' : 'hidden'} md:flex w-full md:w-80 flex-col border-r border-purple-900/40 bg-black/50 backdrop-blur-md`}>
          <div className="p-4 border-b border-purple-900/40">
            <h1 className="font-cinzel text-lg font-bold shimmer-gold tracking-[0.2em]">
              MANTRA
            </h1>
            <p className="font-deva text-xs text-purple-200/70">मन्त्र साधना</p>
            <div className="mt-3 relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search mantras..."
                className="w-full pl-8 pr-3 py-2 rounded-lg bg-black/40 border border-purple-900/40 text-purple-100 text-sm focus:outline-none focus:border-amber-400/60"
              />
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-purple-400/60">🔍</span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto temple-scroll p-3 space-y-3">
            {filteredMantras.map((m) => (
              <MantraCard
                key={m.id}
                mantra={m}
                isActive={m.id === selectedMantra.id}
                isFavorite={practice.stats.favorites.includes(m.id)}
                onSelect={() => handleMantraSelect(m)}
                onToggleFavorite={() => practice.toggleFavorite(m.id)}
                practiceCount={practice.stats.sessions
                  .filter((s) => s.mantraId === m.id)
                  .reduce((acc, s) => acc + s.count, 0)}
              />
            ))}
          </div>
        </aside>

        {/* Center - Main visualization */}
        <main className={`${tabMode === 'chant' ? 'flex' : 'hidden'} md:flex flex-1 flex-col relative`}>
          {/* Top bar */}
          <div className="p-4 flex items-center justify-between border-b border-purple-900/40 bg-black/30 backdrop-blur">
            <div className="flex items-center gap-3">
              <span className="text-3xl">{selectedMantra.icon}</span>
              <div>
                <h2 className="font-cinzel text-sm font-bold tracking-widest" style={{ color: selectedMantra.color }}>
                  {selectedMantra.name.toUpperCase()}
                </h2>
                <p className="font-deva text-xs text-purple-200/70">{selectedMantra.sanskrit.slice(0, 30)}...</p>
              </div>
            </div>

            {/* View mode selector */}
            <div className="flex gap-1">
              {([
                { id: 'visualizer', icon: '✨', label: 'Visual' },
                { id: 'mandala', icon: '🎨', label: 'Mandala' },
                { id: 'chakra', icon: '🌸', label: 'Chakra' },
              ] as const).map((v) => (
                <button
                  key={v.id}
                  onClick={() => setViewMode(v.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-cinzel tracking-wider transition-all ${
                    viewMode === v.id
                      ? 'bg-amber-500/30 text-amber-200 border-amber-400/60'
                      : 'bg-black/40 text-purple-300/60 border-purple-800/40'
                  } border`}
                >
                  {v.icon}
                </button>
              ))}
            </div>
          </div>

          {/* Visualization area */}
          <div className="flex-1 relative overflow-hidden">
            {viewMode === 'visualizer' && (
              <Visualizer
                mantra={selectedMantra}
                chantCount={chantCount}
                isPlaying={audio.state.isPlaying}
                audioData={getAudioData()}
                voiceDetected={voiceDetected}
              />
            )}
            {viewMode === 'mandala' && (
              <div className="w-full h-full flex items-center justify-center p-4">
                <InteractiveMandala
                  mantra={selectedMantra}
                  chantCount={chantCount}
                  isPlaying={audio.state.isPlaying}
                />
              </div>
            )}
            {viewMode === 'chakra' && (
              <div className="w-full h-full flex items-center justify-center p-4">
                <div className="max-w-md w-full">
                  <ChakraWheel
                    mantra={selectedMantra}
                    activeIndex={activeChakra}
                    onChakraClick={setActiveChakra}
                  />
                  <div className="mt-4">
                    <ChakraInfo index={activeChakra} />
                  </div>
                </div>
              </div>
            )}

            {/* Chant count overlay */}
            <div className="absolute top-4 left-4 px-4 py-2 rounded-xl bg-black/60 backdrop-blur border border-purple-800/40">
              <div className="text-[10px] font-cinzel tracking-widest text-purple-300/60">JAPA COUNT</div>
              <div className="font-cinzel text-2xl font-bold" style={{ color: selectedMantra.color }}>
                {chantCount.toLocaleString()}
              </div>
            </div>

            {/* Voice indicator */}
            {voiceDetected && (
              <div className="absolute top-4 right-4 px-3 py-2 rounded-xl bg-emerald-900/60 backdrop-blur border border-emerald-500/40 flex items-center gap-2">
                <span className="text-lg animate-pulse">🎤</span>
                <VolumeMeter volume={voiceVolume} />
              </div>
            )}

            {/* Quick actions */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-3">
              <button
                onClick={handleBell}
                className="w-14 h-14 rounded-full bg-black/60 backdrop-blur border-2 border-amber-400/60 flex items-center justify-center text-2xl hover:scale-110 transition-transform"
                style={{ boxShadow: '0 0 20px rgba(251, 191, 36, 0.4)' }}
              >
                🔔
              </button>
              <button
                onClick={handleChant}
                className="w-20 h-20 rounded-full flex items-center justify-center text-3xl active:scale-95 transition-transform"
                style={{
                  background: `radial-gradient(circle, ${selectedMantra.color}66, ${selectedMantra.color}cc)`,
                  border: `3px solid ${selectedMantra.color}`,
                  boxShadow: `0 0 40px ${selectedMantra.color}88`,
                }}
              >
                📿
              </button>
              <button
                onClick={() => audio.state.isPlaying ? audio.stopDrone() : audio.startDrone(selectedMantra.audioNote)}
                className="w-14 h-14 rounded-full bg-black/60 backdrop-blur border-2 flex items-center justify-center text-xl hover:scale-110 transition-transform"
                style={{
                  borderColor: audio.state.isPlaying ? '#ef4444' : '#10b981',
                  color: audio.state.isPlaying ? '#ef4444' : '#10b981',
                  boxShadow: audio.state.isPlaying
                    ? '0 0 20px rgba(239, 68, 68, 0.4)'
                    : '0 0 20px rgba(16, 185, 129, 0.4)',
                }}
              >
                {audio.state.isPlaying ? '⏸' : '▶'}
              </button>
            </div>
          </div>
        </main>

        {/* Right sidebar - Tools (desktop) */}
        <aside className={`${tabMode === 'settings' ? 'flex' : 'hidden'} md:flex w-full md:w-80 flex-col border-l border-purple-900/40 bg-black/50 backdrop-blur-md overflow-y-auto temple-scroll`}>
          <div className="p-4 border-b border-purple-900/40">
            <h3 className="font-cinzel text-sm font-bold tracking-widest text-purple-200">
              TOOLS
            </h3>
          </div>

          <div className="p-4 space-y-4">
            {/* Voice detection */}
            <div className="p-4 rounded-2xl border border-purple-800/40 bg-black/30">
              <h4 className="font-cinzel text-xs tracking-widest text-purple-200 mb-3">VOICE DETECTION</h4>
              <VoiceDetector
                onVoiceDetected={handleVoiceDetected}
                enabled={voiceEnabled}
              />
              <div className="mt-3 flex items-center gap-2">
                <label className="text-[10px] text-purple-300/60">Auto-enable:</label>
                <input
                  type="checkbox"
                  checked={voiceEnabled}
                  onChange={(e) => setVoiceEnabled(e.target.checked)}
                  className="accent-amber-400"
                />
              </div>
            </div>

            {/* Gesture controls */}
              <GestureControls
                onChant={handleChant}
                onBell={handleBell}
                sensitivity={'medium' as const}
              />

            {/* Stats summary */}
            <div className="p-4 rounded-2xl border border-purple-800/40 bg-black/30">
              <h4 className="font-cinzel text-xs tracking-widest text-purple-200 mb-3">TODAY'S PRACTICE</h4>
              <div className="grid grid-cols-2 gap-2">
                <div className="text-center p-3 rounded-xl bg-black/40">
                  <div className="text-2xl font-cinzel font-bold text-amber-300">
                    {practice.todayCount}
                  </div>
                  <div className="text-[10px] text-purple-300/60">Chants</div>
                </div>
                <div className="text-center p-3 rounded-xl bg-black/40">
                  <div className="text-2xl font-cinzel font-bold text-emerald-300">
                    {practice.todayMinutes}m
                  </div>
                  <div className="text-[10px] text-purple-300/60">Meditation</div>
                </div>
                <div className="text-center p-3 rounded-xl bg-black/40">
                  <div className="text-2xl font-cinzel font-bold text-purple-300">
                    {practice.stats.streakDays}
                  </div>
                  <div className="text-[10px] text-purple-300/60">Day Streak</div>
                </div>
                <div className="text-center p-3 rounded-xl bg-black/40">
                  <div className="text-2xl font-cinzel font-bold text-pink-300">
                    {practice.stats.totalCount.toLocaleString()}
                  </div>
                  <div className="text-[10px] text-purple-300/60">Lifetime</div>
                </div>
              </div>
            </div>

            {/* Audio settings */}
            <div className="p-4 rounded-2xl border border-purple-800/40 bg-black/30 space-y-3">
              <h4 className="font-cinzel text-xs tracking-widest text-purple-200">AUDIO</h4>
              <div>
                <div className="flex justify-between text-[10px] text-purple-300/60 mb-1">
                  <span>Drone Volume</span>
                  <span>{Math.round(audio.state.droneVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={audio.state.droneVolume}
                  onChange={(e) => audio.setDroneVolume(parseFloat(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </div>
              <div>
                <div className="flex justify-between text-[10px] text-purple-300/60 mb-1">
                  <span>Bell Volume</span>
                  <span>{Math.round(audio.state.bellVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={audio.state.bellVolume}
                  onChange={(e) => audio.setBellVolume(parseFloat(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Mobile padding for bottom nav */}
      <div className="md:hidden h-20" />
    </div>
  );
}
