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
  Dimensions,
  FlatList,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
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

// ─── Photo Lightbox ───────────────────────────────────────────────────────────
interface PhotoLightboxProps {
  photos: string[];
  initialIndex: number;
  onClose: () => void;
}

function PhotoLightbox({ photos, initialIndex, onClose }: PhotoLightboxProps) {
  const insets = useSafeAreaInsets();
  const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");
  const listRef = useRef<FlatList<string>>(null);
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, []);

  useEffect(() => {
    if (listRef.current && photos.length > 0) {
      listRef.current.scrollToIndex({ index: initialIndex, animated: false });
    }
  }, [initialIndex]);

  const handleClose = () => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 180,
      useNativeDriver: true,
    }).start(onClose);
  };

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: Array<{ index: number | null }> }) => {
      if (viewableItems.length > 0 && viewableItems[0].index != null) {
        setCurrentIndex(viewableItems[0].index);
      }
    }
  ).current;

  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 50 }).current;

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <Animated.View style={[styles.lbOverlay, { opacity: fadeAnim }]}>
        {/* Close button */}
        <TouchableOpacity
          style={[styles.lbClose, { top: insets.top + 12 }]}
          onPress={handleClose}
          hitSlop={12}
        >
          <Text style={styles.lbCloseText}>✕</Text>
        </TouchableOpacity>

        {/* Page counter */}
        {photos.length > 1 && (
          <View style={[styles.lbCounter, { top: insets.top + 16 }]}>
            <Text style={styles.lbCounterText}>
              {currentIndex + 1} / {photos.length}
            </Text>
          </View>
        )}

        {/* Swipeable photos */}
        <FlatList
          ref={listRef}
          data={photos}
          horizontal
          pagingEnabled
          keyExtractor={(uri, i) => `${uri}-${i}`}
          showsHorizontalScrollIndicator={false}
          getItemLayout={(_, index) => ({
            length: SCREEN_W,
            offset: SCREEN_W * index,
            index,
          })}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={viewabilityConfig}
          renderItem={({ item }) => (
            <TouchableWithoutFeedback onPress={handleClose}>
              <View style={{ width: SCREEN_W, height: SCREEN_H, justifyContent: "center" }}>
                <Image
                  source={{ uri: item }}
                  style={{ width: SCREEN_W, height: SCREEN_H }}
                  resizeMode="contain"
                />
              </View>
            </TouchableWithoutFeedback>
          )}
        />

        {/* Dot indicators */}
        {photos.length > 1 && (
          <View style={[styles.lbDots, { bottom: insets.bottom + 24 }]}>
            {photos.map((_, i) => (
              <View
                key={i}
                style={[
                  styles.lbDot,
                  { opacity: i === currentIndex ? 1 : 0.35 },
                ]}
              />
            ))}
          </View>
        )}
      </Animated.View>
    </Modal>
  );
}

// ─── Full Dog Profile Sheet ───────────────────────────────────────────────────
interface ProfileSheetProps {
  dog: DogProfile | null;
  distance: number;
  isLiked: boolean;
  isDisliked: boolean;
  isMatched: boolean;
  onClose: () => void;
  onLike: () => void;
  onPass: () => void;
}

