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
import { FilterSheet } from "@/components/FilterSheet";
import { MatchModal } from "@/components/MatchModal";
import { ParticleOverlay, type EffectType } from "@/components/ParticleOverlay";
import {
  DEFAULT_FILTERS,
  SAMPLE_DOGS,
  filterDogs,
  useApp,
  type DogProfile,
} from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");

function isFiltersActive(filters: typeof DEFAULT_FILTERS) {
  return (
    filters.maxDistance !== DEFAULT_FILTERS.maxDistance ||
    filters.minAge !== DEFAULT_FILTERS.minAge ||
    filters.maxAge !== DEFAULT_FILTERS.maxAge ||
    filters.breeds.length > 0
  );
}

export default function DiscoverScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const {
    likedIds,
    dislikedIds,
    likeDog,
    dislikeDog,
    unlikeDog,
    undislikeDog,
    myDog,
    matches,
    filters,
    setFilters,
    userLocation,
  } = useApp();

  const [deck, setDeck] = useState<DogProfile[]>([]);
  const [filtersVisible, setFiltersVisible] = useState(false);
  const [lastSwiped, setLastSwiped] = useState<{
    dog: DogProfile;
    type: "like" | "dislike" | "superlike";
  } | null>(null);
  const [matchModal, setMatchModal] = useState<{
    visible: boolean;
    dog: DogProfile | null;
  }>({ visible: false, dog: null });

  const burstKeyRef = useRef(0);
  const [burst, setBurst] = useState<{ type: EffectType; key: number } | null>(null);
  const triggerEffect = useCallback((type: EffectType) => {
    burstKeyRef.current += 1;
    setBurst({ type, key: burstKeyRef.current });
  }, []);

  // Keep refs so the filter effect can read current liked/disliked without
  // re-running on every swipe (which would reset the deck mid-session).
  const likedIdsRef = useRef(likedIds);
  likedIdsRef.current = likedIds;
  const dislikedIdsRef = useRef(dislikedIds);
  dislikedIdsRef.current = dislikedIds;

  useEffect(() => {
    const filtered = filterDogs(SAMPLE_DOGS, filters, userLocation).filter(
      (d) => !likedIdsRef.current.has(d.id) && !dislikedIdsRef.current.has(d.id)
    );
    setDeck(filtered);
  }, [filters, userLocation]);

  const handleSwipeRight = useCallback(
    async (dog: DogProfile) => {
      setDeck((prev) => prev.filter((d) => d.id !== dog.id));
      setLastSwiped({ dog, type: "like" });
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
      setLastSwiped({ dog, type: "dislike" });
      dislikeDog(dog);
    },
    [dislikeDog]
  );

  const handleSuperLike = useCallback(
    async (dog: DogProfile) => {
      setDeck((prev) => prev.filter((d) => d.id !== dog.id));
      setLastSwiped({ dog, type: "superlike" });
      await likeDog(dog);
      setTimeout(() => setMatchModal({ visible: true, dog }), 300);
    },
    [likeDog]
  );

  const handleUndo = useCallback(async () => {
    if (!lastSwiped) return;
    const { dog, type } = lastSwiped;
    setLastSwiped(null);
    if (type === "dislike") {
      await undislikeDog(dog);
    } else {
      await unlikeDog(dog);
    }
    setDeck((prev) => [...prev, dog]);
  }, [lastSwiped, unlikeDog, undislikeDog]);

  const handleMessage = () => {
    setMatchModal({ visible: false, dog: null });
    const latestMatch = matches[0];
    if (latestMatch) {
      router.push(`/chat/${latestMatch.id}`);
    } else {
      router.push("/(tabs)/matches");
    }
  };

  const topDog = deck[deck.length - 1];
  const secondDog = deck[deck.length - 2];

  const cardAreaHeight = SCREEN_HEIGHT * 0.62;
  const paddingTop = insets.top + (Platform.OS === "web" ? 67 : 0) + 8;

  const filtersActive = isFiltersActive(filters);

  // Determine why the deck is empty
  const allMatchingFilters = filterDogs(SAMPLE_DOGS, filters, userLocation);
  const emptyDueToFilters =
    deck.length === 0 && allMatchingFilters.length === 0 && filtersActive;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          { paddingTop, backgroundColor: colors.background },
        ]}
      >
        <Text style={[styles.logo, { color: colors.primary }]}>PawMatch</Text>

        <View style={styles.headerRight}>
          {/* Filters button with active dot */}
          <TouchableOpacity
            style={[
              styles.filterBtn,
              {
                backgroundColor: filtersActive ? colors.primary : colors.secondary,
                borderColor: filtersActive ? colors.primary : colors.border,
              },
            ]}
            onPress={() => setFiltersVisible(true)}
          >
            <Feather
              name="sliders"
              size={15}
              color={filtersActive ? "white" : colors.foreground}
            />
            <Text
              style={[
                styles.filterBtnText,
                { color: filtersActive ? "white" : colors.foreground },
              ]}
            >
              {filtersActive ? "Filtered" : "Filters"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => router.push("/(tabs)/profile")}>
            <Feather name="user" size={24} color={colors.foreground} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={[styles.cardArea, { height: cardAreaHeight }]}>
        {deck.length === 0 ? (
          <View style={[styles.emptyState, { height: cardAreaHeight }]}>
            {emptyDueToFilters ? (
              <>
                <Feather name="filter" size={40} color={colors.mutedForeground} />
                <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
                  No dogs match your filters
                </Text>
                <Text
                  style={[styles.emptySubtitle, { color: colors.mutedForeground }]}
                >
                  Try widening the distance, age range, or breed selection
                </Text>
                <TouchableOpacity
                  style={[styles.refreshBtn, { backgroundColor: colors.primary }]}
                  onPress={() => setFilters(DEFAULT_FILTERS)}
                >
                  <Text
                    style={[
                      styles.refreshBtnText,
                      { color: colors.primaryForeground },
                    ]}
                  >
                    Reset filters
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.secondaryBtn,
                    { borderColor: colors.border },
                  ]}
                  onPress={() => setFiltersVisible(true)}
                >
                  <Text
                    style={[styles.secondaryBtnText, { color: colors.foreground }]}
                  >
                    Adjust filters
                  </Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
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
                  onPress={() => {
                    const refreshed = filterDogs(
                      SAMPLE_DOGS,
                      filters,
                      userLocation
                    );
                    setDeck(refreshed);
                  }}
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
              </>
            )}
          </View>
        ) : (
          <>
            {secondDog && <BackCard dog={secondDog} />}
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

      {(topDog || lastSwiped) && (
        <ActionButtons
          onDislike={topDog ? () => { triggerEffect("leash"); handleSwipeLeft(topDog); } : undefined}
          onSuperLike={topDog ? () => { triggerEffect("bones"); handleSuperLike(topDog); } : undefined}
          onLike={topDog ? () => { triggerEffect("hearts"); handleSwipeRight(topDog); } : undefined}
          onUndo={lastSwiped ? handleUndo : undefined}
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

      <FilterSheet
        visible={filtersVisible}
        initial={filters}
        onApply={setFilters}
        onClose={() => setFiltersVisible(false)}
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
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  filterBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterBtnText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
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
  secondaryBtn: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
    borderWidth: 1,
  },
  secondaryBtnText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
});
