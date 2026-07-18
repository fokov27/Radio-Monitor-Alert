import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { SCANRAD_API_BASE } from "@/lib/api-base";

export interface Channel {
  channel: number;
  name: string;
  tz: string;
}

export interface Decode {
  fmt: string;
  time: number;
  from: string | null;
  to: string | null;
  op: string | null;
  arg: string | null;
  msg: string | null;
  channel: number;
  fromTranslation: string | null;
  toTranslation: string | null;
  opTranslation: string;
  argTranslation: string;
}

export interface DecodeEntry {
  decode: Decode;
}

export interface Keyword {
  id: string;
  text: string;
  enabled: boolean;
}

export interface Alert {
  id: string;
  keyword: string;
  timestamp: number;
  channelId: number;
  channelName: string;
  audioUrl: string;
  transcription?: string;
  location?: { lat: number; lng: number };
  saved: boolean;
}

export const POLL_INTERVAL_OPTIONS = [
  { label: "10s", value: 10 },
  { label: "30s", value: 30 },
  { label: "1 min", value: 60 },
  { label: "5 min", value: 300 },
  { label: "50 min", value: 3000 },
] as const;

interface ScannerContextValue {
  channels: Channel[];
  activeChannelId: number;
  setActiveChannelId: (id: number) => void;
  decodes: DecodeEntry[];
  decodesLoading: boolean;
  selectedDate: Date;
  setSelectedDate: (d: Date) => void;
  isLive: boolean;
  setIsLive: (v: boolean) => void;
  playingTimestamp: number | null;
  setPlayingTimestamp: (ts: number | null) => void;
  keywords: Keyword[];
  addKeyword: (text: string) => void;
  removeKeyword: (id: string) => void;
  toggleKeyword: (id: string) => void;
  alerts: Alert[];
  addAlert: (a: Alert) => void;
  dismissAlert: (id: string) => void;
  saveAlert: (id: string) => void;
  isScanning: boolean;
  setIsScanning: (v: boolean) => void;
  useAiMatching: boolean;
  setUseAiMatching: (v: boolean) => void;
  silenceThreshold: number;
  setSilenceThreshold: (v: number) => void;
  pollInterval: number;
  setPollInterval: (v: number) => void;
  fetchDecodes: (channelId: number, date: Date) => Promise<void>;
}

const ScannerContext = createContext<ScannerContextValue | null>(null);

