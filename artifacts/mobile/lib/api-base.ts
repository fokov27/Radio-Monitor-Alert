/**
 * Platform-aware API base URL.
 *
 * On web (preview in browser), relative URLs work fine.
 * On native iOS/Android, fetch() requires absolute URLs — we use the
 * EXPO_PUBLIC_DOMAIN env var that the mobile workflow sets.
 */
import { Platform } from "react-native";

const domain =
  process.env.EXPO_PUBLIC_DOMAIN ?? process.env.EXPO_PUBLIC_REPL_ID ?? "";

export const SCANRAD_API_BASE =
  Platform.OS === "web"
    ? "/api/scanrad"
    : `https://${domain}/api/scanrad`;
