import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";

import { useColors } from "@/hooks/useColors";
import { useSubscription } from "@/lib/revenuecat";

const FREE_FEATURES = [
  { icon: "radio", label: "Browse all scanner channels" },
  { icon: "play-circle-outline", label: "Listen live to any channel" },
  { icon: "time-outline", label: "Play back historical recordings" },
];

const PRO_FEATURES = [
  { icon: "search", label: "Keyword Watch with background alerts" },
  { icon: "notifications", label: "Alarm even when app is closed" },
  { icon: "text", label: "AI transcription of transmissions" },
  { icon: "bulb-outline", label: "AI semantic keyword matching" },
  { icon: "map-outline", label: "GPS pin capture on alerts" },
];

function ConfirmModal({
  visible,
  pkg,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  pkg: any;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const colors = useColors();
  const price = pkg?.product?.priceString ?? "$4.99";
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.modalOverlay}>
        <View style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.modalTitle, { color: colors.foreground }]}>Confirm Purchase</Text>
          <Text style={[styles.modalBody, { color: colors.mutedForeground }]}>
            Subscribe to ScanRadar Pro for {price}/month? You can cancel anytime.
          </Text>
          <View style={styles.modalActions}>
            <TouchableOpacity
              style={[styles.modalBtn, { borderColor: colors.border }]}
              onPress={onCancel}
            >
              <Text style={[styles.modalBtnText, { color: colors.mutedForeground }]}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modalBtn, styles.modalBtnPrimary, { backgroundColor: colors.primary }]}
              onPress={onConfirm}
            >
              <Text style={[styles.modalBtnText, { color: colors.primaryForeground }]}>Subscribe</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export default function PaywallScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { offerings, isSubscribed, isLoading, purchase, restore, isPurchasing, isRestoring, enableDevPro, devPro } =
    useSubscription();
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const currentOffering = offerings?.current;
  const pkg = currentOffering?.availablePackages?.[0];
  const priceString = pkg?.product?.priceString ?? "$4.99";

  if (isSubscribed) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="close" size={24} color={colors.foreground} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>Pro Plan</Text>
          <View style={{ width: 36 }} />
        </View>
        <View style={styles.center}>
          <Ionicons name="checkmark-circle" size={64} color={colors.success} />
          <Text style={[styles.subscribedTitle, { color: colors.foreground }]}>You're on Pro</Text>
          <Text style={[styles.subscribedSub, { color: colors.mutedForeground }]}>
            All features are unlocked.
          </Text>
          <TouchableOpacity
            style={[styles.restoreBtn, { borderColor: colors.border }]}
            onPress={() => router.back()}
          >
            <Text style={[styles.restoreBtnText, { color: colors.primary }]}>Back to app</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  async function handlePurchase() {
    if (!pkg) return;
    setError(null);
    try {
      await purchase(pkg);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch (e: any) {
      if (!e?.userCancelled) {
        setError(e?.message ?? "Purchase failed. Please try again.");
      }
    } finally {
      setShowConfirm(false);
    }
  }

  async function handleRestore() {
    setError(null);
    try {
      await restore();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e: any) {
      setError("Could not restore purchases.");
    }
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ConfirmModal
        visible={showConfirm}
        pkg={pkg}
        onConfirm={handlePurchase}
        onCancel={() => setShowConfirm(false)}
      />

      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="close" size={24} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Upgrade to Pro</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: 20,
          gap: 20,
          paddingBottom: 40 + (Platform.OS === "web" ? 34 : insets.bottom),
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero */}
        <View style={styles.hero}>
          <MaterialCommunityIcons name="radio-tower" size={52} color={colors.primary} />
          <Text style={[styles.heroTitle, { color: colors.foreground }]}>ScanRadar Pro</Text>
          <Text style={[styles.heroSub, { color: colors.mutedForeground }]}>
            Real-time keyword alerts, AI transcription, and more
          </Text>
        </View>

        {/* Free vs Pro */}
        <View style={styles.twoCol}>
          {/* Free */}
          <View style={[styles.planCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.planLabel, { color: colors.mutedForeground }]}>FREE</Text>
            <Text style={[styles.planPrice, { color: colors.foreground }]}>$0</Text>
            {FREE_FEATURES.map((f) => (
              <View key={f.label} style={styles.featureRow}>
                <Ionicons name={f.icon as any} size={14} color={colors.success} />
                <Text style={[styles.featureText, { color: colors.mutedForeground }]}>{f.label}</Text>
              </View>
            ))}
          </View>

          {/* Pro */}
          <View
            style={[
              styles.planCard,
              styles.planCardPro,
              { backgroundColor: colors.primary + "18", borderColor: colors.primary },
            ]}
          >
            <View style={[styles.proBadge, { backgroundColor: colors.primary }]}>
              <Text style={styles.proBadgeText}>PRO</Text>
            </View>
            <Text style={[styles.planPrice, { color: colors.primary }]}>
              {isLoading ? "..." : priceString}
              <Text style={[styles.planPricePer, { color: colors.mutedForeground }]}>/mo</Text>
            </Text>
            {[...FREE_FEATURES, ...PRO_FEATURES].map((f) => (
              <View key={f.label} style={styles.featureRow}>
                <Ionicons
                  name={PRO_FEATURES.some((p) => p.label === f.label) ? (f.icon as any) : (f.icon as any)}
                  size={14}
                  color={PRO_FEATURES.some((p) => p.label === f.label) ? colors.primary : colors.success}
                />
                <Text
                  style={[
                    styles.featureText,
                    {
                      color: PRO_FEATURES.some((p) => p.label === f.label)
                        ? colors.foreground
                        : colors.mutedForeground,
                      fontFamily: PRO_FEATURES.some((p) => p.label === f.label)
                        ? "Inter_500Medium"
                        : "Inter_400Regular",
                    },
                  ]}
                >
                  {f.label}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Error */}
        {error && (
          <View style={[styles.errorBox, { backgroundColor: colors.destructive + "22", borderColor: colors.destructive + "44" }]}>
            <Ionicons name="warning-outline" size={16} color={colors.destructive} />
            <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text>
          </View>
        )}

        {/* CTA */}
        <TouchableOpacity
          style={[
            styles.ctaBtn,
            { backgroundColor: colors.primary, opacity: isPurchasing || isLoading ? 0.7 : 1 },
          ]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            setShowConfirm(true);
          }}
          disabled={isPurchasing || isLoading || !pkg}
          activeOpacity={0.85}
        >
          {isPurchasing ? (
            <ActivityIndicator color={colors.primaryForeground} />
          ) : (
            <Text style={[styles.ctaBtnText, { color: colors.primaryForeground }]}>
              {isLoading ? "Loading..." : `Start Pro — ${priceString}/mo`}
            </Text>
          )}
        </TouchableOpacity>

        {/* Restore */}
        <TouchableOpacity style={styles.restoreBtn} onPress={handleRestore} disabled={isRestoring}>
          {isRestoring ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Text style={[styles.restoreBtnText, { color: colors.mutedForeground }]}>
              Restore purchases
            </Text>
          )}
        </TouchableOpacity>

        <Text style={[styles.legal, { color: colors.mutedForeground }]}>
          Subscription auto-renews monthly. Cancel anytime in your App Store / Play Store account settings.
        </Text>

        {/* Dev-mode bypass — only visible in development builds */}
        {__DEV__ && enableDevPro && !devPro && (
          <TouchableOpacity
            style={[styles.devBtn, { borderColor: colors.border }]}
            onPress={async () => {
              await enableDevPro();
              router.back();
            }}
          >
            <Text style={[styles.devBtnText, { color: colors.mutedForeground }]}>
              Dev: Simulate Pro subscription
            </Text>
          </TouchableOpacity>
        )}

        {/* Show a note when offerings can't be loaded (Expo Go / web preview) */}
        {!isLoading && !pkg && !devPro && (
          <View style={[styles.errorBox, { backgroundColor: colors.muted, borderColor: colors.border }]}>
            <Ionicons name="information-circle-outline" size={16} color={colors.mutedForeground} />
            <Text style={[styles.errorText, { color: colors.mutedForeground }]}>
              In-app purchases require the installed app from the App Store or Play Store. Use the dev button above to test Pro features.
            </Text>
          </View>
        )}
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
  backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 24 },
  hero: { alignItems: "center", gap: 8, paddingVertical: 8 },
  heroTitle: { fontSize: 26, fontFamily: "Inter_700Bold" },
  heroSub: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },
  twoCol: { flexDirection: "row", gap: 12 },
  planCard: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  planCardPro: { position: "relative" },
  proBadge: {
    position: "absolute",
    top: -10,
    right: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  proBadgeText: { color: "#fff", fontSize: 10, fontFamily: "Inter_700Bold", letterSpacing: 0.5 },
  planLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 1 },
  planPrice: { fontSize: 24, fontFamily: "Inter_700Bold", marginBottom: 4 },
  planPricePer: { fontSize: 14, fontFamily: "Inter_400Regular" },
  featureRow: { flexDirection: "row", alignItems: "flex-start", gap: 6 },
  featureText: { fontSize: 12, fontFamily: "Inter_400Regular", flex: 1, lineHeight: 17 },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  errorText: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 1 },
  ctaBtn: {
    padding: 16,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  ctaBtnText: { fontSize: 16, fontFamily: "Inter_700Bold" },
  restoreBtn: { alignItems: "center", padding: 8 },
  restoreBtnText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  legal: { fontSize: 11, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 17 },
  subscribedTitle: { fontSize: 22, fontFamily: "Inter_700Bold" },
  subscribedSub: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  devBtn: { alignItems: "center", padding: 10, borderRadius: 8, borderWidth: 1, marginTop: 4 },
  devBtnText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  modalCard: {
    width: "100%",
    borderRadius: 16,
    borderWidth: 1,
    padding: 24,
    gap: 12,
  },
  modalTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  modalBody: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
  modalActions: { flexDirection: "row", gap: 10, marginTop: 4 },
  modalBtn: {
    flex: 1,
    padding: 13,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
  },
  modalBtnPrimary: { borderWidth: 0 },
  modalBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
});
