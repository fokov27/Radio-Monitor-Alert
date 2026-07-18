import { useAudioPlayer, useAudioPlayerStatus, setAudioModeAsync } from "expo-audio";
import React, { createContext, useContext, useEffect, useState } from "react";

import { SCANRAD_API_BASE } from "@/lib/api-base";

interface PlayerContextValue {
  isPlaying: boolean;
  isLoading: boolean;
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

  const player = useAudioPlayer(currentUrl ?? null);
  const status = useAudioPlayerStatus(player);

  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      interruptionMode: "duckOthers",
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (shouldPlay && player) {
      player.play();
      setShouldPlay(false);
    }
  }, [player, shouldPlay]);

  async function playLive(channelId: number) {
    // scanrad.io has no continuous stream — "live" means: play the newest decode.
    // Fetch the latest transmission from the last hour, then play it via /playback/.
    try {
      const now = Math.floor(Date.now() / 1000);
      const oneHourAgo = now - 3600;
      const res = await fetch(
        `${SCANRAD_API_BASE}/decodeindex/${channelId}?after=${oneHourAgo}&before=${now}`
      );
      const decodes = await res.json();
      if (Array.isArray(decodes) && decodes.length > 0) {
        const latestTs: number = decodes[0].decode.time;
        const url = `${SCANRAD_API_BASE}/playback/${channelId}/${latestTs}`;
        setCurrentUrl(url);
        setShouldPlay(true);
      }
    } catch {}
  }

  function playTimestamp(channelId: number, timestamp: number) {
    // Route through the CORS proxy using scanrad.io's real /playback/ endpoint
    const url = `${SCANRAD_API_BASE}/playback/${channelId}/${timestamp}`;
    setCurrentUrl(url);
    setShouldPlay(true);
  }

  function pause() {
    player?.pause();
  }

  function resume() {
    player?.play();
  }

  function stop() {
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
      value={{ isPlaying, isLoading, currentUrl, position, duration, playLive, playTimestamp, pause, resume, stop }}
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
