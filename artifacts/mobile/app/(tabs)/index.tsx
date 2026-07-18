import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialIcons, MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { useColors } from "@/hooks/useColors";
import { useScanner, DecodeEntry } from "@/context/ScannerContext";
import { usePlayer } from "@/context/PlayerContext";
import { PlayerBar } from "@/components/PlayerBar";

function formatTime(ts: number, tz: string): string {
  try {
    return new Date(ts * 1000).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      timeZone: tz || "America/Los_Angeles",
    });
  } catch {
    return new Date(ts * 1000).toLocaleTimeString();
  }
}

function DecodeRow({ item, index, onPress }: { item: DecodeEntry; index: number; onPress: () => void }) {
  const colors = useColors();
  const { decode } = item;
  const label = decode.fromTranslation || decode.from || "Unknown";
  const detail = decode.opTranslation || decode.argTranslation || decode.fmt;

  return (
    <Animated.View entering={FadeInDown.delay(index * 20).duration(200)}>
      <TouchableOpacity
        style={[styles.decodeRow, { backgroundColor: colors.card, borderColor: colors.border }]}
        onPress={onPress}
        activeOpacity={0.7}
      >
        <View style={[styles.fmtBadge, { backgroundColor: decode.fmt === "DTMF" ? colors.warning + "33" : colors.primary + "22" }]}>
          <Text style={[styles.fmtText, { color: decode.fmt === "DTMF" ? colors.warning : colors.primary }]}>
            {decode.fmt}
          </Text>
        </View>
        <View style={styles.decodeContent}>
          <Text style={[styles.decodeFrom, { color: colors.foreground }]} numberOfLines={1}>
            {label}
          </Text>
          {!!detail && (
            <Text style={[styles.decodeDetail, { color: colors.mutedForeground }]} numberOfLines={1}>
              {detail}
            </Text>
          )}
        </View>
        <Text style={[styles.decodeTime, { color: colors.mutedForeground }]}>
          {formatTime(decode.time, decode.channel.toString())}
        </Text>
        <Ionicons name="play-circle-outline" size={20} color={colors.primary} style={{ marginLeft: 6 }} />
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function ScannerScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { channels, activeChannelId, setActiveChannelId, decodes, decodesLoading, selectedDate, setSelectedDate, isLive, setIsLive, fetchDecodes } = useScanner();
  const { playLive, playTimestamp, isPlaying, isLoading, stop, currentUrl } = usePlayer();
  const [refreshing, setRefreshing] = useState(false);

  const activeChannel = channels.find((c) => c.channel === activeChannelId);
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  async function handleLiveToggle() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (isLive && isPlaying) {
      await stop();
      setIsLive(false);
    } else {
      setIsLive(true);
      await playLive(activeChannelId);
    }
  }

  async function handleDecodePress(entry: DecodeEntry) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await playTimestamp(activeChannelId, entry.decode.time);
  }

  async function handleRefresh() {
    setRefreshing(true);
    await fetchDecodes(activeChannelId, selectedDate);
    setRefreshing(false);
  }

  // "Live" = the most recent decode playing via the live toggle
  const isLivePlaying = isPlaying && isLive;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 8, borderBottomColor: colors.border }]}>
        <TouchableOpacity
          style={styles.channelButton}
          onPress={() => router.push("/channel-picker")}
          activeOpacity={0.8}
        >
          <View style={[styles.channelIndicator, { backgroundColor: isLivePlaying ? colors.live : colors.muted }]} />
          <Text style={[styles.channelName, { color: colors.foreground }]} numberOfLines={1}>
            {activeChannel?.name || "Select Channel"}
          </Text>
          <Ionicons name="chevron-down" size={16} color={colors.mutedForeground} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.liveButton, { backgroundColor: isLivePlaying ? colors.live : colors.secondary }]}
          onPress={handleLiveToggle}
          activeOpacity={0.8}
        >
          {isLoading && currentUrl?.includes("scanradio.mp3") ? (
            <ActivityIndicator size="small" color={isLivePlaying ? "#fff" : colors.foreground} />
          ) : (
            <>
              <View style={[styles.liveDot, { backgroundColor: isLivePlaying ? "#fff" : colors.mutedForeground }]} />
              <Text style={[styles.liveText, { color: isLivePlaying ? "#fff" : colors.foreground }]}>
                {isLivePlaying ? "LIVE" : "GO LIVE"}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Date Strip */}
      <View style={[styles.dateStrip, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <TouchableOpacity
          onPress={() => {
            const d = new Date(selectedDate);
            d.setDate(d.getDate() - 1);
            setSelectedDate(d);
          }}
          style={styles.dateArrow}
        >
          <Ionicons name="chevron-back" size={20} color={colors.mutedForeground} />
        </TouchableOpacity>
        <Text style={[styles.dateText, { color: colors.foreground }]}>
          {selectedDate.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
        </Text>
        <TouchableOpacity
          onPress={() => {
            const d = new Date(selectedDate);
            d.setDate(d.getDate() + 1);
            const today = new Date();
            if (d <= today) setSelectedDate(d);
          }}
          style={styles.dateArrow}
        >
          <Ionicons name="chevron-forward" size={20} color={colors.mutedForeground} />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setSelectedDate(new Date())}
          style={[styles.todayBtn, { borderColor: colors.border }]}
        >
          <Text style={[styles.todayText, { color: colors.primary }]}>Today</Text>
        </TouchableOpacity>
      </View>

      {/* Decode List */}
      {decodesLoading && !refreshing ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} size="large" />
          <Text style={[styles.loadingText, { color: colors.mutedForeground }]}>Loading transmissions...</Text>
        </View>
      ) : (
        <FlatList
          data={decodes}
          keyExtractor={(item, i) => `${item.decode.time}-${i}`}
          renderItem={({ item, index }) => (
            <DecodeRow item={item} index={index} onPress={() => handleDecodePress(item)} />
          )}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: 120 + (Platform.OS === "web" ? 34 : insets.bottom) },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <MaterialCommunityIcons name="radio-tower" size={48} color={colors.border} />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No transmissions found</Text>
              <Text style={[styles.emptySubText, { color: colors.mutedForeground }]}>Try a different date or channel</Text>
            </View>
          }
          showsVerticalScrollIndicator={false}
          scrollEnabled={true}
        />
      )}

      <PlayerBar />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 10,
  },
  channelButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  channelIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  channelName: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    flex: 1,
  },
  liveButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    gap: 5,
    minWidth: 80,
    justifyContent: "center",
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  liveText: {
    fontSize: 12,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.5,
  },
  dateStrip: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
  },
  dateArrow: {
    padding: 6,
  },
  dateText: {
    flex: 1,
    textAlign: "center",
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  todayBtn: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginLeft: 4,
  },
  todayText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  list: {
    paddingTop: 8,
  },
  decodeRow: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 12,
    marginVertical: 3,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    gap: 8,
  },
  fmtBadge: {
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
    minWidth: 42,
    alignItems: "center",
  },
  fmtText: {
    fontSize: 10,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.3,
  },
  decodeContent: {
    flex: 1,
  },
  decodeFrom: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  decodeDetail: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    marginTop: 1,
  },
  decodeTime: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  empty: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 80,
    gap: 8,
  },
  emptyText: {
    fontSize: 16,
    fontFamily: "Inter_500Medium",
  },
  emptySubText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
});