function DogProfileSheet({
  dog,
  distance,
  isLiked,
  isDisliked,
  isMatched,
  onClose,
  onLike,
  onPass,
}: ProfileSheetProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { matches, messages } = useApp();
  const acted = isLiked || isDisliked || isMatched;
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const allPhotos = dog
    ? [dog.imageUri, ...(dog.photos ?? [])]
    : [];

  const match = dog ? matches.find((m) => m.dog.id === dog.id) : undefined;
  const matchMessages = match ? messages[match.id] || [] : [];
  const lastMessage = matchMessages[matchMessages.length - 1];

  const openChat = () => {
    if (!match) return;
    onClose();
    setTimeout(() => router.push(`/chat/${match.id}`), 50);
  };

  return (
    <Modal
      visible={dog !== null}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      {dog && (
        <View
          style={[styles.sheetRoot, { backgroundColor: colors.background }]}
        >
          <ScrollView
            contentContainerStyle={{ paddingBottom: insets.bottom + 120 }}
            showsVerticalScrollIndicator={false}
          >
            <View>
              <TouchableOpacity
                activeOpacity={0.92}
                onPress={() => setLightboxIndex(0)}
              >
                <Image
                  source={{ uri: dog.imageUri }}
                  style={styles.sheetPhoto}
                  resizeMode="cover"
                />
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.sheetClose,
                  { backgroundColor: colors.card, top: insets.top + 12 },
                ]}
                onPress={onClose}
                hitSlop={10}
              >
                <Text
                  style={[styles.sheetCloseText, { color: colors.foreground }]}
                >
                  ✕
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.sheetBody}>
              <View style={styles.sheetNameRow}>
                <Text style={[styles.sheetName, { color: colors.foreground }]}>
                  {dog.name},{" "}
                  <Text
                    style={[
                      styles.sheetAge,
                      { color: colors.mutedForeground },
                    ]}
                  >
                    {dog.age}y
                  </Text>
                </Text>
                <View
                  style={[
                    styles.sheetDistBadge,
                    { backgroundColor: colors.secondary },
                  ]}
                >
                  <Text
                    style={[styles.sheetDistText, { color: colors.primary }]}
                  >
                    📍 {formatMiles(distance)} mi
                  </Text>
                </View>
              </View>
              <Text
                style={[styles.sheetBreed, { color: colors.mutedForeground }]}
              >
                {dog.breed}
              </Text>

              {(isMatched || isLiked || isDisliked) && (
                <View
                  style={[
                    styles.statusBanner,
                    {
                      marginHorizontal: 0,
                      marginTop: 16,
                      backgroundColor: isMatched
                        ? "#4CAF5015"
                        : isLiked
                        ? colors.primary + "12"
                        : colors.border,
                      borderColor: isMatched
                        ? "#4CAF5050"
                        : isLiked
                        ? colors.primary + "40"
                        : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      {
                        color: isMatched
                          ? "#4CAF50"
                          : isLiked
                          ? colors.primary
                          : colors.mutedForeground,
                      },
                    ]}
                  >
                    {isMatched
                      ? `🐾 You matched with ${dog.name}!`
                      : isLiked
                      ? "❤️ Liked — waiting for a match"
                      : "Passed on this pup"}
                  </Text>
                </View>
              )}

              <Text
                style={[
                  styles.sheetSectionLabel,
                  { color: colors.mutedForeground },
                ]}
              >
                About
              </Text>
              <Text style={[styles.sheetBio, { color: colors.foreground }]}>
                {dog.bio}
              </Text>

              {dog.tags.length > 0 && (
                <>
                  <Text
                    style={[
                      styles.sheetSectionLabel,
                      { color: colors.mutedForeground },
                    ]}
                  >
                    Personality
                  </Text>
                  <View style={styles.sheetTags}>
                    {dog.tags.map((tag) => (
                      <View
                        key={tag}
                        style={[
                          styles.sheetTag,
                          { backgroundColor: colors.secondary },
                        ]}
                      >
                        <Text
                          style={[
                            styles.sheetTagText,
                            { color: colors.primary },
                          ]}
                        >
                          {tag}
                        </Text>
                      </View>
                    ))}
                  </View>
                </>
              )}

              {dog.photos && dog.photos.length > 0 && (
                <>
                  <Text
                    style={[
                      styles.sheetSectionLabel,
                      { color: colors.mutedForeground },
                    ]}
                  >
                    More photos
                  </Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.galleryRow}
                  >
                    {dog.photos.map((uri, idx) => (
                      <TouchableOpacity
                        key={`${uri}-${idx}`}
                        activeOpacity={0.85}
                        onPress={() => setLightboxIndex(idx + 1)}
                      >
                        <Image
                          source={{ uri }}
                          style={styles.galleryPhoto}
                          resizeMode="cover"
                        />
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </>
              )}

              {isMatched && match && (
                <>
                  <Text
                    style={[
                      styles.sheetSectionLabel,
                      { color: colors.mutedForeground },
                    ]}
                  >
                    Conversation
                  </Text>
                  <TouchableOpacity
                    style={[
                      styles.chatPreview,
                      {
                        backgroundColor: colors.card,
                        borderColor: colors.border,
                      },
                    ]}
                    onPress={openChat}
                    activeOpacity={0.85}
                  >
                    <View style={styles.chatPreviewBody}>
                      {lastMessage ? (
                        <>
                          <Text
                            style={[
                              styles.chatPreviewLabel,
                              { color: colors.mutedForeground },
                            ]}
                          >
                            {lastMessage.senderId === "me"
                              ? "You"
                              : dog.name}
                          </Text>
                          <Text
                            style={[
                              styles.chatPreviewMsg,
                              { color: colors.foreground },
                            ]}
                            numberOfLines={2}
                          >
                            {lastMessage.text}
                          </Text>
                        </>
                      ) : (
                        <>
                          <Text
                            style={[
                              styles.chatPreviewLabel,
                              { color: colors.mutedForeground },
                            ]}
                          >
                            Say hi to {dog.name}
                          </Text>
                          <Text
                            style={[
                              styles.chatPreviewMsg,
                              { color: colors.foreground },
                            ]}
                            numberOfLines={2}
                          >
                            “Hey {dog.name}! Want to meet at the park?”
                          </Text>
                        </>
                      )}
                    </View>
                    <View
                      style={[
                        styles.chatPreviewCta,
                        { backgroundColor: colors.primary },
                      ]}
                    >
                      <Text style={styles.chatPreviewCtaText}>
                        {lastMessage ? "Open chat  ›" : "Start chat  ›"}
                      </Text>
                    </View>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </ScrollView>

          {!acted && (
            <View
              style={[
                styles.sheetActionBar,
                {
                  backgroundColor: colors.card,
                  borderTopColor: colors.border,
                  paddingBottom: insets.bottom + 12,
                },
              ]}
            >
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
                  style={[
                    styles.peekBtnText,
                    { color: colors.mutedForeground },
                  ]}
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

          {lightboxIndex !== null && (
            <PhotoLightbox
              photos={allPhotos}
              initialIndex={lightboxIndex}
              onClose={() => setLightboxIndex(null)}
            />
          )}
        </View>
      )}
    </Modal>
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

  sheetRoot: { flex: 1 },
  sheetPhoto: { width: "100%", height: 380 },
  sheetClose: {
    position: "absolute",
    right: 16,
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 4,
  },
  sheetCloseText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  sheetBody: { paddingHorizontal: 20, paddingTop: 18 },
  sheetNameRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  sheetName: { fontSize: 26, fontFamily: "Inter_700Bold", flexShrink: 1 },
  sheetAge: { fontSize: 22, fontFamily: "Inter_400Regular" },
  sheetDistBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  sheetDistText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  sheetBreed: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  sheetSectionLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginTop: 22,
    marginBottom: 8,
  },
  sheetBio: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    lineHeight: 22,
  },
  sheetTags: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  sheetTag: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  sheetTagText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  galleryRow: { gap: 10, paddingRight: 4 },
  galleryPhoto: {
    width: 140,
    height: 180,
    borderRadius: 14,
    backgroundColor: "#0001",
  },
  chatPreview: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  chatPreviewBody: { flex: 1, gap: 2 },
  chatPreviewLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  chatPreviewMsg: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    lineHeight: 19,
  },
  chatPreviewCta: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
  },
  chatPreviewCtaText: {
    color: "white",
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  sheetActionBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
  },

  lbOverlay: {
    flex: 1,
    backgroundColor: "#000",
    justifyContent: "center",
  },
  lbClose: {
    position: "absolute",
    right: 16,
    zIndex: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "center",
    alignItems: "center",
  },
  lbCloseText: {
    color: "#fff",
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  lbCounter: {
    position: "absolute",
    alignSelf: "center",
    zIndex: 10,
    backgroundColor: "rgba(0,0,0,0.45)",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  lbCounterText: {
    color: "#fff",
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  lbDots: {
    position: "absolute",
    alignSelf: "center",
    flexDirection: "row",
    gap: 6,
    zIndex: 10,
  },
  lbDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#fff",
  },
});
