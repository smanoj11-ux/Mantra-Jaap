import { useState, useEffect, useCallback, useRef } from 'react';
import type { Mantra } from '../data/mantras';

export interface PracticeSession {
  mantraId: string;
  date: string; // YYYY-MM-DD
  count: number;
  minutes: number;
}

export interface PracticeStats {
  totalCount: number;
  totalMinutes: number;
  streakDays: number;
  lastPracticeDate: string;
  dailyGoalMinutes: number;
  sessions: PracticeSession[];
  favorites: string[];
  history: { date: string; count: number; minutes: number }[];
}

const STORAGE_KEY = 'mantra-chanting-stats-v1';

const defaultStats: PracticeStats = {
  totalCount: 0,
  totalMinutes: 0,
  streakDays: 0,
  lastPracticeDate: '',
  dailyGoalMinutes: 15,
  sessions: [],
  favorites: ['om', 'shiva', 'gayatri'],
  history: [],
};

function loadStats(): PracticeStats {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultStats;
    const parsed = JSON.parse(raw);
    return { ...defaultStats, ...parsed };
  } catch {
    return defaultStats;
  }
}

function saveStats(stats: PracticeStats) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {}
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function calculateStreak(history: { date: string; minutes: number }[]): number {
  if (history.length === 0) return 0;
  const sorted = [...history].sort((a, b) => b.date.localeCompare(a.date));
  let streak = 0;
  const now = new Date();
  for (let i = 0; i < sorted.length; i++) {
    const expected = new Date(now);
    expected.setDate(expected.getDate() - i);
    const expectedStr = expected.toISOString().slice(0, 10);
    if (sorted[i].date === expectedStr) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
}

export function usePractice() {
  const [stats, setStats] = useState<PracticeStats>(() => loadStats());
  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    // Debounced save
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      saveStats(stats);
    }, 300);
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [stats]);

  const recordChant = useCallback((mantra: Mantra, countDelta: number = 1) => {
    setStats((prev) => {
      const d = today();
      const existingSession = prev.sessions.find(
        (s) => s.mantraId === mantra.id && s.date === d
      );
      let sessions: PracticeSession[];
      if (existingSession) {
        sessions = prev.sessions.map((s) =>
          s === existingSession ? { ...s, count: s.count + countDelta } : s
        );
      } else {
        sessions = [...prev.sessions, { mantraId: mantra.id, date: d, count: countDelta, minutes: 0 }];
      }

      const historyEntry = prev.history.find((h) => h.date === d);
      let history = prev.history;
      if (historyEntry) {
        history = prev.history.map((h) =>
          h.date === d ? { ...h, count: h.count + countDelta } : h
        );
      } else {
        history = [...prev.history, { date: d, count: countDelta, minutes: 0 }];
      }

      const newStats: PracticeStats = {
        ...prev,
        totalCount: prev.totalCount + countDelta,
        lastPracticeDate: d,
        sessions,
        history,
      };
      newStats.streakDays = calculateStreak(newStats.history);
      return newStats;
    });
  }, []);

  const recordMinutes = useCallback((minutes: number) => {
    setStats((prev) => {
      const d = today();
      const historyEntry = prev.history.find((h) => h.date === d);
      let history = prev.history;
      if (historyEntry) {
        history = prev.history.map((h) =>
          h.date === d ? { ...h, minutes: h.minutes + minutes } : h
        );
      } else {
        history = [...prev.history, { date: d, count: 0, minutes }];
      }
      const newStats: PracticeStats = {
        ...prev,
        totalMinutes: prev.totalMinutes + minutes,
        lastPracticeDate: d,
        history,
      };
      newStats.streakDays = calculateStreak(newStats.history);
      return newStats;
    });
  }, []);

  const toggleFavorite = useCallback((mantraId: string) => {
    setStats((prev) => {
      const isFav = prev.favorites.includes(mantraId);
      return {
        ...prev,
        favorites: isFav
          ? prev.favorites.filter((f) => f !== mantraId)
          : [...prev.favorites, mantraId],
      };
    });
  }, []);

  const setDailyGoal = useCallback((minutes: number) => {
    setStats((prev) => ({ ...prev, dailyGoalMinutes: minutes }));
  }, []);

  const todayMinutes = stats.history.find((h) => h.date === today())?.minutes || 0;
  const todayCount = stats.history.find((h) => h.date === today())?.count || 0;

  return {
    stats,
    recordChant,
    recordMinutes,
    toggleFavorite,
    setDailyGoal,
    todayMinutes,
    todayCount,
  };
}
