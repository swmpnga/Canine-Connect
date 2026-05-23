import { router } from "expo-router";
import * as Linking from "expo-linking";
import MapView, {
  Circle,
  Marker,
  type MarkerPressEvent,
} from "react-native-maps";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { DogProfileSheet } from "@/components/DogProfileSheet";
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
import {
  FALLBACK_CENTER,
  formatMiles,
  getDogCoords,
  getDogDistance,
} from "@/lib/geo";

const MILES_TO_METERS = 1609.34;

// ─── Dog Peek Card ────────────────────────────────────────────────────────────
interface PeekCardProps {
  dog: DogProfile;
  distance: number;
  isLiked: boolean;
  isDisliked: boolean;
  isMatched: boolean;
  onDismiss: () => void;
  onLike: () => void;
  onPass: () => void;
  onViewProfile: () => void;
}

function DogPeekCard({
  dog,
  distance,
  isLiked,
  isDisliked,
  isMatched,
  onDismiss,
  onLike,
  onPass,
  onViewProfile,
}: PeekCardProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const slideY = useRef(new Animated.Value(320)).current;

  useEffect(() => {
    Animated.spring(slideY, {
      toValue: 0,
      tension: 65,
      friction: 11,
      useNativeDriver: true,
    }).start();
  }, []);

  const dismiss = () => {
    Animated.timing(slideY, {
      toValue: 320,
      duration: 220,
      useNativeDriver: true,
    }).start(onDismiss);
  };

  const acted = isLiked || isDisliked || isMatched;

  return (
    <Animated.View
      style={[
        styles.peek,
        {
          backgroundColor: colors.card,
          paddingBottom: insets.bottom + 8,
          transform: [{ translateY: slideY }],
        },
      ]}
    >
      <TouchableOpacity
        style={styles.peekHandleArea}
        onPress={dismiss}
        activeOpacity={0.7}
      >
        <View style={[styles.peekHandle, { backgroundColor: colors.border }]} />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.peekRow}
        onPress={onViewProfile}
        activeOpacity={0.85}
      >
        <Image source={{ uri: dog.imageUri }} style={styles.peekPhoto} />
        <View style={styles.peekMeta}>
          <Text style={[styles.peekName, { color: colors.foreground }]}>
            {dog.name},{" "}
            <Text style={[styles.peekAge, { color: colors.mutedForeground }]}>
              {dog.age}y
            </Text>
          </Text>
          <Text style={[styles.peekBreed, { color: colors.mutedForeground }]}>
            {dog.breed}
          </Text>
          <Text style={[styles.peekDist, { color: colors.primary }]}>
            📍 {formatMiles(distance)} mi away
          </Text>
          <Text
            style={[styles.peekBio, { color: colors.foreground }]}
            numberOfLines={2}
          >
            {dog.bio}
          </Text>
          <Text style={[styles.peekViewProfile, { color: colors.primary }]}>
            View full profile  ›
          </Text>
        </View>
      </TouchableOpacity>

      {isMatched ? (
        <View
          style={[
            styles.statusBanner,
            { backgroundColor: "#4CAF5015", borderColor: "#4CAF5050" },
          ]}
        >
          <Text style={[styles.statusText, { color: "#4CAF50" }]}>
            🐾 You matched with {dog.name}!
          </Text>
        </View>
      ) : isLiked ? (
        <View
          style={[
            styles.statusBanner,
            {
              backgroundColor: colors.primary + "12",
              borderColor: colors.primary + "40",
            },
          ]}
        >
          <Text style={[styles.statusText, { color: colors.primary }]}>
            ❤️ Liked — waiting for a match
          </Text>
        </View>
      ) : isDisliked ? (
        <View
          style={[
            styles.statusBanner,
            { backgroundColor: colors.border, borderColor: colors.border },
          ]}
        >
          <Text
            style={[styles.statusText, { color: colors.mutedForeground }]}
          >
            Passed on this pup
          </Text>
        </View>
      ) : null}

      {!acted && (
        <View style={styles.peekActions}>
          <TouchableOpacity
            style={[
              styles.peekBtn,
              {
                backgroundColor: colors.card,
                borderWidth: 1,
                borderColor: colors.border,
              },
            ]}
            onPress={onPass}
          >
            <Text
              style={[styles.peekBtnText, { color: colors.mutedForeground }]}
            >
              ✕  Pass
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.peekBtn, { backgroundColor: colors.primary }]}
            onPress={onLike}
          >
            <Text style={[styles.peekBtnText, { color: "white" }]}>
              ❤️  Like
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </Animated.View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────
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

  const center = userLocation ?? FALLBACK_CENTER;
  const locationReady = locationPermission !== "undetermined";
  const [selectedDog, setSelectedDog] = useState<DogProfile | null>(null);
  const [profileDog, setProfileDog] = useState<DogProfile | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [matchModal, setMatchModal] = useState<{
    visible: boolean;
    dog: DogProfile | null;
  }>({ visible: false, dog: null });

  const visibleDogs = useMemo(
    () => filterDogs(SAMPLE_DOGS, filters, userLocation),
    [filters, userLocation]
  );
  const visibleIds = useMemo(
    () => new Set(visibleDogs.map((d) => d.id)),
    [visibleDogs]
  );
  const filtersActive =
    filters.maxDistance !== DEFAULT_FILTERS.maxDistance ||
    filters.minAge !== DEFAULT_FILTERS.minAge ||
    filters.maxAge !== DEFAULT_FILTERS.maxAge ||
    filters.breeds.length > 0;

  const maxRadius = Math.min(
    filters.maxDistance,
    Math.max(...SAMPLE_DOGS.map((d) => getDogDistance(d, userLocation)))
  );

  const selectedDistance = selectedDog
    ? getDogDistance(selectedDog, userLocation)
    : 0;
  const profileDistance = profileDog
    ? getDogDistance(profileDog, userLocation)
    : 0;

  const handleLike = useCallback(
    async (dog: DogProfile) => {
      const isMatch = await likeDog(dog);
      setSelectedDog(null);
      setProfileDog(null);
      if (isMatch) {
        setTimeout(() => setMatchModal({ visible: true, dog }), 350);
      }
    },
    [likeDog]
  );

  const handlePass = useCallback(
    (dog: DogProfile) => {
      dislikeDog(dog);
      setSelectedDog(null);
      setProfileDog(null);
    },
    [dislikeDog]
  );

  const handleMessage = () => {
    setMatchModal({ visible: false, dog: null });
    const latest = matches[0];
    if (latest) router.push(`/chat/${latest.id}`);
    else router.push("/(tabs)/matches");
  };

  return (
    <View style={styles.container}>
      <MapView
        style={StyleSheet.absoluteFill}
        initialRegion={{
          ...FALLBACK_CENTER,
          latitudeDelta: 0.14,
          longitudeDelta: 0.14,
        }}
        region={
          locationReady
            ? { ...center, latitudeDelta: 0.14, longitudeDelta: 0.14 }
            : undefined
        }
        onPress={() => setSelectedDog(null)}
        showsUserLocation
        showsMyLocationButton={false}
      >
        {/* Coral search-radius ring */}
        <Circle
          center={center}
          radius={maxRadius * MILES_TO_METERS * 1.15}
          strokeColor={colors.primary + "55"}
          fillColor={colors.primary + "08"}
          strokeWidth={1.5}
        />

        {/* Dog pins */}
        {locationReady &&
          visibleDogs.map((dog) => {
            const coords = getDogCoords(center, dog);
            const isLiked = likedIds.has(dog.id);
            const isDisliked = dislikedIds.has(dog.id);
            const isMatched = matches.some((m) => m.dog.id === dog.id);
            const isSelected = selectedDog?.id === dog.id;
            const alreadyActed = isLiked || isDisliked;

            const ringColor = isMatched
              ? "#4CAF50"
              : isLiked
              ? colors.primary
              : isSelected
              ? colors.primary
              : "#ddd";

            return (
              <Marker
                key={dog.id}
                coordinate={coords}
                anchor={{ x: 0.5, y: 1 }}
                onPress={(e: MarkerPressEvent) => {
                  e.stopPropagation();
                  setSelectedDog(dog);
                }}
                tracksViewChanges={false}
              >
                <View
                  style={[
                    styles.pin,
                    {
                      // Fade both liked AND disliked dogs to signal already acted
                      opacity: alreadyActed ? 0.4 : 1,
                      borderColor: ringColor,
                      shadowColor: ringColor,
                    },
                  ]}
                >
                  <Image
                    source={{ uri: dog.imageUri }}
                    style={styles.pinImage}
                  />
                  {/* Status badge on pin */}
                  {(isMatched || isLiked) && (
                    <View
                      style={[
                        styles.pinBadge,
                        {
                          backgroundColor: isMatched
                            ? "#4CAF50"
                            : colors.primary,
                        },
                      ]}
                    >
                      <Text style={styles.pinBadgeIcon}>
                        {isMatched ? "✓" : "♥"}
                      </Text>
                    </View>
                  )}
                  <View
                    style={[styles.pinTail, { borderTopColor: ringColor }]}
                  />
                </View>
              </Marker>
            );
          })}
      </MapView>

      {/* Floating header pill */}
      <View
        style={[styles.mapHeader, { paddingTop: insets.top + 8 }]}
        pointerEvents="box-none"
      >
        <View style={[styles.mapHeaderPill, { backgroundColor: colors.card }]}>
          <Text style={[styles.headerTitle, { color: colors.primary }]}>
            Explore
          </Text>
          <Text
            style={[styles.headerSubtitle, { color: colors.mutedForeground }]}
          >
            🐾  {filtersActive
              ? `${visibleDogs.length} of ${SAMPLE_DOGS.length} dogs`
              : `${SAMPLE_DOGS.length} dogs nearby`}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => setFilterOpen(true)}
          style={[
            styles.filterBtn,
            {
              backgroundColor: filtersActive ? colors.primary : colors.card,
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
            {filtersActive
              ? `Filters · ${
                  (filters.maxDistance !== DEFAULT_FILTERS.maxDistance ? 1 : 0) +
                  (filters.minAge !== DEFAULT_FILTERS.minAge ||
                  filters.maxAge !== DEFAULT_FILTERS.maxAge
                    ? 1
                    : 0) +
                  (filters.breeds.length > 0 ? 1 : 0)
                }`
              : "Filters"}
          </Text>
        </TouchableOpacity>
      </View>

      {filtersActive && (
        <View
          style={[styles.pillsRow, { top: insets.top + 64 }]}
          pointerEvents="box-none"
        >
          <ActiveFilterPills filters={filters} setFilters={setFilters} />
        </View>
      )}

      {/* Empty state when no dogs match filters */}
      {filtersActive && visibleDogs.length === 0 && (
        <View
          pointerEvents="box-none"
          style={[styles.emptyMap, { paddingTop: insets.top + 80 }]}
        >
          <View style={[styles.emptyCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              No dogs match your filters
            </Text>
            <Text
              style={[styles.emptyBody, { color: colors.mutedForeground }]}
            >
              Try widening the distance or clearing breeds.
            </Text>
            <TouchableOpacity
              style={[styles.emptyBtn, { backgroundColor: colors.primary }]}
              onPress={() => setFilters(DEFAULT_FILTERS)}
            >
              <Text style={styles.emptyBtnText}>Reset filters</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Location permission banner */}
      {locationPermission === "denied" && (
        <View
          pointerEvents="box-none"
          style={[
            styles.locBannerWrap,
            { bottom: insets.bottom + 16 },
          ]}
        >
          <View
            style={[
              styles.locBanner,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.locBannerTitle, { color: colors.foreground }]}>
              📍 Location is off
            </Text>
            <Text
              style={[styles.locBannerBody, { color: colors.mutedForeground }]}
            >
              Showing dogs around a default area. Enable location to see real
              distances and dogs near you.
            </Text>
            <View style={styles.locBannerActions}>
              <TouchableOpacity
                style={[
                  styles.locBannerBtn,
                  {
                    backgroundColor: colors.secondary,
                    borderColor: colors.border,
                  },
                ]}
                onPress={() => refreshLocation()}
              >
                <Text
                  style={[styles.locBannerBtnText, { color: colors.primary }]}
                >
                  Try again
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.locBannerBtn,
                  { backgroundColor: colors.primary },
                ]}
                onPress={() => Linking.openSettings()}
              >
                <Text style={[styles.locBannerBtnText, { color: "white" }]}>
                  Open settings
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* Peek card */}
      {selectedDog && visibleIds.has(selectedDog.id) && (
        <DogPeekCard
          key={selectedDog.id}
          dog={selectedDog}
          distance={selectedDistance}
          isLiked={likedIds.has(selectedDog.id)}
          isDisliked={dislikedIds.has(selectedDog.id)}
          isMatched={matches.some((m) => m.dog.id === selectedDog.id)}
          onDismiss={() => setSelectedDog(null)}
          onLike={() => handleLike(selectedDog)}
          onPass={() => handlePass(selectedDog)}
          onViewProfile={() => setProfileDog(selectedDog)}
        />
      )}

      {/* Full profile sheet */}
      <DogProfileSheet
        dog={profileDog}
        distance={profileDistance}
        isLiked={profileDog ? likedIds.has(profileDog.id) : false}
        isDisliked={profileDog ? dislikedIds.has(profileDog.id) : false}
        isMatched={
          profileDog ? matches.some((m) => m.dog.id === profileDog.id) : false
        }
        onClose={() => setProfileDog(null)}
        onLike={() => profileDog && handleLike(profileDog)}
        onPass={() => profileDog && handlePass(profileDog)}
      />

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
        onApply={(f) => {
          setFilters(f);
          setSelectedDog(null);
        }}
        onClose={() => setFilterOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  mapHeader: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 12,
  },
  mapHeaderPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 30,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  filterBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 30,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  filterBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  emptyMap: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  pillsRow: {
    position: "absolute",
    left: 0,
    right: 0,
  },
  emptyCard: {
    paddingHorizontal: 22,
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: "center",
    gap: 6,
    maxWidth: 320,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 4,
  },
  emptyTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  emptyBody: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
  emptyBtn: {
    marginTop: 10,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 18,
  },
  emptyBtnText: {
    color: "white",
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  locBannerWrap: {
    position: "absolute",
    left: 12,
    right: 12,
    alignItems: "center",
  },
  locBanner: {
    width: "100%",
    maxWidth: 380,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 4,
  },
  locBannerTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  locBannerBody: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    lineHeight: 17,
  },
  locBannerActions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 8,
  },
  locBannerBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 18,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "transparent",
  },
  locBannerBtnText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  headerTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  headerSubtitle: { fontSize: 13, fontFamily: "Inter_400Regular" },

  pin: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 3,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
    alignItems: "center",
  },
  pinImage: { width: 46, height: 46, borderRadius: 23 },
  pinBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    width: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: "center",
    alignItems: "center",
  },
  pinBadgeIcon: { fontSize: 9, color: "white", fontFamily: "Inter_700Bold" },
  pinTail: {
    position: "absolute",
    bottom: -8,
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 8,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
  },

  peek: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 12,
  },
  peekHandleArea: {
    alignItems: "center",
    paddingTop: 10,
    paddingBottom: 4,
  },
  peekHandle: { width: 36, height: 4, borderRadius: 2 },
  peekRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingHorizontal: 20,
    paddingTop: 8,
    gap: 14,
  },
  peekPhoto: { width: 80, height: 80, borderRadius: 12 },
  peekMeta: { flex: 1, gap: 2 },
  peekName: { fontSize: 20, fontFamily: "Inter_700Bold" },
  peekAge: { fontSize: 18, fontFamily: "Inter_400Regular" },
  peekBreed: { fontSize: 13, fontFamily: "Inter_400Regular" },
  peekDist: { fontSize: 12, fontFamily: "Inter_500Medium", marginTop: 2 },
  peekBio: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    lineHeight: 17,
    marginTop: 4,
  },
  peekActions: {
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 14,
  },
  peekBtn: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
  },
  peekBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  statusBanner: {
    marginHorizontal: 20,
    marginTop: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    textAlign: "center",
  },
  peekViewProfile: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    marginTop: 6,
  },

});
