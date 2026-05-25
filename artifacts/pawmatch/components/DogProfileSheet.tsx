import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { PhotoLightbox } from "@/components/PhotoLightbox";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp, type DogProfile } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import { formatMiles } from "@/lib/geo";

export interface DogProfileSheetProps {
  dog: DogProfile | null;
  distance: number;
  isLiked: boolean;
  isDisliked: boolean;
  isMatched: boolean;
  onClose: () => void;
  onLike: () => void;
  onPass: () => void;
  readOnly?: boolean;
}

export function DogProfileSheet({
  dog,
  distance,
  isLiked,
  isDisliked,
  isMatched,
  onClose,
  onLike,
  onPass,
  readOnly = false,
}: DogProfileSheetProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { matches, messages } = useApp();
  const acted = readOnly || isLiked || isDisliked || isMatched;
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [heroUri, setHeroUri] = useState(dog?.photos?.[0] ?? dog?.imageUri ?? "");
  useEffect(() => {
    setHeroUri(dog?.photos?.[0] ?? dog?.imageUri ?? "");
  }, [dog?.id, dog?.photos, dog?.imageUri]);

  const allPhotos = dog
    ? dog.photos && dog.photos.length > 0
      ? [...dog.photos, dog.imageUri]
      : [dog.imageUri]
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
        <View style={[styles.sheetRoot, { backgroundColor: colors.background }]}>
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
                  source={{ uri: heroUri }}
                  onError={() => {
                    if (heroUri !== dog.imageUri) setHeroUri(dog.imageUri);
                  }}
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
                <Text style={[styles.sheetCloseText, { color: colors.foreground }]}>
                  ✕
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.sheetBody}>
              <View style={styles.sheetNameRow}>
                <Text style={[styles.sheetName, { color: colors.foreground }]}>
                  {dog.name},{" "}
                  <Text style={[styles.sheetAge, { color: colors.mutedForeground }]}>
                    {dog.age}y
                  </Text>
                </Text>
                {!readOnly && (
                  <View
                    style={[styles.sheetDistBadge, { backgroundColor: colors.secondary }]}
                  >
                    <Text style={[styles.sheetDistText, { color: colors.primary }]}>
                      📍 {formatMiles(distance)} mi
                    </Text>
                  </View>
                )}
              </View>
              <Text style={[styles.sheetBreed, { color: colors.mutedForeground }]}>
                {dog.breed}
              </Text>

              {readOnly && (
                <View
                  style={[
                    styles.statusBanner,
                    {
                      marginHorizontal: 0,
                      marginTop: 16,
                      backgroundColor: colors.secondary,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.statusText, { color: colors.mutedForeground }]}>
                    👀 This is how your profile looks to others
                  </Text>
                </View>
              )}

              {!readOnly && (isMatched || isLiked || isDisliked) && (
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
                style={[styles.sheetSectionLabel, { color: colors.mutedForeground }]}
              >
                About
              </Text>
              <Text style={[styles.sheetBio, { color: colors.foreground }]}>
                {dog.bio}
              </Text>

              {dog.tags.length > 0 && (
                <>
                  <Text
                    style={[styles.sheetSectionLabel, { color: colors.mutedForeground }]}
                  >
                    Personality
                  </Text>
                  <View style={styles.sheetTags}>
                    {dog.tags.map((tag) => (
                      <View
                        key={tag}
                        style={[styles.sheetTag, { backgroundColor: colors.secondary }]}
                      >
                        <Text style={[styles.sheetTagText, { color: colors.primary }]}>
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
                    style={[styles.sheetSectionLabel, { color: colors.mutedForeground }]}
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

              {!readOnly && isMatched && match && (
                <>
                  <Text
                    style={[styles.sheetSectionLabel, { color: colors.mutedForeground }]}
                  >
                    Conversation
                  </Text>
                  <TouchableOpacity
                    style={[
                      styles.chatPreview,
                      { backgroundColor: colors.card, borderColor: colors.border },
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
                            {lastMessage.senderId === "me" ? "You" : dog.name}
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
                            "Hey {dog.name}! Want to meet at the park?"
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
                  styles.actionBtn,
                  {
                    backgroundColor: colors.card,
                    borderWidth: 1,
                    borderColor: colors.border,
                  },
                ]}
                onPress={onPass}
              >
                <Text style={[styles.actionBtnText, { color: colors.mutedForeground }]}>
                  ✕  Pass
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: colors.primary }]}
                onPress={onLike}
              >
                <Text style={[styles.actionBtnText, { color: "white" }]}>
                  ❤️  Like
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {lightboxIndex !== null && (
            <PhotoLightbox
              photos={allPhotos}
              initialIndex={lightboxIndex}
              onClose={(lastIndex) => {
                setHeroUri(allPhotos[lastIndex] ?? dog.imageUri);
                setLightboxIndex(null);
              }}
            />
          )}
        </View>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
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
  sheetBreed: { fontSize: 14, fontFamily: "Inter_400Regular", marginTop: 2 },
  statusBanner: {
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
  sheetSectionLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginTop: 22,
    marginBottom: 8,
  },
  sheetBio: { fontSize: 15, fontFamily: "Inter_400Regular", lineHeight: 22 },
  sheetTags: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  sheetTag: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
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
  chatPreviewMsg: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 19 },
  chatPreviewCta: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
  },
  chatPreviewCtaText: { color: "white", fontSize: 12, fontFamily: "Inter_600SemiBold" },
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
  actionBtn: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
  },
  actionBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
