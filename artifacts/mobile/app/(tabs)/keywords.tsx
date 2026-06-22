import React, { useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Switch,
  Platform,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import Animated, { FadeInRight, FadeOutLeft } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";

import { useColors } from "@/hooks/useColors";
import { useScanner, POLL_INTERVAL_OPTIONS } from "@/context/ScannerContext";
import { useSubscription } from "@/lib/revenuecat";

function ProGate({ children, label }: { children: React.ReactNode; label?: string }) {
  const { isSubscribed } = useSubscription();
  const colors = useColors();

  if (isSubscribed) return <>{children}</>;

  return (
    <View style={[gateStyles.container, { borderColor: colors.border }]}>
      <View style={[gateStyles.overlay, { backgroundColor: colors.background + "cc" }]}>
        <MaterialCommunityIcons name="lock" size={20} color={colors.primary} />
        <Text style={[gateStyles.label, { color: colors.foreground }]}>
          {label ?? "Pro feature"}
        </Text>
        <TouchableOpacity
          style={[gateStyles.btn, { backgroundColor: colors.primary }]}
          onPress={() => router.push("/paywall")}
          activeOpacity={0.8}
        >
          <Text style={[gateStyles.btnText, { color: colors.primaryForeground }]}>Upgrade to Pro</Text>
        </TouchableOpacity>
      </View>
      <View pointerEvents="none" style={gateStyles.blurred}>
        {children}
      </View>
    </View>
  );
}

const gateStyles = StyleSheet.create({
  container: { position: "relative", borderRadius: 12, overflow: "hidden" },
  blurred: { opacity: 0.3 },
  overlay: {
    position: "absolute",
    top: 0, left: 0, right: 0, bottom: 0,
    zIndex: 10,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 16,
  },
  label: { fontSize: 14, fontFamily: "Inter_600SemiBold", textAlign: "center" },
  btn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, marginTop: 4 },
  btnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
});

