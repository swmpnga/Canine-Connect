import * as Location from "expo-location";
import { router } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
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

// ─── Conditional react-native-maps import ────────────────────────────────────
// Metro/Expo resolves Platform.OS at bundle time, so this is tree-shaken for web.
const RNMaps = Platform.OS !== "web" ? require("react-native-maps") : null;
const MapView: any = RNMaps?.default ?? null;
const Marker: any = RNMaps?.Marker ?? null;
const Circle: any = RNMaps?.Circle ?? null;

const { width: W } = Dimensions.get("window");
const MILES_TO_METERS = 1609.34;
const DEFAULT_CENTER = { latitude: 37.7749, longitude: -122.4194 }; // SF fallback

// ─── Coordinate helper ────────────────────────────────────────────────────────
// Derives a stable lat/lng for a dog by projecting `distance` miles
// at a golden-angle bearing seeded by the dog's numeric ID.
function getDogCoords(
  center: { latitude: number; longitude: number },
  dog: DogProfile
) {
  const bearing =
    ((parseInt(dog.id, 10) * 137.508) % 360) * (Math.PI / 180);
  const lat =
    center.latitude + (dog.distance / 69) * Math.cos(bearing);
  const lng =
    center.longitude +
    (dog.distance / (69 * Math.cos(center.latitude * (Math.PI / 180)))) *
      Math.sin(bearing);
  return { latitude: lat, longitude: lng };
}

// ─── Dog Peek Card ────────────────────────────────────────────────────────────
interface PeekCardProps {
  dog: DogProfile;
  isLiked: boolean;
  isDisliked: boolean;
  isMatched: boolean;
  onDismiss: () => void;
  onLike: () => void;
  onPass: () => void;
}

