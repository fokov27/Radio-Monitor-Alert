import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import * as Haptics from "expo-haptics";
import * as Sharing from "expo-sharing";
import { File as FSFile, Paths } from "expo-file-system";

import { useColors } from "@/hooks/useColors";
import { useScanner } from "@/context/ScannerContext";
import { usePlayer } from "@/context/PlayerContext";
import { transcribeAudio } from "@/lib/ai";
import { SCANRAD_API_BASE } from "@/lib/api-base";

export default function AlertDetailScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { alerts, saveAlert, dismissAlert } = useScanner();
  const { playTimestamp, isPlaying } = usePlayer();
  const [transcribing, setTranscribing] = useState(false);
  const [localTranscription, setLocalTranscription] = useState<string | null>(null);
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const alert = alerts.find((a) => a.id === id);

  if (!alert) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { paddingTop: topPad + 12 }]}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={colors.foreground} />
          </TouchableOpacity>
        </View>
        <View style={styles.center}>
          <Text style={[styles.errorText, { color: colors.mutedForeground }]}>Alert not found</Text>
        </View>
      </View>
    );
  }

  const transcription = localTranscription ?? alert.transcription;
  const audioUrl = `${SCANRAD_API_BASE}/playback/${alert.channelId}/${alert.timestamp}`;

  async function handleTranscribe() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setTranscribing(true);
    try {
      const result = await transcribeAudio(audioUrl);
      setLocalTranscription(result);
    } catch (e) {
      setLocalTranscription("Transcription failed. Check your OpenRouter API key.");
    } finally {
      setTranscribing(false);
    }
  }

  async function handleShareText() {
    if (!transcription) return;
    try {
      const file = new FSFile(Paths.cache, `alert_${alert!.id}.txt`);
      const content = `ScanRadar Alert\nKeyword: ${alert!.keyword}\nChannel: ${alert!.channelName}\nTime: ${new Date(alert!.timestamp * 1000).toLocaleString()}\n\nTranscription:\n${transcription}`;
      await file.write(content);
      await Sharing.shareAsync(file.uri, { mimeType: "text/plain" });
    } catch {}
  }

  async function handleOpenMaps() {
    if (!alert?.location) return;
    const { lat, lng } = alert.location;
    const url = Platform.select({
      ios: `maps:0,0?q=${lat},${lng}`,
      android: `geo:${lat},${lng}?q=${lat},${lng}`,
      default: `https://maps.google.com/?q=${lat},${lng}`,
    });
    Linking.openURL(url || `https://maps.google.com/?q=${lat},${lng}`);
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.foreground }]}>Alert Detail</Text>
        <TouchableOpacity
          onPress={() => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            saveAlert(alert.id);
          }}
        >
          <Ionicons
            name={alert.saved ? "bookmark" : "bookmark-outline"}
            size={22}
            color={alert.saved ? colors.primary : colors.foreground}
          />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 + (Platform.OS === "web" ? 34 : insets.bottom) }}
        showsVerticalScrollIndicator={false}
      >
        {/* Info Card */}
        <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.infoRow}>
            <Ionicons name="alert-circle" size={16} color={colors.live} />
            <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>Keyword</Text>
            <Text style={[styles.infoValue, { color: colors.live }]}>{alert.keyword}</Text>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <View style={styles.infoRow}>
            <MaterialCommunityIcons name="radio-tower" size={16} color={colors.primary} />
            <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>Channel</Text>
            <Text style={[styles.infoValue, { color: colors.foreground }]}>{alert.channelName}</Text>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <View style={styles.infoRow}>
            <Ionicons name="time-outline" size={16} color={colors.mutedForeground} />
            <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>Time</Text>
            <Text style={[styles.infoValue, { color: colors.foreground }]}>
              {new Date(alert.timestamp * 1000).toLocaleString()}
            </Text>
          </View>
        </View>

        {/* Playback */}
        <TouchableOpacity
          style={[styles.playBtn, { backgroundColor: colors.primary }]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            playTimestamp(alert.channelId, alert.timestamp);
          }}
          activeOpacity={0.8}
        >
          <Ionicons name={isPlaying ? "pause" : "play"} size={20} color={colors.primaryForeground} />
          <Text style={[styles.playBtnText, { color: colors.primaryForeground }]}>
            {isPlaying ? "Pause" : "Play Recording"}
          </Text>
        </TouchableOpacity>

        {/* Transcription */}
        <View style={[styles.transcriptionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.transcriptionHeader}>
            <Text style={[styles.transcriptionTitle, { color: colors.foreground }]}>Transcription</Text>
            {!transcription && (
              <TouchableOpacity
                style={[styles.transcribeBtn, { backgroundColor: colors.secondary }]}
                onPress={handleTranscribe}
                disabled={transcribing}
              >
                {transcribing ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <MaterialCommunityIcons name="text-recognition" size={16} color={colors.primary} />
                )}
                <Text style={[styles.transcribeBtnText, { color: colors.primary }]}>
                  {transcribing ? "Transcribing..." : "Transcribe"}
                </Text>
              </TouchableOpacity>
            )}
          </View>
          {transcription ? (
            <Text style={[styles.transcriptionText, { color: colors.foreground }]}>{transcription}</Text>
          ) : (
            <Text style={[styles.noTranscription, { color: colors.mutedForeground }]}>
              Tap "Transcribe" to convert audio to text using AI
            </Text>
          )}
        </View>

        {/* Actions */}
        <View style={styles.actionsGrid}>
          {transcription && (
            <TouchableOpacity
              style={[styles.actionCard, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={handleShareText}
              activeOpacity={0.8}
            >
              <Ionicons name="share-outline" size={22} color={colors.primary} />
              <Text style={[styles.actionLabel, { color: colors.foreground }]}>Share Text</Text>
            </TouchableOpacity>
          )}
          {alert.location && (
            <TouchableOpacity
              style={[styles.actionCard, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={handleOpenMaps}
              activeOpacity={0.8}
            >
              <Ionicons name="map-outline" size={22} color={colors.success} />
              <Text style={[styles.actionLabel, { color: colors.foreground }]}>Open Maps</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[styles.actionCard, { backgroundColor: colors.card, borderColor: colors.destructive + "44" }]}
            onPress={() => {
              dismissAlert(alert.id);
              router.back();
            }}
            activeOpacity={0.8}
          >
            <Ionicons name="trash-outline" size={22} color={colors.destructive} />
            <Text style={[styles.actionLabel, { color: colors.destructive }]}>Dismiss</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  backBtn: { padding: 4 },
  title: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  errorText: { fontSize: 16 },
  infoCard: { borderRadius: 12, borderWidth: 1, overflow: "hidden" },
  infoRow: { flexDirection: "row", alignItems: "center", padding: 14, gap: 10 },
  infoLabel: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 1 },
  infoValue: { fontSize: 13, fontFamily: "Inter_500Medium", textAlign: "right", flex: 2 },
  divider: { height: 1 },
  playBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 14,
    borderRadius: 12,
    gap: 8,
  },
  playBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  transcriptionCard: { borderRadius: 12, borderWidth: 1, padding: 14, gap: 12 },
  transcriptionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  transcriptionTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  transcribeBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 5,
  },
  transcribeBtnText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  transcriptionText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 22 },
  noTranscription: { fontSize: 13, fontFamily: "Inter_400Regular", fontStyle: "italic" },
  actionsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  actionCard: {
    flex: 1,
    minWidth: "45%",
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    alignItems: "center",
    gap: 8,
  },
  actionLabel: { fontSize: 13, fontFamily: "Inter_500Medium" },
});
