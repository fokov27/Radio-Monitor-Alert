import React from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { useColors } from "@/hooks/useColors";
import { useScanner, Alert as ScanAlert } from "@/context/ScannerContext";
import { usePlayer } from "@/context/PlayerContext";

function timeAgo(ts: number): string {
  const diff = Date.now() / 1000 - ts;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function AlertCard({ item, index }: { item: ScanAlert; index: number }) {
  const colors = useColors();
  const { dismissAlert, saveAlert } = useScanner();
  const { playTimestamp } = usePlayer();

  return (
    <Animated.View entering={FadeInDown.delay(index * 30).duration(200)}>
      <TouchableOpacity
        style={[
          styles.card,
          {
            backgroundColor: colors.card,
            borderColor: item.saved ? colors.border : colors.live + "44",
            borderLeftColor: item.saved ? colors.border : colors.live,
          },
        ]}
        onPress={() => router.push({ pathname: "/alert-detail", params: { id: item.id } })}
        activeOpacity={0.8}
      >
        <View style={styles.cardHeader}>
          <View style={[styles.keywordBadge, { backgroundColor: colors.live + "22" }]}>
            <Ionicons name="alert-circle" size={12} color={colors.live} />
            <Text style={[styles.keywordBadgeText, { color: colors.live }]}>{item.keyword}</Text>
          </View>
          {!item.saved && (
            <View style={[styles.newBadge, { backgroundColor: colors.live }]}>
              <Text style={styles.newBadgeText}>NEW</Text>
            </View>
          )}
        </View>

        <Text style={[styles.channelName, { color: colors.foreground }]}>{item.channelName}</Text>

        {item.transcription ? (
          <Text style={[styles.transcription, { color: colors.mutedForeground }]} numberOfLines={2}>
            "{item.transcription}"
          </Text>
        ) : (
          <Text style={[styles.noTranscription, { color: colors.mutedForeground }]}>
            Tap to transcribe audio
          </Text>
        )}

        <View style={styles.cardFooter}>
          <Text style={[styles.timeAgo, { color: colors.mutedForeground }]}>{timeAgo(item.timestamp)}</Text>
          <View style={styles.cardActions}>
            <TouchableOpacity
              style={[styles.actionBtn, { borderColor: colors.border }]}
              onPress={(e) => {
                e.stopPropagation?.();
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                playTimestamp(item.channelId, item.timestamp);
              }}
            >
              <Ionicons name="play" size={14} color={colors.primary} />
            </TouchableOpacity>
            {!item.saved && (
              <TouchableOpacity
                style={[styles.actionBtn, { borderColor: colors.border }]}
                onPress={(e) => {
                  e.stopPropagation?.();
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                  saveAlert(item.id);
                }}
              >
                <Ionicons name="bookmark-outline" size={14} color={colors.primary} />
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={[styles.actionBtn, { borderColor: colors.destructive + "44" }]}
              onPress={(e) => {
                e.stopPropagation?.();
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                dismissAlert(item.id);
              }}
            >
              <Ionicons name="close" size={14} color={colors.destructive} />
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function AlertsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { alerts } = useScanner();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 8, borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>Keyword Alerts</Text>
        <Text style={[styles.count, { color: colors.mutedForeground }]}>{alerts.length} total</Text>
      </View>

      <FlatList
        data={alerts}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) => <AlertCard item={item} index={index} />}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: 120 + (Platform.OS === "web" ? 34 : insets.bottom) },
        ]}
        ListEmptyComponent={
          <View style={styles.empty}>
            <MaterialCommunityIcons name="bell-off-outline" size={52} color={colors.border} />
            <Text style={[styles.emptyTitle, { color: colors.mutedForeground }]}>No alerts yet</Text>
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              Add keywords in the Watch tab and start scanning to receive alerts
            </Text>
          </View>
        }
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
  },
  count: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  list: {
    padding: 12,
    gap: 10,
  },
  card: {
    borderRadius: 12,
    borderWidth: 1,
    borderLeftWidth: 3,
    padding: 14,
    marginBottom: 8,
    gap: 8,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  keywordBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
    gap: 4,
  },
  keywordBadgeText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
  },
  newBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  newBadgeText: {
    color: "#fff",
    fontSize: 9,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.5,
  },
  channelName: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  transcription: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    fontStyle: "italic",
    lineHeight: 18,
  },
  noTranscription: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    fontStyle: "italic",
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  timeAgo: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  cardActions: {
    flexDirection: "row",
    gap: 6,
  },
  actionBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  empty: {
    alignItems: "center",
    paddingTop: 80,
    paddingHorizontal: 40,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
  },
  emptyText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 20,
  },
});
