import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  FlatList,
  Image,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp, type DogProfile, type Match } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

function MatchAvatar({ dog, style }: { dog: DogProfile; style: object }) {
  const preferred = dog.photos?.[0] ?? dog.imageUri;
  const [uri, setUri] = useState(preferred);
  return (
    <Image
      source={{ uri }}
      onError={() => {
        if (uri !== dog.imageUri) setUri(dog.imageUri);
      }}
      style={style}
    />
  );
}

export default function MatchesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { matches } = useApp();

  const paddingTop = insets.top + (Platform.OS === "web" ? 67 : 0) + 8;

  const renderMatch = ({ item }: { item: Match }) => (
    <TouchableOpacity
      style={[styles.matchItem, { backgroundColor: colors.card, borderColor: colors.border }]}
      onPress={() => router.push(`/chat/${item.id}`)}
      activeOpacity={0.7}
    >
      <View style={[styles.avatarWrapper, { borderColor: colors.primary }]}>
        <MatchAvatar dog={item.dog} style={styles.avatar} />
        {item.unread > 0 && (
          <View style={[styles.unreadBadge, { backgroundColor: colors.primary }]}>
            <Text style={styles.unreadText}>{item.unread}</Text>
          </View>
        )}
      </View>
      <View style={styles.matchInfo}>
        <View style={styles.matchNameRow}>
          <Text style={[styles.matchName, { color: colors.foreground }]}>
            {item.dog.name}
          </Text>
          <Text style={[styles.matchBreed, { color: colors.mutedForeground }]}>
            {item.dog.breed}
          </Text>
        </View>
        <Text
          style={[
            styles.lastMessage,
            {
              color: item.unread > 0 ? colors.foreground : colors.mutedForeground,
              fontFamily: item.unread > 0 ? "Inter_500Medium" : "Inter_400Regular",
            },
          ]}
          numberOfLines={1}
        >
          {item.lastMessage || "Start the conversation!"}
        </Text>
      </View>
      <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop,
            backgroundColor: colors.background,
          },
        ]}
      >
        <Text style={[styles.title, { color: colors.foreground }]}>Matches</Text>
        <Text style={[styles.count, { color: colors.mutedForeground }]}>
          {matches.length} {matches.length === 1 ? "match" : "matches"}
        </Text>
      </View>

      {matches.length === 0 ? (
        <View style={styles.empty}>
          <Feather name="heart" size={48} color={colors.border} />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
            No matches yet
          </Text>
          <Text style={[styles.emptySubtitle, { color: colors.mutedForeground }]}>
            Keep swiping to find your dog's perfect match
          </Text>
          <TouchableOpacity
            style={[styles.discoverBtn, { backgroundColor: colors.primary }]}
            onPress={() => router.push("/(tabs)")}
          >
            <Text style={[styles.discoverBtnText, { color: colors.primaryForeground }]}>
              Discover Dogs
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={matches}
          keyExtractor={(item) => item.id}
          renderItem={renderMatch}
          contentContainerStyle={[
            styles.list,
            {
              paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 80,
            },
          ]}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  title: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    marginBottom: 2,
  },
  count: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  list: {
    paddingHorizontal: 16,
    gap: 8,
  },
  matchItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
  },
  avatarWrapper: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    overflow: "visible",
    position: "relative",
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  unreadBadge: {
    position: "absolute",
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
  },
  unreadText: {
    color: "white",
    fontSize: 10,
    fontFamily: "Inter_700Bold",
  },
  matchInfo: {
    flex: 1,
    gap: 2,
  },
  matchNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  matchName: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  matchBreed: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  lastMessage: {
    fontSize: 13,
    lineHeight: 18,
  },
  empty: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 20,
    fontFamily: "Inter_600SemiBold",
    marginTop: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 20,
  },
  discoverBtn: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
    marginTop: 8,
  },
  discoverBtnText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
});
