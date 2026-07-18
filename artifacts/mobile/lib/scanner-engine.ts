/**
 * Background keyword scanning engine.
 *
 * Polls scanrad.io (via the API proxy) for new transmissions since the last
 * seen timestamp, transcribes each one via OpenRouter, then checks for keyword
 * matches. Fires a push notification alarm on any match.
 *
 * Used both in-app (foreground interval) and from the background fetch task.
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import { transcribeAudio, analyzeKeywordMatch } from "./ai";
import { fireKeywordAlert } from "./notifications";
import type { Alert, Channel, DecodeEntry, Keyword } from "@/context/ScannerContext";
import { SCANRAD_API_BASE } from "./api-base";
const LAST_SEEN_KEY = "scanner_last_seen_ts";

export interface ScanResult {
  alerts: Alert[];
  newLastSeen: number;
}

/** Load the timestamp of the last processed transmission from storage */
export async function getLastSeenTimestamp(): Promise<number> {
  try {
    const v = await AsyncStorage.getItem(LAST_SEEN_KEY);
    if (v) return Number(v);
  } catch {}
  // Default: look back 5 minutes on first run
  return Math.floor(Date.now() / 1000) - 300;
}

export async function saveLastSeenTimestamp(ts: number) {
  await AsyncStorage.setItem(LAST_SEEN_KEY, String(ts));
}

/**
 * Fetch new decode entries for a channel since `afterTs` (unix seconds).
 */
async function fetchNewDecodes(channelId: number, afterTs: number): Promise<DecodeEntry[]> {
  const now = Math.floor(Date.now() / 1000);
  const url = `${SCANRAD_API_BASE}/decodeindex/${encodeURIComponent(channelId)}?after=${afterTs}&before=${now}`;
  try {
    const res = await fetch(url);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

/**
 * Core scan cycle. Runs once per poll tick.
 *
 * Returns any new alerts generated and the updated lastSeen timestamp.
 * Callers are responsible for persisting and dispatching the results.
 */
export async function runScanCycle(opts: {
  channelId: number;
  channelName: string;
  keywords: Keyword[];
  useAiMatching: boolean;
  lastSeenTs: number;
}): Promise<ScanResult> {
  const { channelId, channelName, keywords, useAiMatching, lastSeenTs } = opts;
  const activeKeywords = keywords.filter((k) => k.enabled);

  if (activeKeywords.length === 0) {
    return { alerts: [], newLastSeen: lastSeenTs };
  }

  const entries = await fetchNewDecodes(channelId, lastSeenTs);

  // Track the latest timestamp seen this cycle
  let maxTs = lastSeenTs;
  const newAlerts: Alert[] = [];

  for (const entry of entries) {
    const { decode } = entry;

    // Skip entries we've already processed
    if (decode.time <= lastSeenTs) continue;
    if (decode.time > maxTs) maxTs = decode.time;

    // Build the audio URL for this specific transmission (via CORS proxy)
    const audioUrl = `${SCANRAD_API_BASE}/playback/${channelId}/${decode.time}`;

    // Quick exact-match on any available text fields first (no API call needed)
    const rawText = [
      decode.fromTranslation,
      decode.toTranslation,
      decode.opTranslation,
      decode.argTranslation,
      decode.msg,
      decode.fmt,
    ]
      .filter(Boolean)
      .join(" ");

    let matched = false;
    let matchedKeyword: string | null = null;
    let transcription: string | undefined;

    // 1. Fast exact match on metadata
    for (const kw of activeKeywords) {
      if (rawText.toLowerCase().includes(kw.text.toLowerCase())) {
        matched = true;
        matchedKeyword = kw.text;
        break;
      }
    }

    // 2. If no quick match, try AI transcription + semantic match
    if (!matched) {
      try {
        transcription = await transcribeAudio(audioUrl);
        const result = await analyzeKeywordMatch(
          transcription,
          activeKeywords.map((k) => k.text),
          useAiMatching
        );
        matched = result.matched;
        matchedKeyword = result.matchedKeyword;
      } catch {
        // Skip if transcription fails
        continue;
      }
    }

    if (matched && matchedKeyword) {
      const alertId =
        `alert_${decode.time}_${channelId}_` +
        Math.random().toString(36).substr(2, 6);

      const snippet = transcription
        ? transcription.slice(0, 150)
        : rawText.slice(0, 150);

      const alert: Alert = {
        id: alertId,
        keyword: matchedKeyword,
        timestamp: decode.time,
        channelId,
        channelName,
        audioUrl,
        transcription,
        saved: false,
      };

      newAlerts.push(alert);

      // Fire the notification alarm
      await fireKeywordAlert({
        keyword: matchedKeyword,
        channelName,
        snippet,
        alertId,
      });
    }
  }

  return { alerts: newAlerts, newLastSeen: maxTs };
}