export default function KeywordsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const {
    keywords, addKeyword, removeKeyword, toggleKeyword,
    isScanning, setIsScanning,
    useAiMatching, setUseAiMatching,
    silenceThreshold, setSilenceThreshold,
    pollInterval, setPollInterval,
  } = useScanner();
  const { isSubscribed } = useSubscription();
  const [input, setInput] = useState("");
  const inputRef = useRef<TextInput>(null);
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  function handleAdd() {
    const trimmed = input.trim();
    if (!trimmed) return;
    addKeyword(trimmed);
    setInput("");
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  function handleToggleScan() {
    if (!isSubscribed) {
      router.push("/paywall");
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsScanning(!isScanning);
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: 120 + (Platform.OS === "web" ? 34 : insets.bottom) }}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 8, borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>Keyword Watch</Text>
        <TouchableOpacity
          style={[
            styles.scanButton,
            { backgroundColor: isScanning ? colors.live : isSubscribed ? colors.primary : colors.secondary },
          ]}
          onPress={handleToggleScan}
          activeOpacity={0.8}
        >
          {!isSubscribed ? (
            <MaterialCommunityIcons name="lock" size={16} color={colors.primary} />
          ) : (
            <MaterialCommunityIcons
              name={isScanning ? "stop-circle" : "play-circle"}
              size={18}
              color="#fff"
            />
          )}
          <Text style={[styles.scanButtonText, { color: isSubscribed ? "#fff" : colors.primary }]}>
            {isSubscribed ? (isScanning ? "STOP" : "SCAN") : "PRO"}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Pro upgrade nudge for free users */}
      {!isSubscribed && (
        <TouchableOpacity
          style={[styles.proBanner, { backgroundColor: colors.primary + "18", borderColor: colors.primary + "44" }]}
          onPress={() => router.push("/paywall")}
          activeOpacity={0.8}
        >
          <MaterialCommunityIcons name="star-circle" size={20} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.proBannerTitle, { color: colors.foreground }]}>Unlock Keyword Watch</Text>
            <Text style={[styles.proBannerSub, { color: colors.mutedForeground }]}>
              Background alerts, AI transcription, GPS capture — from $4.99/mo
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={colors.primary} />
        </TouchableOpacity>
      )}

      {/* Scanning Status Banner */}
      {isScanning && isSubscribed && (
        <View style={[styles.scanBanner, { backgroundColor: colors.live + "22", borderColor: colors.live + "44" }]}>
          <View style={styles.scanPulse}>
            <View style={[styles.pulseOuter, { borderColor: colors.live }]} />
            <View style={[styles.pulseInner, { backgroundColor: colors.live }]} />
          </View>
          <Text style={[styles.scanBannerText, { color: colors.live }]}>
            Scanning {keywords.filter((k) => k.enabled).length} keywords every {
              POLL_INTERVAL_OPTIONS.find(o => o.value === pollInterval)?.label ?? `${pollInterval}s`
            }
          </Text>
        </View>
      )}

      {/* Add Keyword */}
      <View style={[styles.section, { borderBottomColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>ADD KEYWORDS</Text>
        <View style={[styles.inputRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <TextInput
            ref={inputRef}
            style={[styles.input, { color: colors.foreground }]}
            placeholder="e.g. gun, robbery, shooting..."
            placeholderTextColor={colors.mutedForeground}
            value={input}
            onChangeText={setInput}
            onSubmitEditing={handleAdd}
            returnKeyType="done"
            autoCapitalize="none"
          />
          <TouchableOpacity
            style={[styles.addBtn, { backgroundColor: input.trim() ? colors.primary : colors.muted }]}
            onPress={handleAdd}
            disabled={!input.trim()}
          >
            <Ionicons name="add" size={22} color={input.trim() ? colors.primaryForeground : colors.mutedForeground} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Keywords List */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
          WATCH LIST ({keywords.length})
        </Text>
        {keywords.length === 0 ? (
          <View style={[styles.emptyKeywords, { borderColor: colors.border }]}>
            <Ionicons name="search-outline" size={32} color={colors.border} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No keywords yet</Text>
            <Text style={[styles.emptySubText, { color: colors.mutedForeground }]}>
              Add words to watch for in radio transmissions
            </Text>
          </View>
        ) : (
          keywords.map((kw) => (
            <Animated.View
              key={kw.id}
              entering={FadeInRight.duration(200)}
              exiting={FadeOutLeft.duration(150)}
            >
              <View style={[styles.keywordRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={[styles.keywordDot, { backgroundColor: kw.enabled ? colors.primary : colors.border }]} />
                <Text style={[styles.keywordText, { color: kw.enabled ? colors.foreground : colors.mutedForeground }]}>
                  {kw.text}
                </Text>
                <Switch
                  value={kw.enabled}
                  onValueChange={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    toggleKeyword(kw.id);
                  }}
                  trackColor={{ false: colors.border, true: colors.primary + "66" }}
                  thumbColor={kw.enabled ? colors.primary : colors.mutedForeground}
                />
                <TouchableOpacity
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    removeKeyword(kw.id);
                  }}
                  style={styles.deleteBtn}
                >
                  <Ionicons name="trash-outline" size={18} color={colors.destructive} />
                </TouchableOpacity>
              </View>
            </Animated.View>
          ))
        )}
      </View>

      {/* Poll Interval — Pro only */}
      <View style={[styles.section, { borderTopColor: colors.border, borderTopWidth: 1 }]}>
        <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>SCAN FREQUENCY</Text>
        <ProGate label="Set poll interval with Pro">
          <View style={[styles.intervalCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.intervalHeader}>
              <Ionicons name="timer-outline" size={18} color={colors.primary} />
              <Text style={[styles.intervalLabel, { color: colors.foreground }]}>Poll every</Text>
            </View>
            <View style={styles.intervalOptions}>
              {POLL_INTERVAL_OPTIONS.map((opt) => (
                <TouchableOpacity
                  key={opt.value}
                  style={[
                    styles.intervalChip,
                    {
                      backgroundColor: pollInterval === opt.value ? colors.primary : colors.secondary,
                      borderColor: pollInterval === opt.value ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setPollInterval(opt.value);
                  }}
                >
                  <Text
                    style={[
                      styles.intervalChipText,
                      { color: pollInterval === opt.value ? colors.primaryForeground : colors.foreground },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </ProGate>
      </View>

      {/* AI Matching — Pro only */}
      <View style={[styles.section, { borderTopColor: colors.border, borderTopWidth: 1 }]}>
        <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>AI ANALYSIS</Text>
        <ProGate label="AI semantic matching is a Pro feature">
          <View style={[styles.settingRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.settingInfo}>
              <MaterialCommunityIcons name="brain" size={20} color={colors.primary} />
              <View style={styles.settingTexts}>
                <Text style={[styles.settingLabel, { color: colors.foreground }]}>AI Semantic Matching</Text>
                <Text style={[styles.settingSubLabel, { color: colors.mutedForeground }]}>
                  Alert on similar phrases, not just exact words
                </Text>
              </View>
            </View>
            <Switch
              value={useAiMatching}
              onValueChange={(v) => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setUseAiMatching(v);
              }}
              trackColor={{ false: colors.border, true: colors.primary + "66" }}
              thumbColor={useAiMatching ? colors.primary : colors.mutedForeground}
            />
          </View>
        </ProGate>
      </View>

      {/* Silence Threshold */}
      <View style={[styles.section, { borderTopColor: colors.border, borderTopWidth: 1 }]}>
        <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>CAPTURE SETTINGS</Text>
        <View style={[styles.settingRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.settingInfo}>
            <Ionicons name="volume-mute-outline" size={20} color={colors.warning} />
            <View style={styles.settingTexts}>
              <Text style={[styles.settingLabel, { color: colors.foreground }]}>Silence Cutoff</Text>
              <Text style={[styles.settingSubLabel, { color: colors.mutedForeground }]}>
                Stop capture after {silenceThreshold}s of silence
              </Text>
            </View>
          </View>
          <View style={styles.thresholdControl}>
            <TouchableOpacity
              onPress={() => setSilenceThreshold(Math.max(2, silenceThreshold - 1))}
              style={[styles.threshBtn, { borderColor: colors.border }]}
            >
              <Ionicons name="remove" size={16} color={colors.foreground} />
            </TouchableOpacity>
            <Text style={[styles.threshValue, { color: colors.foreground }]}>{silenceThreshold}s</Text>
            <TouchableOpacity
              onPress={() => setSilenceThreshold(Math.min(30, silenceThreshold + 1))}
              style={[styles.threshBtn, { borderColor: colors.border }]}
            >
              <Ionicons name="add" size={16} color={colors.foreground} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </ScrollView>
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
  title: { fontSize: 22, fontFamily: "Inter_700Bold" },
  scanButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  scanButtonText: { fontSize: 13, fontFamily: "Inter_700Bold", letterSpacing: 0.5 },
  proBanner: {
    flexDirection: "row",
    alignItems: "center",
    margin: 12,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  proBannerTitle: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  proBannerSub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
  scanBanner: {
    flexDirection: "row",
    alignItems: "center",
    margin: 12,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    gap: 10,
  },
  scanPulse: { width: 20, height: 20, alignItems: "center", justifyContent: "center" },
  pulseOuter: { position: "absolute", width: 20, height: 20, borderRadius: 10, borderWidth: 2 },
  pulseInner: { width: 8, height: 8, borderRadius: 4 },
  scanBannerText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  section: { padding: 16, gap: 10 },
  sectionTitle: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 1, marginBottom: 4 },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 10,
    borderWidth: 1,
    overflow: "hidden",
  },
  input: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  addBtn: { padding: 12, alignItems: "center", justifyContent: "center" },
  emptyKeywords: {
    alignItems: "center",
    padding: 32,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: "dashed",
    gap: 8,
  },
  emptyText: { fontSize: 15, fontFamily: "Inter_500Medium" },
  emptySubText: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center" },
  keywordRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  keywordDot: { width: 8, height: 8, borderRadius: 4 },
  keywordText: { flex: 1, fontSize: 15, fontFamily: "Inter_500Medium" },
  deleteBtn: { padding: 4 },
  intervalCard: { borderRadius: 10, borderWidth: 1, padding: 14, gap: 12 },
  intervalHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  intervalLabel: { fontSize: 14, fontFamily: "Inter_500Medium" },
  intervalOptions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  intervalChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  intervalChipText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 10,
    borderWidth: 1,
    padding: 14,
  },
  settingInfo: { flexDirection: "row", alignItems: "center", gap: 12, flex: 1 },
  settingTexts: { flex: 1, gap: 2 },
  settingLabel: { fontSize: 14, fontFamily: "Inter_500Medium" },
  settingSubLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  thresholdControl: { flexDirection: "row", alignItems: "center", gap: 8 },
  threshBtn: {
    width: 28, height: 28, borderRadius: 14, borderWidth: 1,
    alignItems: "center", justifyContent: "center",
  },
  threshValue: { fontSize: 15, fontFamily: "Inter_600SemiBold", minWidth: 30, textAlign: "center" },
});
