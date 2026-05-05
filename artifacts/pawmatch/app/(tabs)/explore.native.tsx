import * as Location from "expo-location";
import { router } from "expo-router";
import MapView, {
  Circle,
  Marker,
  type MarkerPressEvent,
} from "react-native-maps";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MatchModal } from "@/components/MatchModal";
import { SAMPLE_DOGS, useApp, type DogProfile } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

const MILES_TO_METERS = 1609.34;
const DEFAULT_CENTER = { latitude: 37.7749, longitude: -122.4194 };

function getDogCoords(
  center: { latitude: number; longitude: number },
  dog: DogProfile
) {
  const bearing =
    ((parseInt(dog.id, 10) * 137.508) % 360) * (Math.PI / 180);
  const lat = center.latitude + (dog.distance / 69) * Math.cos(bearing);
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
  const { likedIds, dislikedIds, likeDog, dislikeDog, myDog, matches } =
    useApp();

  const [center, setCenter] = useState(DEFAULT_CENTER);
  const [locationReady, setLocationReady] = useState(false);
  const [selectedDog, setSelectedDog] = useState<DogProfile | null>(null);
  const [matchModal, setMatchModal] = useState<{
    visible: boolean;
    dog: DogProfile | null;
  }>({ visible: false, dog: null });

  useEffect(() => {
    (async () => {
      try {
        const { status } =
          await Location.requestForegroundPermissionsAsync();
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
          ...DEFAULT_CENTER,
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
          SAMPLE_DOGS.map((dog) => {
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
            🐾  {SAMPLE_DOGS.length} dogs nearby
          </Text>
        </View>
      </View>

      {/* Peek card */}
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

const styles = StyleSheet.create({
  container: { flex: 1 },

  mapHeader: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    alignItems: "center",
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
});
