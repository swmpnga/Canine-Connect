import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { Redirect, router } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  runOnJS,
  type SharedValue,
  FadeIn,
  ZoomOut,
  LinearTransition,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PhotoLightbox } from "@/components/PhotoLightbox";
import { DogProfileSheet } from "@/components/DogProfileSheet";
import { SAMPLE_DOGS, useApp, type DogProfile, type MyDog, type Match } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import { formatMiles, getDogDistance } from "@/lib/geo";

const TAGS = [
  "Playful", "Calm", "Friendly", "Athletic", "Cuddly", "Independent",
  "Loves Water", "Good with Kids", "Vaccinated", "Neutered/Spayed",
  "Trained", "Loves Fetch", "Hiker", "Couch Potato", "Social Butterfly",
];

const GALLERY_THUMB_W = 110;
const GALLERY_THUMB_H = 82;
const GALLERY_GAP = 10;
const GALLERY_STEP = GALLERY_THUMB_W + GALLERY_GAP;

// ─── Draggable gallery item ────────────────────────────────────────────────

function DraggableGalleryItem({
  uri,
  index,
  total,
  editing,
  dragIndex,
  dragOffsetX,
  onRemove,
  onDragEnd,
  colors,
}: {
  uri: string;
  index: number;
  total: number;
  editing: boolean;
  dragIndex: SharedValue<number>;
  dragOffsetX: SharedValue<number>;
  onRemove: () => void;
  onDragEnd: (from: number, to: number) => void;
  colors: ReturnType<typeof useColors>;
}) {
  const triggerHaptic = () =>
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

  const pan = Gesture.Pan()
    .activateAfterLongPress(320)
    .onStart(() => {
      "worklet";
      dragIndex.value = index;
      dragOffsetX.value = 0;
      runOnJS(triggerHaptic)();
    })
    .onUpdate((e) => {
      "worklet";
      if (dragIndex.value === index) {
        dragOffsetX.value = e.translationX;
      }
    })
    .onEnd(() => {
      "worklet";
      if (dragIndex.value === index) {
        const raw = index + dragOffsetX.value / GALLERY_STEP;
        const to = Math.max(0, Math.min(total - 1, Math.round(raw)));
        runOnJS(onDragEnd)(index, to);
        dragIndex.value = -1;
        dragOffsetX.value = 0;
      }
    })
    .onFinalize(() => {
      "worklet";
      if (dragIndex.value === index) {
        dragIndex.value = -1;
        dragOffsetX.value = 0;
      }
    });

  const animatedStyle = useAnimatedStyle(() => {
    const active = dragIndex.value === index;
    let tx = 0;

    if (active) {
      tx = dragOffsetX.value;
    } else if (dragIndex.value !== -1) {
      const from = dragIndex.value;
      const raw = from + dragOffsetX.value / GALLERY_STEP;
      const target = Math.max(0, Math.min(total - 1, Math.round(raw)));
      if (from < target && index > from && index <= target) {
        tx = -GALLERY_STEP;
      } else if (from > target && index < from && index >= target) {
        tx = GALLERY_STEP;
      }
    }

    return {
      transform: [
        { translateX: active ? tx : withSpring(tx, { damping: 20, stiffness: 220 }) },
        { scale: withSpring(active ? 1.07 : 1, { damping: 14, stiffness: 200 }) },
      ],
      zIndex: active ? 10 : 1,
      opacity: active ? 0.82 : 1,
    };
  });

  return (
    <Animated.View
      layout={LinearTransition.springify().damping(20).stiffness(220)}
      exiting={ZoomOut.springify().damping(20).stiffness(220)}
    >
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.galleryThumbWrapper, animatedStyle]}>
          <Image source={{ uri }} style={styles.galleryThumb} />
          {index === 0 && (
            <View style={styles.coverBadge}>
              <Text style={styles.coverBadgeText}>1st</Text>
            </View>
          )}
          {editing && (
            <>
              <TouchableOpacity
                style={[styles.galleryRemoveBtn, { backgroundColor: colors.primary }]}
                onPress={onRemove}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Feather name="x" size={10} color="white" />
              </TouchableOpacity>
              {total > 1 && (
                <View style={styles.dragHandle}>
                  <Feather name="menu" size={10} color="white" />
                </View>
              )}
            </>
          )}
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
}

