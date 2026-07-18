import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Animated, { SlideInDown, SlideOutDown } from "react-native-reanimated";

import { useColors } from "@/hooks/useColors";
import { usePlayer } from "@/context/PlayerContext";
import { useScanner } from "@/context/ScannerContext";

function formatDuration(ms: number): string {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, "0")}`;
}

export function PlayerBar() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { isPlaying, isLoading, currentUrl, position, duration, pause, resume, stop } = usePlayer();
  const { channels, activeChannelId } = useScanner();
  const activeChannel = channels.find((c) => c.channel === activeChannelId);

  if (!currentUrl && !isLoading) return null;

  // currentUrl for live mode uses /playback/; for historical recordings it also does,
  // but the scanner context's isLive flag tracks the intent.
  const { isLive: scannerIsLive } = useScanner();
  const isLive = scannerIsLive && isPlaying;
  const progress = duration > 0 ? position / duration : 0;
  const bottomPad = Platform.OS === "web" ? 34 + 60 : insets.bottom + 60;

  return (
    <Animated.View
      entering={SlideInDown.duration(250)}
      exiting={SlideOutDown.duration(200)}
      style={[
        styles.bar,
        {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          paddingBottom: bottomPad,
        },
      ]}
    >
      {!isLive && duration > 0 && (
        <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
          <View style={[styles.progressFill, { backgroundColor: colors.primary, width: `${progress * 100}%` }]} />
        </View>
      )}

      <View style={styles.content}>
        <View style={styles.info}>
          <View style={[styles.typeBadge, { backgroundColor: isLive ? colors.live + "22" : colors.primary + "22" }]}>
            <View style={[styles.typeDot, { backgroundColor: isLive ? colors.live : colors.primary }]} />
            <Text style={[styles.typeText, { color: isLive ? colors.live : colors.primary }]}>
              {isLive ? "LIVE" : "RECORDED"}
            </Text>
          </View>
          <Text style={[styles.channelText, { color: colors.foreground }]} numberOfLines={1}>
            {activeChannel?.name || "Unknown Channel"}
          </Text>
          {!isLive && duration > 0 && (
            <Text style={[styles.timeText, { color: colors.mutedForeground }]}>
              {formatDuration(position)} / {formatDuration(duration)}
            </Text>
          )}
        </View>

        <View style={styles.controls}>
          {isLoading ? (
            <ActivityIndicator color={colors.primary} size="small" />
          ) : (
            <TouchableOpacity
              style={[styles.playPauseBtn, { backgroundColor: colors.primary }]}
              onPress={isPlaying ? pause : resume}
              activeOpacity={0.8}
            >
              <Ionicons
                name={isPlaying ? "pause" : "play"}
                size={18}
                color={colors.primaryForeground}
              />
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={stop} style={styles.stopBtn}>
            <Ionicons name="close-circle" size={26} color={colors.mutedForeground} />
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    borderTopWidth: 1,
  },
  progressTrack: { height: 2 },
  progressFill: { height: 2 },
  content: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 4,
    gap: 12,
  },
  info: { flex: 1, gap: 2 },
  typeBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
    gap: 4,
    marginBottom: 2,
  },
  typeDot: { width: 5, height: 5, borderRadius: 2.5 },
  typeText: { fontSize: 9, fontFamily: "Inter_700Bold", letterSpacing: 0.5 },
  channelText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  timeText: { fontSize: 11, fontFamily: "Inter_400Regular" },
  controls: { flexDirection: "row", alignItems: "center", gap: 8 },
  playPauseBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  stopBtn: { padding: 2 },
});
