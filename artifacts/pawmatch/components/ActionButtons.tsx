import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { useColors } from "@/hooks/useColors";

interface ActionButtonsProps {
  onDislike: () => void;
  onSuperLike: () => void;
  onLike: () => void;
}

export function ActionButtons({ onDislike, onSuperLike, onLike }: ActionButtonsProps) {
  const colors = useColors();

  const handleDislike = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onDislike();
  };

  const handleSuperLike = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    onSuperLike();
  };

  const handleLike = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onLike();
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[styles.button, styles.dislikeBtn, { backgroundColor: colors.card }]}
        onPress={handleDislike}
        activeOpacity={0.7}
      >
        <Feather name="x" size={28} color={colors.mutedForeground} />
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.button, styles.superlikeBtn, { backgroundColor: colors.card }]}
        onPress={handleSuperLike}
        activeOpacity={0.7}
      >
        <Feather name="star" size={22} color="#4B9EFF" />
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.button, styles.likeBtn, { backgroundColor: colors.primary }]}
        onPress={handleLike}
        activeOpacity={0.7}
      >
        <Feather name="heart" size={28} color="white" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 16,
    paddingVertical: 16,
  },
  button: {
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },
  dislikeBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  superlikeBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  likeBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
  },
});