// ─── Draggable gallery container ───────────────────────────────────────────

function DraggableGallery({
  photos,
  editing,
  onReorder,
  onRemove,
  onAdd,
  colors,
}: {
  photos: string[];
  editing: boolean;
  onReorder: (next: string[]) => void;
  onRemove: (index: number) => void;
  onAdd: () => void;
  colors: ReturnType<typeof useColors>;
}) {
  const dragIndex = useSharedValue(-1);
  const dragOffsetX = useSharedValue(0);

  const handleDragEnd = (from: number, to: number) => {
    if (from === to) return;
    const next = [...photos];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onReorder(next);
  };

  return (
    <View style={styles.galleryRow}>
      {photos.map((uri, idx) => (
        <DraggableGalleryItem
          key={uri}
          uri={uri}
          index={idx}
          total={photos.length}
          editing={editing}
          dragIndex={dragIndex}
          dragOffsetX={dragOffsetX}
          onRemove={() => onRemove(idx)}
          onDragEnd={handleDragEnd}
          colors={colors}
        />
      ))}
      {editing && photos.length < 3 && (
        <Animated.View
          entering={FadeIn.springify().damping(20).stiffness(220)}
          layout={LinearTransition.springify().damping(20).stiffness(220)}
        >
          <TouchableOpacity
            style={[
              styles.galleryAddThumb,
              { backgroundColor: colors.secondary, borderColor: colors.border },
            ]}
            onPress={onAdd}
          >
            <Feather name="plus" size={24} color={colors.primary} />
            <Text style={[styles.galleryAddThumbText, { color: colors.mutedForeground }]}>
              Add photo
            </Text>
          </TouchableOpacity>
        </Animated.View>
      )}
    </View>
  );
}

// ─── Shared sub-components ─────────────────────────────────────────────────

function SectionHeader({
  title,
  count,
  badgeCount,
  expanded,
  onToggle,
}: {
  title: string;
  count: number;
  badgeCount?: number;
  expanded: boolean;
  onToggle: () => void;
}) {
  const colors = useColors();
  const showBadge = badgeCount !== undefined ? badgeCount > 0 : count > 0;
  const displayCount = badgeCount !== undefined ? badgeCount : count;

  return (
    <TouchableOpacity
      style={[styles.sectionHeader, { backgroundColor: colors.card, borderColor: colors.border }]}
      onPress={onToggle}
      activeOpacity={0.7}
    >
      <View style={styles.sectionHeaderLeft}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{title}</Text>
        <Text style={[styles.sectionSubCount, { color: colors.mutedForeground }]}>
          {count}
        </Text>
        {showBadge && (
          <View style={[styles.countBadge, { backgroundColor: colors.primary }]}>
            <Text style={styles.countBadgeText}>{displayCount}</Text>
          </View>
        )}
      </View>
      <Feather
        name={expanded ? "chevron-up" : "chevron-down"}
        size={18}
        color={colors.mutedForeground}
      />
    </TouchableOpacity>
  );
}