export function ScannerProvider({ children }: { children: React.ReactNode }) {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [activeChannelId, setActiveChannelIdState] = useState<number>(86);
  const [decodes, setDecodes] = useState<DecodeEntry[]>([]);
  const [decodesLoading, setDecodesLoading] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [isLive, setIsLive] = useState(true);
  const [playingTimestamp, setPlayingTimestamp] = useState<number | null>(null);
  const [keywords, setKeywords] = useState<Keyword[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [useAiMatching, setUseAiMatching] = useState(true);
  const [silenceThreshold, setSilenceThreshold] = useState(5);
  const [pollInterval, setPollIntervalState] = useState(30);

  useEffect(() => {
    loadPersistedData();
    fetchChannels();
  }, []);

  useEffect(() => {
    if (channels.length > 0) {
      fetchDecodes(activeChannelId, selectedDate);
    }
  }, [activeChannelId, selectedDate, channels.length]);

  // Keep activeChannelName in storage so background task can read it
  useEffect(() => {
    const ch = channels.find((c) => c.channel === activeChannelId);
    if (ch) AsyncStorage.setItem("activeChannelName", ch.name);
  }, [activeChannelId, channels]);

  async function loadPersistedData() {
    try {
      const kw = await AsyncStorage.getItem("keywords");
      if (kw) setKeywords(JSON.parse(kw));
      const al = await AsyncStorage.getItem("alerts");
      if (al) setAlerts(JSON.parse(al));
      const ch = await AsyncStorage.getItem("activeChannelId");
      if (ch) setActiveChannelIdState(Number(ch));
      const ai = await AsyncStorage.getItem("useAiMatching");
      if (ai) setUseAiMatching(JSON.parse(ai));
      const st = await AsyncStorage.getItem("silenceThreshold");
      if (st) setSilenceThreshold(Number(st));
      const pi = await AsyncStorage.getItem("pollInterval");
      if (pi) setPollIntervalState(Number(pi));
    } catch {}
  }

  async function fetchChannels() {
    try {
      const res = await fetch(`${SCANRAD_API_BASE}/channellist`);
      const data: Channel[] = await res.json();
      setChannels(data);
    } catch {}
  }

  async function fetchDecodes(channelId: number, date: Date) {
    setDecodesLoading(true);
    try {
      const d = new Date(date);
      d.setHours(0, 0, 0, 0);
      const after = Math.floor(d.getTime() / 1000);
      d.setHours(23, 59, 59, 999);
      const before = Math.floor(d.getTime() / 1000);
      const url = `${SCANRAD_API_BASE}/decodeindex/${encodeURIComponent(channelId)}?after=${after}&before=${before}`;
      const res = await fetch(url);
      const data: DecodeEntry[] = await res.json();
      setDecodes(Array.isArray(data) ? data : []);
    } catch {
      setDecodes([]);
    } finally {
      setDecodesLoading(false);
    }
  }

  function setActiveChannelId(id: number) {
    setActiveChannelIdState(id);
    AsyncStorage.setItem("activeChannelId", String(id));
  }

  function addKeyword(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    const kw: Keyword = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
      text: trimmed,
      enabled: true,
    };
    const updated = [...keywords, kw];
    setKeywords(updated);
    AsyncStorage.setItem("keywords", JSON.stringify(updated));
  }

  function removeKeyword(id: string) {
    const updated = keywords.filter((k) => k.id !== id);
    setKeywords(updated);
    AsyncStorage.setItem("keywords", JSON.stringify(updated));
  }

  function toggleKeyword(id: string) {
    const updated = keywords.map((k) => (k.id === id ? { ...k, enabled: !k.enabled } : k));
    setKeywords(updated);
    AsyncStorage.setItem("keywords", JSON.stringify(updated));
  }

  function addAlert(a: Alert) {
    setAlerts((prev) => {
      const updated = [a, ...prev].slice(0, 200);
      AsyncStorage.setItem("alerts", JSON.stringify(updated));
      return updated;
    });
  }

  function dismissAlert(id: string) {
    setAlerts((prev) => {
      const updated = prev.filter((a) => a.id !== id);
      AsyncStorage.setItem("alerts", JSON.stringify(updated));
      return updated;
    });
  }

  function saveAlert(id: string) {
    setAlerts((prev) => {
      const updated = prev.map((a) => (a.id === id ? { ...a, saved: true } : a));
      AsyncStorage.setItem("alerts", JSON.stringify(updated));
      return updated;
    });
  }

  const handleSetUseAiMatching = (v: boolean) => {
    setUseAiMatching(v);
    AsyncStorage.setItem("useAiMatching", JSON.stringify(v));
  };

  const handleSetSilenceThreshold = (v: number) => {
    setSilenceThreshold(v);
    AsyncStorage.setItem("silenceThreshold", String(v));
  };

  const handleSetPollInterval = (v: number) => {
    setPollIntervalState(v);
    AsyncStorage.setItem("pollInterval", String(v));
  };

  return (
    <ScannerContext.Provider
      value={{
        channels,
        activeChannelId,
        setActiveChannelId,
        decodes,
        decodesLoading,
        selectedDate,
        setSelectedDate,
        isLive,
        setIsLive,
        playingTimestamp,
        setPlayingTimestamp,
        keywords,
        addKeyword,
        removeKeyword,
        toggleKeyword,
        alerts,
        addAlert,
        dismissAlert,
        saveAlert,
        isScanning,
        setIsScanning,
        useAiMatching,
        setUseAiMatching: handleSetUseAiMatching,
        silenceThreshold,
        setSilenceThreshold: handleSetSilenceThreshold,
        pollInterval,
        setPollInterval: handleSetPollInterval,
        fetchDecodes,
      }}
    >
      {children}
    </ScannerContext.Provider>
  );
}

export function useScanner() {
  const ctx = useContext(ScannerContext);
  if (!ctx) throw new Error("useScanner must be used within ScannerProvider");
  return ctx;
}
