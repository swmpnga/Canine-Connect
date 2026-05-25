import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Image,
  PanResponder,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useColors } from "@/hooks/useColors";
import { useApp, type DogProfile } from "@/context/AppContext";
import { formatMiles, getDogDistance } from "@/lib/geo";
import { PhotoLightbox } from "@/components/PhotoLightbox";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.25;
const SWIPE_OUT_DURATION = 260;
const IMAGE_HEIGHT = 380;
const TAP_THRESHOLD = 8;

interface DogCardProps {
  dog: DogProfile;
  onSwipeRight: (dog: DogProfile) => void;
  onSwipeLeft: (dog: DogProfile) => void;
  onSuperLike: (dog: DogProfile) => void;
}

export function DogCard({
  dog,
  onSwipeRight,
  onSwipeLeft,
  onSuperLike,
}: DogCardProps) {
  const colors = useColors();
  const { userLocation } = useApp();
  const distance = getDogDistance(dog, userLocation);
  const position = useRef(new Animated.ValueXY()).current;
  const [swipeDirection, setSwipeDirection] = useState<
    "left" | "right" | "up" | null
  >(null);
  const swipedOut = useRef(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const touchStartY = useRef(0);

  const rotate = position.x.interpolate({
    inputRange: [-SCREEN_WIDTH / 2, 0, SCREEN_WIDTH / 2],
    outputRange: ["-12deg", "0deg", "12deg"],
    extrapolate: "clamp",
  });

  const forceSwipe = (direction: "left" | "right" | "up") => {
    if (swipedOut.current) return;
    swipedOut.current = true;

    const x =
      direction === "right"
        ? SCREEN_WIDTH * 1.5
        : direction === "left"
        ? -SCREEN_WIDTH * 1.5
        : 0;
    const y = direction === "up" ? -SCREEN_WIDTH * 1.5 : 0;

    Animated.timing(position, {
      toValue: { x, y },
      duration: SWIPE_OUT_DURATION,
      useNativeDriver: false,
    }).start(() => {
      if (direction === "right") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        onSwipeRight(dog);
      } else if (direction === "left") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onSwipeLeft(dog);
      } else {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        onSuperLike(dog);
      }
    });
  };

  const resetPosition = () => {
    Animated.spring(position, {
      toValue: { x: 0, y: 0 },
      useNativeDriver: false,
      tension: 40,
      friction: 7,
    }).start();
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gesture) =>
        Math.abs(gesture.dx) > 5 || Math.abs(gesture.dy) > 5,
      onPanResponderGrant: (evt) => {
        position.setOffset({ x: (position.x as any)._value, y: (position.y as any)._value });
        position.setValue({ x: 0, y: 0 });
        touchStartY.current = evt.nativeEvent.locationY;
      },
      onPanResponderMove: (_, gesture) => {
        position.setValue({ x: gesture.dx, y: gesture.dy });
        if (gesture.dx > 40) setSwipeDirection("right");
        else if (gesture.dx < -40) setSwipeDirection("left");
        else if (gesture.dy < -60) setSwipeDirection("up");
        else setSwipeDirection(null);
      },
      onPanResponderRelease: (_, gesture) => {
        position.flattenOffset();
        const isTap =
          Math.abs(gesture.dx) < TAP_THRESHOLD &&
          Math.abs(gesture.dy) < TAP_THRESHOLD;
        if (isTap && touchStartY.current < IMAGE_HEIGHT) {
          setSwipeDirection(null);
          resetPosition();
          setLightboxIndex(viewedIndex);
          return;
        }
        if (gesture.dx > SWIPE_THRESHOLD || (gesture.vx > 0.8 && gesture.dx > 0)) {
          forceSwipe("right");
        } else if (gesture.dx < -SWIPE_THRESHOLD || (gesture.vx < -0.8 && gesture.dx < 0)) {
          forceSwipe("left");
        } else if (gesture.dy < -SCREEN_WIDTH * 0.3) {
          forceSwipe("up");
        } else {
          setSwipeDirection(null);
          resetPosition();
        }
      },
      onPanResponderTerminate: () => {
        position.flattenOffset();
        setSwipeDirection(null);
        resetPosition();
      },
    })
  ).current;

  const cardStyle = {
    transform: [
      { translateX: position.x },
      { translateY: position.y },
      { rotate },
    ],
  };

  const allPhotos =
    dog.photos && dog.photos.length > 0
      ? [...dog.photos, dog.imageUri]
      : [dog.imageUri];
  const [coverUri, setCoverUri] = useState(allPhotos[0]);
  const [viewedIndex, setViewedIndex] = useState(0);

  return (
    <>
      <Animated.View
        style={[styles.card, { backgroundColor: colors.card }, cardStyle]}
        {...panResponder.panHandlers}
      >
        <View>
          <Image
            source={{ uri: coverUri }}
            onError={() => {
              if (coverUri !== dog.imageUri) setCoverUri(dog.imageUri);
            }}
            style={styles.image}
            resizeMode="cover"
          />
          {allPhotos.length > 1 && (
            <View style={styles.photoDots}>
              {allPhotos.map((_, i) => (
                <View
                  key={i}
                  style={[styles.photoDot, { opacity: i === viewedIndex ? 1 : 0.35 }]}
                />
              ))}
            </View>
          )}
        </View>

        {swipeDirection === "right" && (
          <View style={[styles.stamp, styles.likeStamp]}>
            <Text style={[styles.stampText, { color: "#4CAF50" }]}>WOOF!</Text>
          </View>
        )}
        {swipeDirection === "left" && (
          <View style={[styles.stamp, styles.nopeStamp]}>
            <Text style={[styles.stampText, { color: "#FF6B6B" }]}>NOPE</Text>
          </View>
        )}
        {swipeDirection === "up" && (
          <View style={[styles.stamp, styles.superStamp]}>
            <Text style={[styles.stampText, { color: "#4B9EFF" }]}>SUPER</Text>
          </View>
        )}

        <View style={[styles.info, { backgroundColor: colors.card }]}>
          <View style={styles.nameRow}>
            <Text style={[styles.name, { color: colors.foreground }]}>
              {dog.name},{" "}
              <Text style={[styles.age, { color: colors.mutedForeground }]}>
                {dog.age}y
              </Text>
            </Text>
            <View style={styles.distanceBadge}>
              <Feather name="map-pin" size={12} color={colors.primary} />
              <Text style={[styles.distanceText, { color: colors.primary }]}>
                {formatMiles(distance)} mi
              </Text>
            </View>
          </View>
          <Text style={[styles.breed, { color: colors.mutedForeground }]}>
            {dog.breed}
          </Text>
          <Text
            style={[styles.bio, { color: colors.foreground }]}
            numberOfLines={2}
          >
            {dog.bio}
          </Text>
          <View style={styles.tags}>
            {dog.tags.map((tag) => (
              <View
                key={tag}
                style={[styles.tag, { backgroundColor: colors.secondary }]}
              >
                <Text style={[styles.tagText, { color: colors.primary }]}>
                  {tag}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </Animated.View>

      {lightboxIndex !== null && (
        <PhotoLightbox
          photos={allPhotos}
          initialIndex={lightboxIndex}
          onClose={(lastIndex) => {
            setViewedIndex(lastIndex);
            setCoverUri(allPhotos[lastIndex] ?? dog.imageUri);
            setLightboxIndex(null);
          }}
        />
      )}
    </>
  );
}

interface BackCardProps {
  dog: DogProfile;
}

export function BackCard({ dog }: BackCardProps) {
  const colors = useColors();
  const [backCoverUri, setBackCoverUri] = useState(dog.photos?.[0] ?? dog.imageUri);
  useEffect(() => {
    setBackCoverUri(dog.photos?.[0] ?? dog.imageUri);
  }, [dog.id, dog.photos, dog.imageUri]);
  return (
    <View style={[styles.card, styles.backCard, { backgroundColor: colors.card }]}>
      <Image
        source={{ uri: backCoverUri }}
        onError={() => {
          if (backCoverUri !== dog.imageUri) setBackCoverUri(dog.imageUri);
        }}
        style={styles.image}
        resizeMode="cover"
      />
      <View style={[styles.info, { backgroundColor: colors.card }]}>
        <View style={styles.nameRow}>
          <Text style={[styles.name, { color: colors.foreground }]}>
            {dog.name},{" "}
            <Text style={[styles.age, { color: colors.mutedForeground }]}>
              {dog.age}y
            </Text>
          </Text>
        </View>
        <Text style={[styles.breed, { color: colors.mutedForeground }]}>
          {dog.breed}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    position: "absolute",
    width: SCREEN_WIDTH - 32,
    borderRadius: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
    overflow: "hidden",
  },
  backCard: {
    opacity: 0.9,
    transform: [{ scale: 0.95 }],
    top: 10,
    zIndex: 0,
  },
  image: {
    width: "100%",
    height: 380,
  },
  info: {
    padding: 16,
    gap: 4,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  name: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
  },
  age: {
    fontSize: 22,
    fontFamily: "Inter_400Regular",
  },
  breed: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    marginBottom: 4,
  },
  bio: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    lineHeight: 20,
  },
  tags: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 8,
  },
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  tagText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  photoDots: {
    position: "absolute",
    bottom: 10,
    alignSelf: "center",
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
  },
  photoDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#fff",
  },
  distanceBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  distanceText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  stamp: {
    position: "absolute",
    top: 40,
    borderWidth: 4,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  likeStamp: {
    left: 20,
    borderColor: "#4CAF50",
    transform: [{ rotate: "-15deg" }],
  },
  nopeStamp: {
    right: 20,
    borderColor: "#FF6B6B",
    transform: [{ rotate: "15deg" }],
  },
  superStamp: {
    left: "28%",
    borderColor: "#4B9EFF",
    transform: [{ rotate: "-5deg" }],
  },
  stampText: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
  },
});
