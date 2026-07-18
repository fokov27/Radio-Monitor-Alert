import { useAudioPlayer, useAudioPlayerStatus, setAudioModeAsync } from "expo-audio";
import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from "react";

import { SCANRAD_API_BASE } from "@/lib/api-base";

interface PlayerContextValue {
  isPlaying: boolean;
  isLoading: boolean;
  isLive: boolean;
  currentUrl: string | null;
  position: number;
  duration: number;
  playLive: (channelId: number) => void;
  playTimestamp: (channelId: number, timestamp: number) => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const [currentUrl, setCurrentUrl] = useState<string | null>(null);
  const [shouldPlay, setShouldPlay] = useState(false);
  const [isLive, setIsLive] = useState(false);

  // Refs for live polling — not state, to avoid stale closures in setTimeout
  const liveChannelRef = useRef<number | null>(null);
  const liveTimestampRef = useRef<number | null>(null);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const player = useAudioPlayer(currentUrl ?? null);
  const status = useAudioPlayerStatus(player);

  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      interruptionMode: "duckOthers",
    }).catch(() => {});
  }, []);

  // Trigger play when shouldPlay is set and player is ready
  useEffect(() => {
    if (shouldPlay && player) {
      player.play();
      setShouldPlay(false);
    }
  }, [player, shouldPlay]);

  // Auto-advance to next transmission when live and current clip ends
  useEffect(() => {
    if (status?.didJustFinish && liveChannelRef.current !== null) {
      fetchAndPlayNextLive(liveChannelRef.current, liveTimestampRef.current);
    }
  }, [status?.didJustFinish]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    };
  }, []);

  const fetchAndPlayNextLive = useCallback(
    async (channelId: number, afterTimestamp: number | null) => {
      // Clear any pending retry
      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }

      // Bail if we've left live mode since this was scheduled
      if (liveChannelRef.current !== channelId) return;

      const now = Math.floor(Date.now() / 1000);
      const after = afterTimestamp ?? now - 3600;

      try {
        const res = await fetch(
          `${SCANRAD_API_BASE}/decodeindex/${channelId}?after=${after}&before=${now + 60}`
        );
        const decodes = await res.json();

        if (Array.isArray(decodes) && decodes.length > 0) {
          // decodeindex returns newest-first; find the oldest one newer than our last timestamp
          // (i.e. the transmission that immediately follows the one we just played)
          const candidates = afterTimestamp
            ? decodes.filter((d: any) => d.decode.time > afterTimestamp)
            : [decodes[0]];

          const next = candidates.length > 0 ? candidates[candidates.length - 1] : null;

          if (next && liveChannelRef.current === channelId) {
            const ts: number = next.decode.time;
            liveTimestampRef.current = ts;
            const url = `${SCANRAD_API_BASE}/playback/${channelId}/${ts}`;
            setCurrentUrl(url);
            setShouldPlay(true);
            return;
          }
        }
      } catch {}

      // No new decode yet — retry in 5 s if still in live mode
      if (liveChannelRef.current === channelId) {
        retryTimerRef.current = setTimeout(() => {
          fetchAndPlayNextLive(channelId, afterTimestamp);
        }, 5000);
      }
    },
    []
  );

  function playLive(channelId: number) {
    // Cancel any pending live retry for a previous channel
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }

    liveChannelRef.current = channelId;
    liveTimestampRef.current = null;
    setIsLive(true);

    // Start fetching — null afterTimestamp means "newest from last hour"
    fetchAndPlayNextLive(channelId, null);
  }

  function playTimestamp(channelId: number, timestamp: number) {
    // Leaving live mode
    stopLive();
    const url = `${SCANRAD_API_BASE}/playback/${channelId}/${timestamp}`;
    setCurrentUrl(url);
    setShouldPlay(true);
  }

  function stopLive() {
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    liveChannelRef.current = null;
    liveTimestampRef.current = null;
    setIsLive(false);
  }

  function pause() {
    player?.pause();
  }

  function resume() {
    player?.play();
  }

  function stop() {
    stopLive();
    player?.pause();
    setCurrentUrl(null);
    setShouldPlay(false);
  }

  const isPlaying = status?.playing ?? false;
  const isLoading = status?.isBuffering ?? false;
  const position = (status?.currentTime ?? 0) * 1000;
  const duration = (status?.duration ?? 0) * 1000;

  return (
    <PlayerContext.Provider
      value={{
        isPlaying,
        isLoading,
        isLive,
        currentUrl,
        position,
        duration,
        playLive,
        playTimestamp,
        pause,
        resume,
        stop,
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used within PlayerProvider");
  return ctx;
}