function DogPeekCard({
  dog,
  isLiked,
  isDisliked,
  isMatched,
  onDismiss,
  onLike,
  onPass,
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
      {/* Drag handle */}
      <TouchableOpacity style={styles.peekHandleArea} onPress={dismiss} activeOpacity={0.7}>
        <View style={[styles.peekHandle, { backgroundColor: colors.border }]} />
      </TouchableOpacity>

      {/* Content row */}
      <View style={styles.peekRow}>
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
            📍 {dog.distance} mi away
          </Text>
          <Text
            style={[styles.peekBio, { color: colors.foreground }]}
            numberOfLines={2}
          >
            {dog.bio}
          </Text>
        </View>
      </View>

      {/* Status / action area */}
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
          <Text style={[styles.statusText, { color: colors.mutedForeground }]}>
            Passed on this pup
          </Text>
        </View>
      ) : (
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
            <Text style={[styles.peekBtnText, { color: colors.mutedForeground }]}>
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

// ─── Main Screen ──────────────────────────────────────────────────────────────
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
  } = useApp();

  const [center, setCenter] = useState(DEFAULT_CENTER);
  const [locationReady, setLocationReady] = useState(false);
  const [selectedDog, setSelectedDog] = useState<DogProfile | null>(null);
  const [matchModal, setMatchModal] = useState<{
    visible: boolean;
    dog: DogProfile | null;
  }>({ visible: false, dog: null });

  // Request location on native
  useEffect(() => {
    if (Platform.OS === "web") {
      setLocationReady(true);
      return;
    }
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === "granted") {
          const loc = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
          setCenter({
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
          });
        }
      } finally {
        setLocationReady(true);
      }
    })();
  }, []);

  const maxRadius = Math.max(...SAMPLE_DOGS.map((d) => d.distance));

  const handleLike = useCallback(
    async (dog: DogProfile) => {
      const isMatch = await likeDog(dog);
      setSelectedDog(null);
      if (isMatch) setTimeout(() => setMatchModal({ visible: true, dog }), 350);
    },
    [likeDog]
  );

  const handlePass = useCallback(
    (dog: DogProfile) => {
      dislikeDog(dog);
      setSelectedDog(null);
    },
    [dislikeDog]
  );

  const handleMessage = () => {
    setMatchModal({ visible: false, dog: null });
    const latest = matches[0];
    if (latest) router.push(`/chat/${latest.id}`);
    else router.push("/(tabs)/matches");
  };

  const paddingTop = insets.top + (Platform.OS === "web" ? 67 : 0) + 8;

  // ── WEB fallback: sorted distance list ──────────────────────────────────────
  if (Platform.OS === "web") {
    const sorted = [...SAMPLE_DOGS].sort((a, b) => a.distance - b.distance);
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View
          style={[
            styles.webHeader,
            { paddingTop, backgroundColor: colors.background, borderBottomColor: colors.border },
          ]}
        >
          <Text style={[styles.screenTitle, { color: colors.primary }]}>
            Explore Nearby
          </Text>
          <View style={[styles.webPill, { backgroundColor: colors.secondary }]}>
            <Text style={[styles.webPillText, { color: colors.mutedForeground }]}>
              🗺️ Full map available on mobile
            </Text>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={[
            styles.webList,
            { paddingBottom: insets.bottom + 80 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {sorted.map((dog) => {
            const isLiked = likedIds.has(dog.id);
            const isDisliked = dislikedIds.has(dog.id);
            const isMatched = matches.some((m) => m.dog.id === dog.id);
            return (
              <View
                key={dog.id}
                style={[
                  styles.listCard,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                    opacity: isDisliked ? 0.45 : 1,
                  },
                ]}
              >
                <Image
                  source={{ uri: dog.imageUri }}
                  style={styles.listPhoto}
                />
                <View style={styles.listInfo}>
                  <Text
                    style={[styles.listName, { color: colors.foreground }]}
                    numberOfLines={1}
                  >
                    {dog.name}, {dog.age}y
                  </Text>
                  <Text
                    style={[styles.listBreed, { color: colors.mutedForeground }]}
                    numberOfLines={1}
                  >
                    {dog.breed}
                  </Text>
                  <Text style={[styles.listDist, { color: colors.primary }]}>
                    📍 {dog.distance} mi
                  </Text>
                </View>
                {isMatched ? (
                  <View style={[styles.matchChip, { backgroundColor: "#4CAF50" }]}>
                    <Text style={styles.matchChipText}>✓ Match</Text>
                  </View>
                ) : !isDisliked && !isLiked ? (
                  <View style={styles.listActions}>
                    <TouchableOpacity
                      style={[
                        styles.listBtn,
                        { backgroundColor: colors.secondary, borderColor: colors.border },
                      ]}
                      onPress={() => dislikeDog(dog)}
                    >
                      <Text style={{ fontSize: 16 }}>✕</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.listBtn, { backgroundColor: colors.primary }]}
                      onPress={async () => {
                        const isMatch = await likeDog(dog);
                        if (isMatch) setMatchModal({ visible: true, dog });
                      }}
                    >
                      <Text style={{ fontSize: 16 }}>❤️</Text>
                    </TouchableOpacity>
                  </View>
                ) : isLiked ? (
                  <View style={[styles.matchChip, { backgroundColor: colors.primary + "20" }]}>
                    <Text style={[styles.matchChipText, { color: colors.primary }]}>❤️ Liked</Text>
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

  // ── NATIVE map view ──────────────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      {/* Map fills the whole screen */}
      <MapView
        style={StyleSheet.absoluteFill}
        initialRegion={{
          ...DEFAULT_CENTER,
          latitudeDelta: 0.14,
          longitudeDelta: 0.14,
        }}
        region={
          locationReady
            ? {
                ...center,
                latitudeDelta: 0.14,
                longitudeDelta: 0.14,
              }
            : undefined
        }
        onPress={() => setSelectedDog(null)}
        showsUserLocation
        showsMyLocationButton={false}
      >
        {/* Coral search radius ring */}
        <Circle
          center={center}
          radius={maxRadius * MILES_TO_METERS * 1.15}
          strokeColor={colors.primary + "55"}
          fillColor={colors.primary + "08"}
          strokeWidth={1.5}
        />

        {/* Dog pins */}
        {locationReady &&
          SAMPLE_DOGS.map((dog) => {
            const coords = getDogCoords(center, dog);
            const isLiked = likedIds.has(dog.id);
            const isDisliked = dislikedIds.has(dog.id);
            const isMatched = matches.some((m) => m.dog.id === dog.id);
            const isSelected = selectedDog?.id === dog.id;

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
                onPress={(e: any) => {
                  e?.stopPropagation?.();
                  setSelectedDog(dog);
                }}
                tracksViewChanges={false}
              >
                <View
                  style={[
                    styles.pin,
                    {
                      opacity: isDisliked ? 0.3 : 1,
                      borderColor: ringColor,
                      shadowColor: ringColor,
                    },
                  ]}
                >
                  <Image
                    source={{ uri: dog.imageUri }}
                    style={styles.pinImage}
                  />
                  {/* Status badge */}
                  {(isMatched || isLiked) && (
                    <View
                      style={[
                        styles.pinBadge,
                        { backgroundColor: isMatched ? "#4CAF50" : colors.primary },
                      ]}
                    >
                      <Text style={styles.pinBadgeIcon}>
                        {isMatched ? "✓" : "♥"}
                      </Text>
                    </View>
                  )}
                  {/* Tail */}
                  <View
                    style={[styles.pinTail, { borderTopColor: ringColor }]}
                  />
                </View>
              </Marker>
            );
          })}
      </MapView>

      {/* Header chip floating over map */}
      <View
        style={[styles.mapHeader, { paddingTop: insets.top + 8 }]}
        pointerEvents="box-none"
      >
        <View style={[styles.mapHeaderPill, { backgroundColor: colors.card }]}>
          <Text style={[styles.screenTitle, { color: colors.primary }]}>
            Explore
          </Text>
          <Text style={[styles.mapSubtitle, { color: colors.mutedForeground }]}>
            🐾  {SAMPLE_DOGS.length} dogs nearby
          </Text>
        </View>
      </View>

      {/* Dog peek card */}
      {selectedDog && (
        <DogPeekCard
          key={selectedDog.id}
          dog={selectedDog}
          isLiked={likedIds.has(selectedDog.id)}
          isDisliked={dislikedIds.has(selectedDog.id)}
          isMatched={matches.some((m) => m.dog.id === selectedDog.id)}
          onDismiss={() => setSelectedDog(null)}
          onLike={() => handleLike(selectedDog)}
          onPass={() => handlePass(selectedDog)}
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

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1 },

  // ── Map header ──
  mapHeader: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    alignItems: "center",
    paddingBottom: 8,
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
  screenTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  mapSubtitle: { fontSize: 13, fontFamily: "Inter_400Regular" },

  // ── Pins ──
  pin: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 3,
    overflow: "visible",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
    alignItems: "center",
  },
  pinImage: {
    width: 46,
    height: 46,
    borderRadius: 23,
  },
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

  // ── Peek card ──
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
  peekHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  peekRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingHorizontal: 20,
    paddingTop: 8,
    gap: 14,
  },
  peekPhoto: {
    width: 80,
    height: 80,
    borderRadius: 12,
  },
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
  statusText: { fontSize: 13, fontFamily: "Inter_500Medium", textAlign: "center" },

  // ── Web list ──
  webHeader: {
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
    gap: 8,
  },
  webPill: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },
  webPillText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  webList: { padding: 16, gap: 10 },
  listCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
  },
  listPhoto: { width: 72, height: 72 },
  listInfo: { flex: 1, paddingHorizontal: 12, paddingVertical: 8, gap: 2 },
  listName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  listBreed: { fontSize: 12, fontFamily: "Inter_400Regular" },
  listDist: { fontSize: 12, fontFamily: "Inter_500Medium", marginTop: 2 },
  listActions: { flexDirection: "row", gap: 8, paddingRight: 12 },
  listBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  matchChip: {
    marginRight: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  matchChipText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    color: "white",
  },
});
