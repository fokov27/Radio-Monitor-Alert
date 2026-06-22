import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";

import { useColors } from "@/hooks/useColors";
import { useScanner, Channel } from "@/context/ScannerContext";

export default function ChannelPickerScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { channels, activeChannelId, setActiveChannelId } = useScanner();
  const [search, setSearch] = useState("");
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return q ? channels.filter((c) => c.name.toLowerCase().includes(q) || String(c.channel).includes(q)) : channels;
  }, [channels, search]);

  function handleSelect(channel: Channel) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setActiveChannelId(channel.channel);
    router.back();
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-down" size={24} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.foreground }]}>Choose Channel</Text>
        <View style={{ width: 36 }} />
      </View>

      <View style={[styles.searchWrap, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Ionicons name="search" size={18} color={colors.mutedForeground} />
        <TextInput
          style={[styles.searchInput, { color: colors.foreground }]}
          placeholder="Search channels..."
          placeholderTextColor={colors.mutedForeground}
          value={search}
          onChangeText={setSearch}
          autoCapitalize="none"
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch("")}>
            <Ionicons name="close-circle" size={18} color={colors.mutedForeground} />
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.channel)}
        renderItem={({ item }) => {
          const isActive = item.channel === activeChannelId;
          return (
            <TouchableOpacity
              style={[
                styles.channelRow,
                {
                  backgroundColor: isActive ? colors.primary + "18" : "transparent",
                  borderColor: isActive ? colors.primary + "44" : colors.border,
                },
              ]}
              onPress={() => handleSelect(item)}
              activeOpacity={0.7}
            >
              <View style={[styles.channelNum, { backgroundColor: isActive ? colors.primary : colors.muted }]}>
                <Text style={[styles.channelNumText, { color: isActive ? colors.primaryForeground : colors.mutedForeground }]}>
                  {item.channel}
                </Text>
              </View>
              <Text style={[styles.channelName, { color: isActive ? colors.primary : colors.foreground }]}>
                {item.name}
              </Text>
              {isActive && <Ionicons name="checkmark-circle" size={20} color={colors.primary} />}
            </TouchableOpacity>
          );
        }}
        contentContainerStyle={{ padding: 12, paddingBottom: 40 + (Platform.OS === "web" ? 34 : insets.bottom) }}
        showsVerticalScrollIndicator={false}
      />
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
  backBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
  },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    margin: 12,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 11,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  channelRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    marginBottom: 6,
    gap: 12,
  },
  channelNum: {
    width: 40,
    height: 40,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  channelNumText: {
    fontSize: 12,
    fontFamily: "Inter_700Bold",
  },
  channelName: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
});
