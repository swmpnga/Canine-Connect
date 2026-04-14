import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Image,
  PanResponder,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useColors } from "@/hooks/useColors";
import type { DogProfile } from "@/context/AppContext";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.3;
const SWIPE_OUT_DURATION = 250;

interface DogCardProps {
  dog: DogProfile;
  onSwipeRight: (dog: DogProfile) => void;
  onSwipeLeft: (dog: DogProfile) => void;
  onSuperLike: (dog: DogProfile) => void;
  isTop: boolean;
}

export function DogCard({
  dog,
  onSwipeRight,
  onSwipeLeft,
  onSuperLike,
  isTop,
}: DogCardProps) {
  const colors = useColors();
  const position = useRef(new Animated.ValueXY()).current;
  const [swipeDirection, setSwipeDirection] = useState<
    "left" | "right" | "up" | null
  >(null);

  const rotate = position.x.interpolate({
    inputRange: [-SCREEN_WIDTH / 2, 0, SCREEN_WIDTH / 2],
    outputRange: ["-15deg", "0deg", "15deg"],
    extrapolate: "clamp",
  });

  const likeOpacity = position.x.interpolate({
    inputRange: [0, SCREEN_WIDTH * 0.15],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });

  const nopeOpacity = position.x.interpolate({
    inputRange: [-SCREEN_WIDTH * 0.15, 0],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => isTop,
      onPanResponderMove: (_, gesture) => {
        position.setValue({ x: gesture.dx, y: gesture.dy });
        if (gesture.dx > 50) setSwipeDirection("right");
        else if (gesture.dx < -50) setSwipeDirection("left");
        else if (gesture.dy < -80) setSwipeDirection("up");
        else setSwipeDirection(null);
      },
      onPanResponderRelease: (_, gesture) => {
        if (gesture.dx > SWIPE_THRESHOLD) {
          forceSwipe("right");
        } else if (gesture.dx < -SWIPE_THRESHOLD) {
          forceSwipe("left");
        } else if (gesture.dy < -SCREEN_WIDTH * 0.35) {
          forceSwipe("up");
        } else {
          resetPosition();
          setSwipeDirection(null);
        }
      },
    })
  ).current;

  const forceSwipe = (direction: "left" | "right" | "up") => {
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
    }).start();
  };

  const cardStyle = isTop
    ? {
        transform: [
          { translateX: position.x },
          { translateY: position.y },
          { rotate },
        ],
      }
    : {};

  return (
    <Animated.View
      style={[styles.card, { backgroundColor: colors.card }, cardStyle]}
      {...(isTop ? panResponder.panHandlers : {})}
    >
      <Image
        source={{ uri: dog.imageUri }}
        style={styles.image}
        resizeMode="cover"
      />

      {isTop && swipeDirection === "right" && (
        <View style={[styles.stampContainer, styles.likeStamp]}>
          <Text style={styles.stampText}>WOOF!</Text>
        </View>
      )}
      {isTop && swipeDirection === "left" && (
        <View style={[styles.stampContainer, styles.nopeStamp]}>
          <Text style={styles.stampText}>NOPE</Text>
        </View>
      )}
      {isTop && swipeDirection === "up" && (
        <View style={[styles.stampContainer, styles.superStamp]}>
          <Text style={styles.stampText}>SUPER</Text>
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
              {dog.distance} mi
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
  distanceBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  distanceText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  stampContainer: {
    position: "absolute",
    top: 40,
    borderWidth: 4,
    borderRadius: 8,
    padding: 8,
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
    alignSelf: "center",
    left: "35%",
    borderColor: "#4B9EFF",
    transform: [{ rotate: "-5deg" }],
  },
  stampText: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
  },
});
