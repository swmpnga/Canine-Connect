import { router } from "expo-router";
import React, { useMemo, useState } from "react";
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
import { ActiveFilterPills } from "@/components/ActiveFilterPills";
import { FilterSheet } from "@/components/FilterSheet";
import { MatchModal } from "@/components/MatchModal";
import {
  DEFAULT_FILTERS,
  SAMPLE_DOGS,
  filterDogs,
  useApp,
  type DogProfile,
} from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import { formatMiles, getDogDistance } from "@/lib/geo";

// Web-only list view — the native map is in explore.native.tsx
export default function ExploreScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const {
    likedIds,
    dislikedIds,
    likeDog,
    dislikeDog,
    myDog,
    matches,
    filters,
    setFilters,
    userLocation,
    locationPermission,
    refreshLocation,
  } = useApp();

  const [matchModal, setMatchModal] = useState<{
    visible: boolean;
    dog: DogProfile | null;
  }>({ visible: false, dog: null });
  const [filterOpen, setFilterOpen] = useState(false);

  const visibleDogs = useMemo(
    () => filterDogs(SAMPLE_DOGS, filters, userLocation),
    [filters, userLocation]
  );
  const sorted = useMemo(
    () =>
      [...visibleDogs].sort(
        (a, b) =>
          getDogDistance(a, userLocation) - getDogDistance(b, userLocation)
      ),
    [visibleDogs, userLocation]
  );
  const filtersActive =
    filters.maxDistance !== DEFAULT_FILTERS.maxDistance ||
    filters.minAge !== DEFAULT_FILTERS.minAge ||
    filters.maxAge !== DEFAULT_FILTERS.maxAge ||
    filters.breeds.length > 0;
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
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: colors.primary }]}>
            Explore Nearby
          </Text>
          <TouchableOpacity
            onPress={() => setFilterOpen(true)}
            style={[
              styles.filterBtn,
              {
                backgroundColor: filtersActive ? colors.primary : colors.secondary,
              },
            ]}
            activeOpacity={0.85}
          >
            <Text
              style={[
                styles.filterBtnText,
                { color: filtersActive ? "white" : colors.primary },
              ]}
            >
              ⚙ Filters
            </Text>
          </TouchableOpacity>
        </View>
        <View style={[styles.pill, { backgroundColor: colors.secondary }]}>
          <Text style={[styles.pillText, { color: colors.mutedForeground }]}>
            🐾 {filtersActive
              ? `${visibleDogs.length} of ${SAMPLE_DOGS.length} dogs`
              : `${SAMPLE_DOGS.length} dogs nearby`}
            {"  ·  🗺️ Full map on mobile"}
          </Text>
        </View>
        {filtersActive && (
          <ActiveFilterPills
            filters={filters}
            setFilters={setFilters}
            style={styles.activePills}
          />
        )}
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.list,
          { paddingBottom: insets.bottom + 88 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {locationPermission === "denied" && (
          <View
            style={[
              styles.locBanner,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
            ]}
          >
            <Text
              style={[styles.locBannerTitle, { color: colors.foreground }]}
            >
              📍 Location is off
            </Text>
            <Text
              style={[
                styles.locBannerBody,
                { color: colors.mutedForeground },
              ]}
            >
              Distances are estimated from a default area. Enable location to
              see real proximity.
            </Text>
            <TouchableOpacity
              style={[
                styles.locBannerBtn,
                { backgroundColor: colors.primary },
              ]}
              onPress={() => refreshLocation()}
            >
              <Text style={styles.locBannerBtnText}>Enable location</Text>
            </TouchableOpacity>
          </View>
        )}
        {sorted.length === 0 && (
          <View style={styles.empty}>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              No dogs match your filters
            </Text>
            <Text
              style={[styles.emptyBody, { color: colors.mutedForeground }]}
            >
              Try widening the distance or clearing breeds.
            </Text>
            <TouchableOpacity
              style={[
                styles.emptyBtn,
                { backgroundColor: colors.primary },
              ]}
              onPress={() => setFilters(DEFAULT_FILTERS)}
            >
              <Text style={styles.emptyBtnText}>Reset filters</Text>
            </TouchableOpacity>
          </View>
        )}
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
                  📍 {formatMiles(getDogDistance(dog, userLocation))} mi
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

      <FilterSheet
        visible={filterOpen}
        initial={filters}
        onApply={(f) => setFilters(f)}
        onClose={() => setFilterOpen(false)}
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
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  title: { fontSize: 22, fontFamily: "Inter_700Bold" },
  filterBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  filterBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  empty: {
    alignItems: "center",
    paddingVertical: 48,
    paddingHorizontal: 24,
    gap: 8,
  },
  emptyTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  emptyBody: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
  emptyBtn: {
    marginTop: 12,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 22,
  },
  emptyBtnText: {
    color: "white",
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  pill: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },
  activePills: {
    marginHorizontal: -20,
    marginTop: 4,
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
  locBanner: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 6,
    marginBottom: 4,
  },
  locBannerTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  locBannerBody: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    lineHeight: 17,
  },
  locBannerBtn: {
    alignSelf: "flex-start",
    marginTop: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
  },
  locBannerBtnText: {
    color: "white",
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
});
