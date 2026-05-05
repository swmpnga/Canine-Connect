import { router } from "expo-router";
import React, { useState } from "react";
import {
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MatchModal } from "@/components/MatchModal";
import { SAMPLE_DOGS, useApp, type DogProfile } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

// Web-only list view — the native map is in explore.native.tsx
export default function ExploreScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { likedIds, dislikedIds, likeDog, dislikeDog, myDog, matches } =
    useApp();

  const [matchModal, setMatchModal] = useState<{
    visible: boolean;
    dog: DogProfile | null;
  }>({ visible: false, dog: null });

  const sorted = [...SAMPLE_DOGS].sort((a, b) => a.distance - b.distance);
  const paddingTop = insets.top + (Platform.OS === "web" ? 67 : 0) + 8;

  const handleMessage = () => {
    setMatchModal({ visible: false, dog: null });
    router.push("/(tabs)/matches");
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop,
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <Text style={[styles.title, { color: colors.primary }]}>
          Explore Nearby
        </Text>
        <View style={[styles.pill, { backgroundColor: colors.secondary }]}>
          <Text style={[styles.pillText, { color: colors.mutedForeground }]}>
            🗺️ Full map available on mobile
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.list,
          { paddingBottom: insets.bottom + 88 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {sorted.map((dog) => {
          const isLiked = likedIds.has(dog.id);
          const isDisliked = dislikedIds.has(dog.id);
          const isMatched = matches.some((m) => m.dog.id === dog.id);
          const alreadyActed = isLiked || isDisliked;

          return (
            <View
              key={dog.id}
              style={[
                styles.card,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  // Fade both liked AND disliked dogs
                  opacity: alreadyActed ? 0.45 : 1,
                },
              ]}
            >
              <Image source={{ uri: dog.imageUri }} style={styles.photo} />
              <View style={styles.info}>
                <Text
                  style={[styles.name, { color: colors.foreground }]}
                  numberOfLines={1}
                >
                  {dog.name}, {dog.age}y
                </Text>
                <Text
                  style={[styles.breed, { color: colors.mutedForeground }]}
                  numberOfLines={1}
                >
                  {dog.breed}
                </Text>
                <Text style={[styles.dist, { color: colors.primary }]}>
                  📍 {dog.distance} mi
                </Text>
              </View>

              {isMatched ? (
                <View
                  style={[styles.chip, { backgroundColor: "#4CAF50" }]}
                >
                  <Text style={styles.chipText}>✓ Match</Text>
                </View>
              ) : isLiked ? (
                <View
                  style={[
                    styles.chip,
                    { backgroundColor: colors.primary + "20" },
                  ]}
                >
                  <Text style={[styles.chipText, { color: colors.primary }]}>
                    ❤️ Liked
                  </Text>
                </View>
              ) : !isDisliked ? (
                <View style={styles.actions}>
                  <TouchableOpacity
                    style={[
                      styles.btn,
                      {
                        backgroundColor: colors.secondary,
                        borderColor: colors.border,
                      },
                    ]}
                    onPress={() => dislikeDog(dog)}
                  >
                    <Text style={{ fontSize: 16 }}>✕</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.btn,
                      { backgroundColor: colors.primary },
                    ]}
                    onPress={async () => {
                      const isMatch = await likeDog(dog);
                      if (isMatch) setMatchModal({ visible: true, dog });
                    }}
                  >
                    <Text style={{ fontSize: 16 }}>❤️</Text>
                  </TouchableOpacity>
                </View>
              ) : null}
            </View>
          );
        })}
      </ScrollView>

      <MatchModal
        visible={matchModal.visible}
        dog={matchModal.dog}
        myDog={myDog}
        onClose={() => setMatchModal({ visible: false, dog: null })}
        onMessage={handleMessage}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
    gap: 8,
  },
  title: { fontSize: 22, fontFamily: "Inter_700Bold" },
  pill: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },
  pillText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  list: { padding: 16, gap: 10 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
  },
  photo: { width: 72, height: 72 },
  info: { flex: 1, paddingHorizontal: 12, paddingVertical: 8, gap: 2 },
  name: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  breed: { fontSize: 12, fontFamily: "Inter_400Regular" },
  dist: { fontSize: 12, fontFamily: "Inter_500Medium", marginTop: 2 },
  actions: { flexDirection: "row", gap: 8, paddingRight: 12 },
  btn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  chip: {
    marginRight: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  chipText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    color: "white",
  },
});
