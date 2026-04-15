import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Dimensions,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ActionButtons } from "@/components/ActionButtons";
import { BackCard, DogCard } from "@/components/DogCard";
import { MatchModal } from "@/components/MatchModal";
import { ParticleOverlay, type EffectType } from "@/components/ParticleOverlay";
import { SAMPLE_DOGS, useApp, type DogProfile } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");

export default function DiscoverScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { likedIds, dislikedIds, likeDog, dislikeDog, myDog, matches } =
    useApp();

  const [deck, setDeck] = useState<DogProfile[]>([]);
  const [matchModal, setMatchModal] = useState<{
    visible: boolean;
    dog: DogProfile | null;
  }>({ visible: false, dog: null });

  // Particle burst effect
  const burstKeyRef = useRef(0);
  const [burst, setBurst] = useState<{ type: EffectType; key: number } | null>(null);
  const triggerEffect = useCallback((type: EffectType) => {
    burstKeyRef.current += 1;
    setBurst({ type, key: burstKeyRef.current });
  }, []);

  useEffect(() => {
    const filtered = SAMPLE_DOGS.filter(
      (d) => !likedIds.has(d.id) && !dislikedIds.has(d.id)
    );
    setDeck(filtered);
  }, []);

  const handleSwipeRight = useCallback(
    async (dog: DogProfile) => {
      setDeck((prev) => prev.filter((d) => d.id !== dog.id));
      const isMatch = await likeDog(dog);
      if (isMatch) {
        setTimeout(() => setMatchModal({ visible: true, dog }), 300);
      }
    },
    [likeDog]
  );

  const handleSwipeLeft = useCallback(
    (dog: DogProfile) => {
      setDeck((prev) => prev.filter((d) => d.id !== dog.id));
      dislikeDog(dog);
    },
    [dislikeDog]
  );

  const handleSuperLike = useCallback(
    async (dog: DogProfile) => {
      setDeck((prev) => prev.filter((d) => d.id !== dog.id));
      await likeDog(dog);
      setTimeout(() => setMatchModal({ visible: true, dog }), 300);
    },
    [likeDog]
  );

  const handleMessage = () => {
    setMatchModal({ visible: false, dog: null });
    const latestMatch = matches[0];
    if (latestMatch) {
      router.push(`/chat/${latestMatch.id}`);
    } else {
      router.push("/(tabs)/matches");
    }
  };

  // Top of deck = last item in array
  const topDog = deck[deck.length - 1];
  const secondDog = deck[deck.length - 2];

  const cardAreaHeight = SCREEN_HEIGHT * 0.62;
  const paddingTop = insets.top + (Platform.OS === "web" ? 67 : 0) + 8;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          { paddingTop, backgroundColor: colors.background },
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
            <Text
              style={[styles.emptySubtitle, { color: colors.mutedForeground }]}
            >
              Check back soon for new pups in your area
            </Text>
            <TouchableOpacity
              style={[styles.refreshBtn, { backgroundColor: colors.primary }]}
              onPress={() => setDeck([...SAMPLE_DOGS])}
            >
              <Text
                style={[
                  styles.refreshBtnText,
                  { color: colors.primaryForeground },
                ]}
              >
                Refresh
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {/* Static card peeking behind — no gesture handlers */}
            {secondDog && <BackCard dog={secondDog} />}

            {/* Active top card — fresh key forces new instance on every card change */}
            {topDog && (
              <DogCard
                key={topDog.id}
                dog={topDog}
                onSwipeRight={handleSwipeRight}
                onSwipeLeft={handleSwipeLeft}
                onSuperLike={handleSuperLike}
              />
            )}
          </>
        )}
      </View>

      {deck.length > 0 && topDog && (
        <ActionButtons
          onDislike={() => { triggerEffect("leash"); handleSwipeLeft(topDog); }}
          onSuperLike={() => { triggerEffect("bones"); handleSuperLike(topDog); }}
          onLike={() => { triggerEffect("hearts"); handleSwipeRight(topDog); }}
        />
      )}

      {burst && (
        <ParticleOverlay
          key={burst.key}
          effect={burst.type}
          onDone={() => setBurst(null)}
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
