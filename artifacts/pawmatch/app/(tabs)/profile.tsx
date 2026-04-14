import { Feather } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import React, { useState } from "react";
import {
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

const TAGS = [
  "Playful", "Calm", "Friendly", "Athletic", "Cuddly", "Independent",
  "Loves Water", "Good with Kids", "Vaccinated", "Neutered/Spayed",
  "Trained", "Loves Fetch", "Hiker", "Couch Potato", "Social Butterfly",
];

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { myDog, setMyDog, matches, likedIds } = useApp();
  const [editing, setEditing] = useState(false);

  const [bio, setBio] = useState(myDog?.bio || "");
  const [tags, setTags] = useState<string[]>(myDog?.tags || []);
  const [imageUri, setImageUri] = useState<string | null>(myDog?.imageUri || null);

  const paddingTop = insets.top + (Platform.OS === "web" ? 67 : 0) + 8;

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

  const handleSave = async () => {
    if (!myDog) return;
    await setMyDog({ ...myDog, bio, tags, imageUri });
    setEditing(false);
    Alert.alert("Saved!", "Your dog's profile has been updated.");
  };

  if (!myDog) return null;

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
      <View style={styles.headerRow}>
        <Text style={[styles.title, { color: colors.foreground }]}>My Profile</Text>
        <TouchableOpacity
          onPress={() => {
            if (editing) {
              handleSave();
            } else {
              setEditing(true);
            }
          }}
          style={[
            styles.editBtn,
            {
              backgroundColor: editing ? colors.primary : colors.secondary,
            },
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
              {
                color: editing ? colors.primaryForeground : colors.foreground,
              },
            ]}
          >
            {editing ? "Save" : "Edit"}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.profileCard}>
        <TouchableOpacity
          onPress={editing ? pickImage : undefined}
          style={styles.avatarContainer}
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

        <Text style={[styles.dogName, { color: colors.foreground }]}>
          {myDog.name}
        </Text>
        <Text style={[styles.dogBreed, { color: colors.mutedForeground }]}>
          {myDog.breed} · {myDog.age} years old
        </Text>
        <Text style={[styles.ownerText, { color: colors.mutedForeground }]}>
          Owner: {myDog.ownerName}
        </Text>
      </View>

      <View style={styles.statsRow}>
        <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.statNumber, { color: colors.primary }]}>
            {likedIds.size}
          </Text>
          <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Likes Sent</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.statNumber, { color: colors.primary }]}>
            {matches.length}
          </Text>
          <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Matches</Text>
        </View>
      </View>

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
                <View
                  key={tag}
                  style={[styles.tag, { backgroundColor: colors.secondary }]}
                >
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
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    gap: 16,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
  },
  editBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  editBtnText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  profileCard: {
    alignItems: "center",
    gap: 4,
  },
  avatarContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    overflow: "hidden",
    marginBottom: 8,
  },
  avatar: {
    width: "100%",
    height: "100%",
  },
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
    height: 36,
    justifyContent: "center",
    alignItems: "center",
  },
  dogName: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
  },
  dogBreed: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  ownerText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  statsRow: {
    flexDirection: "row",
    gap: 12,
  },
  statCard: {
    flex: 1,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    gap: 4,
  },
  statNumber: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
  },
  statLabel: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  section: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  bioText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    lineHeight: 20,
  },
  bioInput: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    lineHeight: 20,
    borderBottomWidth: 1,
    paddingBottom: 4,
    minHeight: 80,
    textAlignVertical: "top",
  },
  tagsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  tag: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  tagText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
});