function MatchCard({ match }: { match: Match }) {
  const colors = useColors();
  const preferred = match.dog.photos?.[0] ?? match.dog.imageUri;
  const [cardImgUri, setCardImgUri] = useState(preferred);
  return (
    <TouchableOpacity
      style={[styles.dogCard, { backgroundColor: colors.card, borderColor: colors.border }]}
      onPress={() => router.push(`/chat/${match.id}`)}
      activeOpacity={0.75}
    >
      <Image
        source={{ uri: cardImgUri }}
        onError={() => {
          if (cardImgUri !== match.dog.imageUri) setCardImgUri(match.dog.imageUri);
        }}
        style={[styles.dogCardImage, styles.dogCardImageRounded]}
      />
      {match.unread > 0 && (
        <View style={[styles.unreadDot, { backgroundColor: colors.primary }]}>
          <Text style={styles.unreadDotText}>{match.unread}</Text>
        </View>
      )}
      <View style={styles.dogCardInfo}>
        <Text style={[styles.dogCardName, { color: colors.foreground }]} numberOfLines={1}>
          {match.dog.name}
        </Text>
        <Text style={[styles.dogCardBreed, { color: colors.mutedForeground }]} numberOfLines={1}>
          {match.dog.breed}
        </Text>
        {match.lastMessage ? (
          <Text style={[styles.dogCardMsg, { color: colors.mutedForeground }]} numberOfLines={1}>
            {match.lastMessage}
          </Text>
        ) : (
          <View style={[styles.chatBtn, { backgroundColor: colors.primary }]}>
            <Text style={[styles.chatBtnText, { color: colors.primaryForeground }]}>
              Say hi
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

function LikeCard({ dog, onRetract }: { dog: DogProfile; onRetract: () => void }) {
  const colors = useColors();
  const { userLocation } = useApp();
  const distance = getDogDistance(dog, userLocation);

  const showOptions = () => {
    Alert.alert(
      dog.name,
      `${dog.breed} · ${dog.age} yr`,
      [
        {
          text: "Un-Like",
          style: "destructive",
          onPress: onRetract,
        },
        { text: "Cancel", style: "cancel" },
      ]
    );
  };

  const confirmRetract = () => {
    Alert.alert(
      "Remove Like?",
      `Un-like ${dog.name}?`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Remove", style: "destructive", onPress: onRetract },
      ]
    );
  };

  const preferredLike = dog.photos?.[0] ?? dog.imageUri;
  const [likeImgUri, setLikeImgUri] = useState(preferredLike);

  return (
    <TouchableOpacity
      style={[styles.dogCard, { backgroundColor: colors.card, borderColor: colors.border }]}
      onLongPress={showOptions}
      delayLongPress={400}
      activeOpacity={0.85}
    >
      <Image
        source={{ uri: likeImgUri }}
        onError={() => {
          if (likeImgUri !== dog.imageUri) setLikeImgUri(dog.imageUri);
        }}
        style={[styles.dogCardImage, styles.dogCardImageRounded]}
      />
      <View style={[styles.likeBadge, { backgroundColor: colors.primary }]}>
        <Feather name="heart" size={10} color="white" />
      </View>
      <View style={styles.dogCardInfo}>
        <Text style={[styles.dogCardName, { color: colors.foreground }]} numberOfLines={1}>
          {dog.name}
        </Text>
        <Text style={[styles.dogCardBreed, { color: colors.mutedForeground }]} numberOfLines={1}>
          {dog.breed}
        </Text>
        <Text style={[styles.dogCardAge, { color: colors.mutedForeground }]}>
          {dog.age} yr · {formatMiles(distance)} mi
        </Text>
        <Text style={[styles.longPressHint, { color: colors.mutedForeground }]}>
          Hold for options
        </Text>
      </View>
      <TouchableOpacity
        style={[styles.retractBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
        onPress={confirmRetract}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Feather name="x" size={12} color={colors.mutedForeground} />
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

// ─── Main screen ───────────────────────────────────────────────────────────

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { myDog, setMyDog, matches, likedIds, unlikeDog } = useApp();
  const [editing, setEditing] = useState(false);
  const [matchesExpanded, setMatchesExpanded] = useState(true);
  const [likesExpanded, setLikesExpanded] = useState(true);

  const [bio, setBio] = useState(myDog?.bio || "");
  const [tags, setTags] = useState<string[]>(myDog?.tags || []);
  const [imageUri, setImageUri] = useState<string | null>(myDog?.imageUri || null);
  const [galleryPhotos, setGalleryPhotos] = useState<string[]>(myDog?.photos || []);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const allPhotos = [
    ...(imageUri ? [imageUri] : []),
    ...galleryPhotos,
  ];
  const galleryBase = imageUri ? 1 : 0;

  const myDogAsProfile = (dog: MyDog): DogProfile | null => {
    if (!dog.imageUri) return null;
    return {
      id: "my-dog",
      name: dog.name,
      breed: dog.breed,
      age: dog.age,
      bio: dog.bio,
      imageUri: dog.imageUri,
      distance: 0,
      tags: dog.tags,
      ownerName: dog.ownerName,
      photos: dog.photos,
    };
  };

  const paddingTop = insets.top + (Platform.OS === "web" ? 67 : 0) + 8;

  const likedDogs = SAMPLE_DOGS.filter(
    (d) =>
      likedIds.has(d.id) && !matches.some((m) => m.dog.id === d.id)
  );

  const totalUnread = matches.reduce((sum, m) => sum + (m.unread || 0), 0);

  const toggleTag = (tag: string) => {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
    }
  };

  const pickGalleryPhoto = async () => {
    if (galleryPhotos.length >= 3) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });
    if (!result.canceled) {
      setGalleryPhotos((prev) => [...prev, result.assets[0].uri]);
    }
  };

  const removeGalleryPhoto = (index: number) => {
    Alert.alert("Remove Photo", "Remove this photo from your gallery?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => setGalleryPhotos((prev) => prev.filter((_, i) => i !== index)),
      },
    ]);
  };

  const handleSave = async () => {
    if (!myDog) return;
    await setMyDog({ ...myDog, bio, tags, imageUri, photos: galleryPhotos.length > 0 ? galleryPhotos : undefined });
    setEditing(false);
    Alert.alert("Saved!", "Your dog's profile has been updated.");
  };

  if (!myDog) return <Redirect href="/onboarding" />;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop,
          paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 80,
        },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.headerRow}>
        <Text style={[styles.title, { color: colors.foreground }]}>My Profile</Text>
        <TouchableOpacity
          onPress={() => (editing ? handleSave() : setEditing(true))}
          style={[
            styles.editBtn,
            { backgroundColor: editing ? colors.primary : colors.secondary },
          ]}
        >
          <Feather
            name={editing ? "check" : "edit-2"}
            size={16}
            color={editing ? colors.primaryForeground : colors.foreground}
          />
          <Text
            style={[
              styles.editBtnText,
              { color: editing ? colors.primaryForeground : colors.foreground },
            ]}
          >
            {editing ? "Save" : "Edit"}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Dog photo + name */}
      <View style={styles.profileCard}>
        <TouchableOpacity
          onPress={editing ? pickImage : (imageUri ? () => setLightboxIndex(0) : undefined)}
          style={styles.avatarContainer}
          activeOpacity={editing || imageUri ? 0.8 : 1}
        >
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatarPlaceholder, { backgroundColor: colors.secondary }]}>
              <Feather name="camera" size={32} color={colors.primary} />
            </View>
          )}
          {editing && (
            <View style={[styles.editOverlay, { backgroundColor: colors.primary + "CC" }]}>
              <Feather name="camera" size={20} color="white" />
            </View>
          )}
        </TouchableOpacity>
        <Text style={[styles.dogName, { color: colors.foreground }]}>{myDog.name}</Text>
        <Text style={[styles.dogBreed, { color: colors.mutedForeground }]}>
          {myDog.breed} · {myDog.age} years old
        </Text>
        <Text style={[styles.ownerText, { color: colors.mutedForeground }]}>
          Owner: {myDog.ownerName}
        </Text>
        {!editing && imageUri && (
          <TouchableOpacity
            style={[styles.previewBtn, { borderColor: colors.border }]}
            onPress={() => setPreviewOpen(true)}
            activeOpacity={0.7}
          >
            <Text style={[styles.previewBtnText, { color: colors.primary }]}>
              👀 Preview profile
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Photo gallery */}
      {(galleryPhotos.length > 0 || editing) && (
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.gallerySectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
              More Photos
            </Text>
            {editing && galleryPhotos.length < 3 && (
              <TouchableOpacity
                style={[styles.galleryAddBtn, { backgroundColor: colors.primary }]}
                onPress={pickGalleryPhoto}
              >
                <Feather name="plus" size={14} color={colors.primaryForeground} />
                <Text style={[styles.galleryAddBtnText, { color: colors.primaryForeground }]}>
                  Add
                </Text>
              </TouchableOpacity>
            )}
            {editing && (
              <Text style={[styles.galleryCount, { color: colors.mutedForeground }]}>
                {galleryPhotos.length}/3
              </Text>
            )}
          </View>

          {galleryPhotos.length > 0 ? (
            <>
              {editing ? (
                <DraggableGallery
                  photos={galleryPhotos}
                  editing={editing}
                  onReorder={setGalleryPhotos}
                  onRemove={removeGalleryPhoto}
                  onAdd={pickGalleryPhoto}
                  colors={colors}
                />
              ) : (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.viewGalleryRow}
                >
                  {galleryPhotos.map((uri, idx) => (
                    <TouchableOpacity
                      key={`${uri}-${idx}`}
                      activeOpacity={0.85}
                      onPress={() => setLightboxIndex(idx + galleryBase)}
                      style={{ position: "relative" }}
                    >
                      <Image
                        source={{ uri }}
                        style={styles.viewGalleryPhoto}
                        resizeMode="cover"
                      />
                      {idx === 0 && (
                        <View style={styles.viewCoverBadge}>
                          <Text style={styles.viewCoverBadgeText}>Shown First</Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              )}
              {editing && galleryPhotos.length > 1 && (
                <Text style={[styles.dragHint, { color: colors.mutedForeground }]}>
                  Hold &amp; drag to reorder · First shows first in your profile
                </Text>
              )}
            </>
          ) : (
            <TouchableOpacity
              style={[styles.galleryEmptyBtn, { backgroundColor: colors.secondary, borderColor: colors.border }]}
              onPress={pickGalleryPhoto}
            >
              <Feather name="image" size={22} color={colors.primary} />
              <Text style={[styles.galleryEmptyText, { color: colors.mutedForeground }]}>
                Add up to 3 extra photos
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Quick stats strip */}
      <View style={styles.statsRow}>
        <View style={[styles.statPill, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="heart" size={14} color={colors.primary} />
          <Text style={[styles.statNum, { color: colors.foreground }]}>{likedIds.size}</Text>
          <Text style={[styles.statLbl, { color: colors.mutedForeground }]}>Likes Sent</Text>
        </View>
        <View style={[styles.statPill, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="zap" size={14} color={colors.primary} />
          <Text style={[styles.statNum, { color: colors.foreground }]}>{matches.length}</Text>
          <Text style={[styles.statLbl, { color: colors.mutedForeground }]}>Matches</Text>
        </View>
      </View>

      {/* ── Matches section ── */}
      <View>
        <SectionHeader
          title="Matches"
          count={matches.length}
          badgeCount={totalUnread}
          expanded={matchesExpanded}
          onToggle={() => setMatchesExpanded((v) => !v)}
        />
        {matchesExpanded && (
          <View style={styles.cardGrid}>
            {matches.length === 0 ? (
              <View style={[styles.emptyBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Feather name="heart" size={28} color={colors.border} />
                <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                  No matches yet — keep swiping!
                </Text>
              </View>
            ) : (
              matches.map((match) => <MatchCard key={match.id} match={match} />)
            )}
          </View>
        )}
      </View>

      {/* ── Likes Sent section ── */}
      <View>
        <SectionHeader
          title="Likes Sent"
          count={likedIds.size}
          expanded={likesExpanded}
          onToggle={() => setLikesExpanded((v) => !v)}
        />
        {likesExpanded && (
          <View style={styles.cardGrid}>
            {likedDogs.length === 0 && matches.length === 0 ? (
              <View style={[styles.emptyBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Feather name="heart" size={28} color={colors.border} />
                <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                  No likes sent yet — start swiping!
                </Text>
              </View>
            ) : likedDogs.length === 0 ? (
              <View style={[styles.emptyBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Feather name="zap" size={28} color={colors.primary} />
                <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                  All your likes turned into matches!
                </Text>
              </View>
            ) : (
              likedDogs.map((dog) => (
                <LikeCard
                  key={dog.id}
                  dog={dog}
                  onRetract={() => unlikeDog(dog)}
                />
              ))
            )}
          </View>
        )}
      </View>

      {/* ── About section ── */}
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>About</Text>
        {editing ? (
          <TextInput
            style={[
              styles.bioInput,
              { color: colors.foreground, borderColor: colors.border },
            ]}
            value={bio}
            onChangeText={setBio}
            multiline
            maxLength={200}
            placeholder="Tell the world about your dog..."
            placeholderTextColor={colors.mutedForeground}
          />
        ) : (
          <Text style={[styles.bioText, { color: colors.foreground }]}>
            {myDog.bio || "No bio yet. Tap Edit to add one!"}
          </Text>
        )}
      </View>

      {/* ── Personality tags section ── */}
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Personality</Text>
        <View style={styles.tagsContainer}>
          {editing
            ? TAGS.map((tag) => (
                <TouchableOpacity
                  key={tag}
                  style={[
                    styles.tag,
                    {
                      backgroundColor: tags.includes(tag)
                        ? colors.primary
                        : colors.secondary,
                    },
                  ]}
                  onPress={() => toggleTag(tag)}
                >
                  <Text
                    style={[
                      styles.tagText,
                      {
                        color: tags.includes(tag)
                          ? colors.primaryForeground
                          : colors.foreground,
                      },
                    ]}
                  >
                    {tag}
                  </Text>
                </TouchableOpacity>
              ))
            : myDog.tags.length > 0
            ? myDog.tags.map((tag) => (
                <View key={tag} style={[styles.tag, { backgroundColor: colors.secondary }]}>
                  <Text style={[styles.tagText, { color: colors.primary }]}>{tag}</Text>
                </View>
              ))
            : (
                <Text style={[styles.bioText, { color: colors.mutedForeground }]}>
                  No tags yet. Tap Edit to add some!
                </Text>
              )}
        </View>
      </View>
      {lightboxIndex !== null && allPhotos.length > 0 && (
        <PhotoLightbox
          photos={allPhotos}
          initialIndex={Math.min(lightboxIndex, allPhotos.length - 1)}
          onClose={(_lastIndex) => setLightboxIndex(null)}
        />
      )}
      {previewOpen && myDog && myDogAsProfile(myDog) && (
        <DogProfileSheet
          dog={myDogAsProfile(myDog)}
          distance={0}
          isLiked={false}
          isDisliked={false}
          isMatched={false}
          onClose={() => setPreviewOpen(false)}
          onLike={() => {}}
          onPass={() => {}}
          readOnly
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 16, gap: 14 },

  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: { fontSize: 28, fontFamily: "Inter_700Bold" },
  editBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  editBtnText: { fontSize: 14, fontFamily: "Inter_500Medium" },

  profileCard: { alignItems: "center", gap: 4 },
  avatarContainer: {
    width: 110,
    height: 110,
    borderRadius: 55,
    overflow: "hidden",
    marginBottom: 8,
  },
  avatar: { width: "100%", height: "100%" },
  avatarPlaceholder: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  editOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 34,
    justifyContent: "center",
    alignItems: "center",
  },
  dogName: { fontSize: 22, fontFamily: "Inter_700Bold" },
  dogBreed: { fontSize: 14, fontFamily: "Inter_400Regular" },
  ownerText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  previewBtn: {
    marginTop: 10,
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  previewBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },

  statsRow: { flexDirection: "row", gap: 10 },
  statPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  statNum: { fontSize: 18, fontFamily: "Inter_700Bold" },
  statLbl: { fontSize: 12, fontFamily: "Inter_400Regular" },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  sectionHeaderLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  sectionSubCount: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  countBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 6,
  },
  countBadgeText: { fontSize: 11, fontFamily: "Inter_700Bold", color: "white" },

  cardGrid: { paddingTop: 8, gap: 8 },

  dogCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    position: "relative",
  },
  dogCardImage: { width: 72, height: 72 },
  dogCardImageRounded: {
    borderTopLeftRadius: 13,
    borderBottomLeftRadius: 13,
  },
  dogCardInfo: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 2,
  },
  dogCardName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  dogCardBreed: { fontSize: 12, fontFamily: "Inter_400Regular" },
  dogCardAge: { fontSize: 12, fontFamily: "Inter_400Regular" },
  dogCardMsg: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  longPressHint: { fontSize: 10, fontFamily: "Inter_400Regular", marginTop: 1, opacity: 0.55 },

  chatBtn: {
    alignSelf: "flex-start",
    marginTop: 4,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  chatBtnText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },

  likeBadge: {
    position: "absolute",
    top: 6,
    left: 6,
    width: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: "center",
    alignItems: "center",
  },
  retractBtn: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
  },
  unreadDot: {
    position: "absolute",
    top: 6,
    left: 54,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
  },
  unreadDotText: { fontSize: 10, fontFamily: "Inter_700Bold", color: "white" },

  emptyBox: {
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 24,
    alignItems: "center",
    gap: 8,
  },
  emptyText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    paddingHorizontal: 24,
  },

  section: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
  },

  gallerySectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  galleryCount: { fontSize: 13, fontFamily: "Inter_400Regular", marginLeft: "auto" },
  galleryAddBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: "auto",
  },
  galleryAddBtnText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },

  galleryRow: {
    flexDirection: "row",
    gap: GALLERY_GAP,
    flexWrap: "wrap",
  },
  galleryThumbWrapper: { position: "relative" },
  galleryThumb: {
    width: GALLERY_THUMB_W,
    height: GALLERY_THUMB_H,
    borderRadius: 10,
  },
  galleryRemoveBtn: {
    position: "absolute",
    top: -6,
    right: -6,
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  dragHandle: {
    position: "absolute",
    bottom: 4,
    left: "50%",
    marginLeft: -12,
    width: 24,
    height: 16,
    borderRadius: 4,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "center",
    alignItems: "center",
  },
  dragHint: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    opacity: 0.6,
    marginTop: -2,
  },

  coverBadge: {
    position: "absolute",
    bottom: 4,
    left: 4,
    backgroundColor: "rgba(255,107,107,0.88)",
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 5,
  },
  coverBadgeText: {
    color: "white",
    fontSize: 9,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.3,
  },

  viewCoverBadge: {
    position: "absolute",
    bottom: 8,
    left: 8,
    backgroundColor: "rgba(255,107,107,0.88)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  viewCoverBadgeText: {
    color: "white",
    fontSize: 11,
    fontFamily: "Inter_700Bold",
  },

  galleryAddThumb: {
    width: GALLERY_THUMB_W,
    height: GALLERY_THUMB_H,
    borderRadius: 10,
    borderWidth: 1.5,
    borderStyle: "dashed",
    justifyContent: "center",
    alignItems: "center",
    gap: 4,
  },
  galleryAddThumbText: { fontSize: 11, fontFamily: "Inter_400Regular" },
  viewGalleryRow: { gap: 10, paddingRight: 4 },
  viewGalleryPhoto: {
    width: 140,
    height: 180,
    borderRadius: 14,
    backgroundColor: "#0001",
  },

  galleryEmptyBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: "dashed",
    paddingVertical: 18,
  },
  galleryEmptyText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  bioText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
  bioInput: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    lineHeight: 20,
    borderBottomWidth: 1,
    paddingBottom: 4,
    minHeight: 80,
    textAlignVertical: "top",
  },
  tagsContainer: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tag: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  tagText: { fontSize: 12, fontFamily: "Inter_500Medium" },
});
