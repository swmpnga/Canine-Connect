import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ActionButtons } from "@/components/ActionButtons";
import { DogCard } from "@/components/DogCard";
import { MatchModal } from "@/components/MatchModal";
import {
  SAMPLE_DOGS,
  useApp,
  type DogProfile,
  type Match,
} from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

export default function DiscoverScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { likedIds, dislikedIds, likeDog, dislikeDog, myDog, matches } = useApp();

  const [deck, setDeck] = useState<DogProfile[]>([]);
  const [matchModal, setMatchModal] = useState<{ visible: boolean; dog: DogProfile | null }>({
    visible: false,
    dog: null,
  });
  const [pendingMatch, setPendingMatch] = useState<Match | null>(null);

  useEffect(() => {
    const filtered = SAMPLE_DOGS.filter(
      (d) => !likedIds.has(d.id) && !dislikedIds.has(d.id)
    );
    setDeck(filtered);
  }, []);

  const handleSwipeRight = useCallback(
    async (dog: DogProfile) => {
      const isMatch = await likeDog(dog);
      setDeck((prev) => prev.filter((d) => d.id !== dog.id));
      if (isMatch) {
        setTimeout(() => {
          setMatchModal({ visible: true, dog });
        }, 300);
      }
    },
    [likeDog]
  );

  const handleSwipeLeft = useCallback(
    async (dog: DogProfile) => {
      dislikeDog(dog);
      setDeck((prev) => prev.filter((d) => d.id !== dog.id));
    },
    [dislikeDog]
  );

  const handleSuperLike = useCallback(
    async (dog: DogProfile) => {
      const isMatch = await likeDog(dog);
      setDeck((prev) => prev.filter((d) => d.id !== dog.id));
      setTimeout(() => {
        setMatchModal({ visible: true, dog });
      }, 300);
    },
    [likeDog]
  );

  const topDog = deck[deck.length - 1];
  const secondDog = deck[deck.length - 2];

  const topIndex = deck.length - 1;

  const handleMessage = () => {
    setMatchModal({ visible: false, dog: null });
    const latestMatch = matches[0];
    if (latestMatch) {
      router.push(`/chat/${latestMatch.id}`);
    } else {
      router.push("/(tabs)/matches");
    }
  };

  const cardAreaHeight = SCREEN_HEIGHT * 0.62;

  const paddingTop =
    insets.top + (Platform.OS === "web" ? 67 : 0) + 8;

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
        <Text style={[styles.logo, { color: colors.primary }]}>PawMatch</Text>
        <TouchableOpacity onPress={() => router.push("/(tabs)/profile")}>
          <Feather name="user" size={24} color={colors.foreground} />
        </TouchableOpacity>
      </View>

      <View style={[styles.cardArea, { height: cardAreaHeight }]}>
        {deck.length === 0 ? (
          <View style={[styles.emptyState, { height: cardAreaHeight }]}>
            <Feather name="refresh-cw" size={40} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              No more dogs nearby
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.mutedForeground }]}>
              Check back soon for new pups in your area
            </Text>
            <TouchableOpacity
              style={[styles.refreshBtn, { backgroundColor: colors.primary }]}
              onPress={() => {
                setDeck([...SAMPLE_DOGS]);
              }}
            >
              <Text style={[styles.refreshBtnText, { color: colors.primaryForeground }]}>
                Refresh
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {secondDog && (
              <View
                style={[
                  styles.cardWrapper,
                  styles.behindCard,
                  { height: cardAreaHeight - 20 },
                ]}
              >
                <DogCard
                  dog={secondDog}
                  onSwipeRight={handleSwipeRight}
                  onSwipeLeft={handleSwipeLeft}
                  onSuperLike={handleSuperLike}
                  isTop={false}
                />
              </View>
            )}
            {topDog && (
              <View style={[styles.cardWrapper, { height: cardAreaHeight }]}>
                <DogCard
                  dog={topDog}
                  onSwipeRight={handleSwipeRight}
                  onSwipeLeft={handleSwipeLeft}
                  onSuperLike={handleSuperLike}
                  isTop={true}
                />
              </View>
            )}
          </>
        )}
      </View>

      {deck.length > 0 && topDog && (
        <ActionButtons
          onDislike={() => handleSwipeLeft(topDog)}
          onSuperLike={() => handleSuperLike(topDog)}
          onLike={() => handleSwipeRight(topDog)}
        />
      )}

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
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  logo: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
  },
  cardArea: {
    marginHorizontal: 16,
    position: "relative",
  },
  cardWrapper: {
    position: "absolute",
    width: "100%",
    alignItems: "center",
    justifyContent: "flex-start",
  },
  behindCard: {
    transform: [{ scale: 0.95 }],
    top: 10,
  },
  emptyState: {
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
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
    paddingHorizontal: 32,
  },
  refreshBtn: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
    marginTop: 8,
  },
  refreshBtnText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
});
