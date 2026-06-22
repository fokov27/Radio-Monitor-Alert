import { useAudioPlayer, useAudioPlayerStatus, setAudioModeAsync } from "expo-audio";
import React, { createContext, useContext, useEffect, useRef, useState } from "react";

const SCANRAD_BASE = "https://scanrad.io";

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
      allowsRecordingIOS: false,
      interruptionModeIOS: 2,
      playsInSilentModeIOS: true,
      staysActiveInBackground: true,
      interruptionModeAndroid: 2,
      shouldDuckAndroid: true,
      playThroughEarpieceAndroid: false,
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (shouldPlay && player) {
      player.play();
      setShouldPlay(false);
    }
  }, [player, shouldPlay]);

  function playLive(channelId: number) {
    const url = `${SCANRAD_BASE}/c/${channelId}/scanradio.mp3`;
    setCurrentUrl(url);
    setShouldPlay(true);
  }

  function playTimestamp(channelId: number, timestamp: number) {
    const url = `${SCANRAD_BASE}/c/${channelId}/decode?playfrom=${timestamp}`;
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
