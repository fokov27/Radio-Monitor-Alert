/**
 * Foreground scanning engine hook.
 *
 * When `isScanning` is true and the user has keywords, polls the active channel
 * on the configured interval, runs the scan cycle, and dispatches any new alerts
 * into ScannerContext. Also requests notification permissions on first start.
 */
import { useEffect, useRef, useCallback } from "react";
import * as BackgroundFetch from "expo-background-fetch";
import * as TaskManager from "expo-task-manager";
import { Platform } from "react-native";

import { useScanner } from "@/context/ScannerContext";
import { runScanCycle, getLastSeenTimestamp, saveLastSeenTimestamp } from "@/lib/scanner-engine";
import { requestNotificationPermissions, configureNotificationHandler } from "@/lib/notifications";
import { setBadgeCount } from "@/lib/notifications";

export const BACKGROUND_SCAN_TASK = "BACKGROUND_KEYWORD_SCAN";

/**
 * Register the background fetch task. Must be called before the app mounts.
 * Safe to call multiple times.
 */
export function registerBackgroundTask() {
  if (Platform.OS === "web") return;

  TaskManager.defineTask(BACKGROUND_SCAN_TASK, async () => {
    try {
      const AsyncStorage = (await import("@react-native-async-storage/async-storage")).default;

      const [channelIdStr, channelName, keywordsRaw, useAiRaw] = await Promise.all([
        AsyncStorage.getItem("activeChannelId"),
        AsyncStorage.getItem("activeChannelName"),
        AsyncStorage.getItem("keywords"),
        AsyncStorage.getItem("useAiMatching"),
      ]);

      const channelId = channelIdStr ? Number(channelIdStr) : 86;
      const keywords = keywordsRaw ? JSON.parse(keywordsRaw) : [];
      const useAiMatching = useAiRaw ? JSON.parse(useAiRaw) : true;
      const lastSeenTs = await getLastSeenTimestamp();

      const { alerts, newLastSeen } = await runScanCycle({
        channelId,
        channelName: channelName || "Channel " + channelId,
        keywords,
        useAiMatching,
        lastSeenTs,
      });

      if (newLastSeen > lastSeenTs) {
        await saveLastSeenTimestamp(newLastSeen);
      }

      if (alerts.length > 0) {
        // Persist alerts to storage for when app opens
        const existingRaw = await AsyncStorage.getItem("alerts");
        const existing = existingRaw ? JSON.parse(existingRaw) : [];
        const updated = [...alerts, ...existing].slice(0, 200); // cap at 200
        await AsyncStorage.setItem("alerts", JSON.stringify(updated));
        await setBadgeCount(alerts.filter((a: any) => !a.saved).length);
      }

      return alerts.length > 0
        ? BackgroundFetch.BackgroundFetchResult.NewData
        : BackgroundFetch.BackgroundFetchResult.NoData;
    } catch {
      return BackgroundFetch.BackgroundFetchResult.Failed;
    }
  });
}

/** Register (or update) the background fetch schedule. */
async function scheduleBackgroundFetch(intervalSeconds: number) {
  if (Platform.OS === "web") return;
  try {
    await BackgroundFetch.registerTaskAsync(BACKGROUND_SCAN_TASK, {
      minimumInterval: Math.max(15, intervalSeconds), // iOS minimum is 15s
      stopOnTerminate: false,
      startOnBoot: true,
    });
  } catch {
    // Task might already be registered
  }
}

async function unscheduleBackgroundFetch() {
  if (Platform.OS === "web") return;
  try {
    await BackgroundFetch.unregisterTaskAsync(BACKGROUND_SCAN_TASK);
  } catch {}
}

export function useScannerEngine() {
  const {
    isScanning,
    activeChannelId,
    channels,
    keywords,
    useAiMatching,
    pollInterval,
    addAlert,
    alerts,
  } = useScanner();

  const activeChannel = channels.find((c) => c.channel === activeChannelId);
  const lastSeenRef = useRef<number>(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const runningRef = useRef(false);

  const runCycle = useCallback(async () => {
    if (runningRef.current) return; // prevent overlap
    runningRef.current = true;
    try {
      const lastSeen = lastSeenRef.current || (await getLastSeenTimestamp());
      const { alerts: newAlerts, newLastSeen } = await runScanCycle({
        channelId: activeChannelId,
        channelName: activeChannel?.name || "Channel " + activeChannelId,
        keywords,
        useAiMatching,
        lastSeenTs: lastSeen,
      });

      if (newLastSeen > lastSeen) {
        lastSeenRef.current = newLastSeen;
        await saveLastSeenTimestamp(newLastSeen);
      }

      for (const alert of newAlerts) {
        addAlert(alert);
      }

      // Update badge
      const unread = alerts.filter((a) => !a.saved).length + newAlerts.length;
      await setBadgeCount(unread);
    } finally {
      runningRef.current = false;
    }
  }, [activeChannelId, activeChannel, keywords, useAiMatching, addAlert, alerts]);

  useEffect(() => {
    if (!isScanning) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      unscheduleBackgroundFetch();
      return;
    }

    const activeKw = keywords.filter((k) => k.enabled);
    if (activeKw.length === 0) return;

    // Request permissions and start
    (async () => {
      await requestNotificationPermissions();
      configureNotificationHandler();

      // Reset last-seen so we start from now
      const now = Math.floor(Date.now() / 1000);
      lastSeenRef.current = now;
      await saveLastSeenTimestamp(now);

      // Start foreground interval
      timerRef.current = setInterval(runCycle, pollInterval * 1000);

      // Also register background fetch
      await scheduleBackgroundFetch(pollInterval);
    })();

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isScanning, pollInterval, keywords, activeChannelId]);

  // Re-create interval when pollInterval changes while scanning
  useEffect(() => {
    if (!isScanning || !timerRef.current) return;
    clearInterval(timerRef.current);
    timerRef.current = setInterval(runCycle, pollInterval * 1000);
    scheduleBackgroundFetch(pollInterval);
  }, [pollInterval]);
}
