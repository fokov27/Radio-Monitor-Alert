import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === "granted") return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === "granted";
}

export function configureNotificationHandler() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

export async function fireKeywordAlert(opts: {
  keyword: string;
  channelName: string;
  snippet: string;
  alertId: string;
}) {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: `Keyword match: "${opts.keyword}"`,
      body: opts.snippet
        ? `${opts.channelName}: "${opts.snippet.slice(0, 120)}"`
        : `Match detected on ${opts.channelName}`,
      sound: true,
      priority: Notifications.AndroidNotificationPriority.MAX,
      vibrate: [0, 250, 250, 250],
      data: { alertId: opts.alertId, keyword: opts.keyword },
      categoryIdentifier: "keyword_alert",
    },
    trigger: null, // fire immediately
  });
}

export async function setBadgeCount(n: number) {
  try {
    await Notifications.setBadgeCountAsync(n);
  } catch {}
}
