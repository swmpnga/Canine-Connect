import { Feather } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import React, { useRef, useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AgreementContent } from "@/components/Agreement";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

const BREEDS = [
  "Golden Retriever", "Labrador", "Border Collie", "Poodle", "French Bulldog",
  "German Shepherd", "Beagle", "Shiba Inu", "Husky", "Corgi", "Dachshund",
  "Bulldog", "Rottweiler", "Pomeranian", "Chihuahua", "Other",
];

const TAGS = [
  "Playful", "Calm", "Friendly", "Athletic", "Cuddly", "Independent",
  "Loves Water", "Good with Kids", "Vaccinated", "Neutered/Spayed",
  "Trained", "Loves Fetch", "Hiker", "Couch Potato", "Social Butterfly",
];

type Errors = {
  agreement?: string;
  ownerName?: string;
  dogName?: string;
  breed?: string;
  age?: string;
};

function FieldError({ message }: { message?: string }) {
  const colors = useColors();
  if (!message) return null;
  return (
    <View style={styles.errorRow}>
      <Feather name="alert-circle" size={13} color={colors.destructive} />
      <Text style={[styles.errorText, { color: colors.destructive }]}>{message}</Text>
    </View>
  );
}

export default function OnboardingScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { setMyDog, setIsOnboarded } = useApp();

  const [step, setStep] = useState(0);
  const [ownerName, setOwnerName] = useState("");
  const [name, setName] = useState("");
  const [breed, setBreed] = useState("");
  const [age, setAge] = useState("");
  const [bio, setBio] = useState("");
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [extraPhotos, setExtraPhotos] = useState<string[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [errors, setErrors] = useState<Errors>({});
  const [agreed, setAgreed] = useState(false);
  const [hasReadAgreement, setHasReadAgreement] = useState(false);
  const agreementScrollRef = useRef<ScrollView>(null);

  const handleAgreementScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
    // Mark as read when user is within 24 px of the bottom
    if (
      layoutMeasurement.height + contentOffset.y >=
      contentSize.height - 24
    ) {
      if (!hasReadAgreement) setHasReadAgreement(true);
    }
  };

  const clearError = (field: keyof Errors) =>
    setErrors((prev) => ({ ...prev, [field]: undefined }));

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled) setImageUri(result.assets[0].uri);
  };

  const pickExtraPhoto = async () => {
    if (extraPhotos.length >= 3) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });
    if (!result.canceled) {
      setExtraPhotos((prev) => [...prev, result.assets[0].uri]);
    }
  };

  const removeExtraPhoto = (index: number) => {
    setExtraPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const toggleTag = (tag: string) =>
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );

  // Returns true if the current step passes validation
  const validateStep = (): boolean => {
    const next: Errors = {};

    if (step === 1) {
      if (!hasReadAgreement) {
        next.agreement =
          "Please scroll to the bottom of the agreement to confirm you have read it.";
      } else if (!agreed) {
        next.agreement =
          "You must check the box to accept the User Acceptance Agreement to register.";
      }
    }
    if (step === 2 && !ownerName.trim()) {
      next.ownerName = "Your name is required";
    }
    if (step === 3 && !name.trim()) {
      next.dogName = "Dog's name is required";
    }
    if (step === 4) {
      if (!breed) next.breed = "Please select a breed";
      if (!age.trim()) {
        next.age = "Age is required";
      } else if (isNaN(Number(age)) || Number(age) <= 0 || Number(age) > 30) {
        next.age = "Please enter a valid age (1–30)";
      }
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleNext = () => {
    if (!validateStep()) return;
    setStep((s) => s + 1);
  };

  const handleComplete = async () => {
    // Final defense-in-depth gate: cannot complete without accepting the agreement.
    if (!agreed || !hasReadAgreement) {
      setStep(1);
      setErrors({
        agreement:
          "You must read and accept the User Acceptance Agreement to register.",
      });
      return;
    }
    await setMyDog({
      name,
      breed,
      age: parseInt(age),
      bio: bio.trim() || `Hi, I'm ${name}! Nice to meet you!`,
      imageUri,
      ownerName,
      tags: selectedTags,
      photos: extraPhotos.length > 0 ? extraPhotos : undefined,
    });
    await setIsOnboarded(true);
    router.replace("/(tabs)");
  };

  const steps = [
    // Step 0 — welcome
    {
      title: "Welcome to PawMatch!",
      subtitle: "Find the perfect playdate or soulmate for your furry friend",
      content: (
        <View style={styles.welcomeContent}>
          <Text style={styles.paw}>🐾</Text>
          <View style={styles.feature}>
            <Feather name="heart" size={20} color={colors.primary} />
            <Text style={[styles.featureText, { color: colors.foreground }]}>Browse nearby dogs</Text>
          </View>
          <View style={styles.feature}>
            <Feather name="zap" size={20} color={colors.primary} />
            <Text style={[styles.featureText, { color: colors.foreground }]}>Swipe to match</Text>
          </View>
          <View style={styles.feature}>
            <Feather name="message-circle" size={20} color={colors.primary} />
            <Text style={[styles.featureText, { color: colors.foreground }]}>Connect with owners</Text>
          </View>
        </View>
      ),
    },
    // Step 1 — User Acceptance Agreement (gating)
    {
      title: "Before You Register",
      subtitle:
        "Please read and accept the User Acceptance Agreement to continue.",
      content: (
        <View style={styles.agreementContent}>
          <View
            style={[
              styles.agreementBox,
              {
                backgroundColor: colors.card,
                borderColor: errors.agreement
                  ? colors.destructive
                  : colors.border,
              },
            ]}
          >
            <ScrollView
              ref={agreementScrollRef}
              style={styles.agreementScroll}
              contentContainerStyle={styles.agreementScrollContent}
              showsVerticalScrollIndicator
              onScroll={handleAgreementScroll}
              scrollEventThrottle={32}
              nestedScrollEnabled
            >
              <AgreementContent />
            </ScrollView>
            {!hasReadAgreement && (
              <View
                pointerEvents="none"
                style={[
                  styles.scrollHint,
                  { backgroundColor: colors.background + "F2" },
                ]}
              >
                <Feather
                  name="chevron-down"
                  size={14}
                  color={colors.mutedForeground}
                />
                <Text
                  style={[
                    styles.scrollHintText,
                    { color: colors.mutedForeground },
                  ]}
                >
                  Scroll to the bottom to continue
                </Text>
              </View>
            )}
          </View>

          <TouchableOpacity
            activeOpacity={hasReadAgreement ? 0.7 : 1}
            onPress={() => {
              if (!hasReadAgreement) return;
              setAgreed((v) => !v);
              clearError("agreement");
            }}
            style={[
              styles.checkboxRow,
              {
                opacity: hasReadAgreement ? 1 : 0.55,
                backgroundColor: agreed
                  ? colors.primary + "12"
                  : colors.secondary,
                borderColor: errors.agreement
                  ? colors.destructive
                  : agreed
                    ? colors.primary
                    : colors.border,
              },
            ]}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: agreed, disabled: !hasReadAgreement }}
            accessibilityLabel="I have read and agree to the User Acceptance Agreement"
          >
            <View
              style={[
                styles.checkbox,
                {
                  backgroundColor: agreed ? colors.primary : "transparent",
                  borderColor: agreed ? colors.primary : colors.border,
                },
              ]}
            >
              {agreed && (
                <Feather name="check" size={14} color={colors.primaryForeground} />
              )}
            </View>
            <Text
              style={[styles.checkboxLabel, { color: colors.foreground }]}
            >
              I have read, understood, and{" "}
              <Text style={{ fontFamily: "Inter_700Bold" }}>agree</Text> to the
              PawMatch User Acceptance Agreement, Waiver of Liability, Assumption
              of Risk &amp; Indemnification Agreement. I confirm that I am at
              least 18 years old.
            </Text>
          </TouchableOpacity>

          <FieldError message={errors.agreement} />
        </View>
      ),
    },
    // Step 2 — owner name
    {
      title: "Tell us about yourself",
      subtitle: "Your dog's owner info",
      content: (
        <View style={styles.formContent}>
          <Text style={[styles.label, { color: colors.foreground }]}>Your name</Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: colors.input,
                color: colors.foreground,
                borderColor: errors.ownerName ? colors.destructive : colors.border,
              },
            ]}
            placeholder="e.g., Alex Smith"
            placeholderTextColor={colors.mutedForeground}
            value={ownerName}
            onChangeText={(v) => { setOwnerName(v); clearError("ownerName"); }}
          />
          <FieldError message={errors.ownerName} />
        </View>
      ),
    },
    // Step 3 — dog name
    {
      title: "Your Dog's Name",
      subtitle: "What do you call your furry friend?",
      content: (
        <View style={styles.formContent}>
          <Text style={[styles.label, { color: colors.foreground }]}>Dog's name</Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: colors.input,
                color: colors.foreground,
                borderColor: errors.dogName ? colors.destructive : colors.border,
              },
            ]}
            placeholder="e.g., Bella"
            placeholderTextColor={colors.mutedForeground}
            value={name}
            onChangeText={(v) => { setName(v); clearError("dogName"); }}
          />
          <FieldError message={errors.dogName} />
        </View>
      ),
    },
    // Step 4 — breed & age
    {
      title: "Breed & Age",
      subtitle: "Help others learn more about your pup",
      content: (
        <View style={styles.formContent}>
          <Text style={[styles.label, { color: colors.foreground }]}>Breed</Text>
          {errors.breed && (
            <View style={[styles.breedErrorBanner, { backgroundColor: colors.destructive + "15", borderColor: colors.destructive + "40" }]}>
              <Feather name="alert-circle" size={13} color={colors.destructive} />
              <Text style={[styles.errorText, { color: colors.destructive }]}>{errors.breed}</Text>
            </View>
          )}
          <ScrollView style={styles.breedList} showsVerticalScrollIndicator={false}>
            <View style={styles.breedGrid}>
              {BREEDS.map((b) => (
                <TouchableOpacity
                  key={b}
                  style={[
                    styles.breedPill,
                    {
                      backgroundColor: breed === b ? colors.primary : colors.secondary,
                      borderWidth: errors.breed ? 1 : 0,
                      borderColor: errors.breed && breed !== b ? colors.destructive + "30" : "transparent",
                    },
                  ]}
                  onPress={() => { setBreed(b); clearError("breed"); }}
                >
                  <Text
                    style={[
                      styles.breedPillText,
                      { color: breed === b ? colors.primaryForeground : colors.foreground },
                    ]}
                  >
                    {b}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>

          <Text style={[styles.label, { color: colors.foreground, marginTop: 12 }]}>Age (years)</Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: colors.input,
                color: colors.foreground,
                borderColor: errors.age ? colors.destructive : colors.border,
              },
            ]}
            placeholder="e.g., 2"
            placeholderTextColor={colors.mutedForeground}
            value={age}
            onChangeText={(v) => { setAge(v); clearError("age"); }}
            keyboardType="number-pad"
          />
          <FieldError message={errors.age} />
        </View>
      ),
    },
    // Step 5 — photo (optional)
    {
      title: "Add Photos",
      subtitle: "Show off your pup! (optional)",
      content: (
        <View style={styles.photoContent}>
          <TouchableOpacity style={styles.photoPickerWrapper} onPress={pickImage}>
            {imageUri ? (
              <Image source={{ uri: imageUri }} style={styles.photoPreview} />
            ) : (
              <View style={[styles.photoPlaceholder, { backgroundColor: colors.secondary }]}>
                <Feather name="camera" size={40} color={colors.primary} />
                <Text style={[styles.photoPlaceholderText, { color: colors.mutedForeground }]}>
                  Tap to add main photo
                </Text>
              </View>
            )}
          </TouchableOpacity>
          {imageUri && (
            <TouchableOpacity onPress={pickImage}>
              <Text style={[styles.changePhoto, { color: colors.primary }]}>Change main photo</Text>
            </TouchableOpacity>
          )}

          {/* Extra photos */}
          <View style={styles.extraPhotosSection}>
            <Text style={[styles.extraPhotosLabel, { color: colors.foreground }]}>
              More Photos{" "}
              <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>
                ({extraPhotos.length}/3)
              </Text>
            </Text>
            <View style={styles.extraPhotosRow}>
              {extraPhotos.map((uri, idx) => (
                <View key={idx} style={styles.extraPhotoWrapper}>
                  <Image source={{ uri }} style={styles.extraPhotoThumb} />
                  <TouchableOpacity
                    style={[styles.removeExtraBtn, { backgroundColor: colors.primary }]}
                    onPress={() => removeExtraPhoto(idx)}
                    hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  >
                    <Feather name="x" size={10} color="white" />
                  </TouchableOpacity>
                </View>
              ))}
              {extraPhotos.length < 3 && (
                <TouchableOpacity
                  style={[styles.addExtraPhotoBtn, { backgroundColor: colors.secondary, borderColor: colors.border }]}
                  onPress={pickExtraPhoto}
                >
                  <Feather name="plus" size={22} color={colors.primary} />
                </TouchableOpacity>
              )}
            </View>
          </View>

          <Text style={[styles.optionalHint, { color: colors.mutedForeground }]}>
            You can skip this and add photos later from your profile.
          </Text>
        </View>
      ),
    },
    // Step 6 — personality (optional)
    {
      title: "Personality",
      subtitle: "Tell us what makes your dog special (optional)",
      content: (
        <View style={styles.formContent}>
          <TextInput
            style={[
              styles.input,
              styles.bioInput,
              { backgroundColor: colors.input, color: colors.foreground, borderColor: colors.border },
            ]}
            placeholder={`Hi, I'm ${name || "a good doggo"}! I love...`}
            placeholderTextColor={colors.mutedForeground}
            value={bio}
            onChangeText={setBio}
            multiline
            maxLength={200}
          />
          <Text style={[styles.charCount, { color: colors.mutedForeground }]}>
            {bio.length}/200
          </Text>
          <Text style={[styles.label, { color: colors.foreground, marginTop: 8 }]}>Tags</Text>
          <View style={styles.tagGrid}>
            {TAGS.map((tag) => (
              <TouchableOpacity
                key={tag}
                style={[
                  styles.tagPill,
                  {
                    backgroundColor: selectedTags.includes(tag)
                      ? colors.primary
                      : colors.secondary,
                  },
                ]}
                onPress={() => toggleTag(tag)}
              >
                <Text
                  style={[
                    styles.tagPillText,
                    {
                      color: selectedTags.includes(tag)
                        ? colors.primaryForeground
                        : colors.foreground,
                    },
                  ]}
                >
                  {tag}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ),
    },
  ];

  const currentStep = steps[step];
  const isLast = step === steps.length - 1;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View
        style={[
          styles.container,
          {
            backgroundColor: colors.background,
            paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0),
            paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0),
          },
        ]}
      >
        {/* Progress bar */}
        <View style={styles.progressBar}>
          {steps.map((_, i) => (
            <View
              key={i}
              style={[
                styles.progressDot,
                { backgroundColor: i <= step ? colors.primary : colors.border, flex: 1 },
              ]}
            />
          ))}
        </View>

        <ScrollView
          style={styles.scrollArea}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={[styles.title, { color: colors.foreground }]}>
            {currentStep.title}
          </Text>
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
            {currentStep.subtitle}
          </Text>
          {currentStep.content}
        </ScrollView>

        <View style={styles.footer}>
          {step > 0 && (
            <TouchableOpacity
              style={[styles.backBtn, { borderColor: colors.border }]}
              onPress={() => { setErrors({}); setStep((s) => s - 1); }}
            >
              <Feather name="arrow-left" size={20} color={colors.foreground} />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[
              styles.nextBtn,
              { backgroundColor: colors.primary, flex: step > 0 ? 1 : undefined },
            ]}
            onPress={isLast ? handleComplete : handleNext}
          >
            <Text style={[styles.nextBtnText, { color: colors.primaryForeground }]}>
              {isLast ? "Find My Match!" : "Continue"}
            </Text>
            {!isLast && (
              <Feather name="arrow-right" size={18} color={colors.primaryForeground} />
            )}
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  progressBar: {
    flexDirection: "row",
    gap: 4,
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 8,
    height: 28,
  },
  progressDot: { height: 4, borderRadius: 2 },
  scrollArea: { flex: 1 },
  scrollContent: { paddingHorizontal: 24, paddingBottom: 16 },
  title: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    marginTop: 16,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    marginBottom: 24,
    lineHeight: 22,
  },

  // Welcome
  welcomeContent: { alignItems: "center", paddingTop: 16, gap: 16 },
  paw: { fontSize: 80, marginBottom: 8 },
  feature: { flexDirection: "row", alignItems: "center", gap: 12, width: "100%" },
  featureText: { fontSize: 16, fontFamily: "Inter_500Medium" },

  // Form
  formContent: { gap: 6 },
  label: { fontSize: 14, fontFamily: "Inter_600SemiBold", marginBottom: 2 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    fontFamily: "Inter_400Regular",
  },
  bioInput: { minHeight: 100, textAlignVertical: "top" },
  charCount: { fontSize: 12, textAlign: "right", fontFamily: "Inter_400Regular" },

  // Inline errors
  errorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 2,
  },
  errorText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  breedErrorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 6,
  },

  // Breed
  breedList: { maxHeight: 200 },
  breedGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  breedPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  breedPillText: { fontSize: 13, fontFamily: "Inter_500Medium" },

  // Tags
  tagGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tagPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  tagPillText: { fontSize: 12, fontFamily: "Inter_500Medium" },

  // Agreement
  agreementContent: { gap: 14, paddingBottom: 8 },
  agreementBox: {
    borderWidth: 1,
    borderRadius: 14,
    overflow: "hidden",
    height: 360,
  },
  agreementScroll: { flex: 1 },
  agreementScrollContent: { padding: 16 },
  scrollHint: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 8,
  },
  scrollHintText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 1,
  },
  checkboxLabel: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 19,
  },

  // Photo
  photoContent: { alignItems: "center", gap: 16, paddingTop: 8 },
  photoPickerWrapper: { width: 200, height: 200, borderRadius: 100, overflow: "hidden" },
  photoPreview: { width: "100%", height: "100%" },
  photoPlaceholder: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  photoPlaceholderText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  changePhoto: { fontSize: 14, fontFamily: "Inter_500Medium" },

  extraPhotosSection: { alignSelf: "stretch", gap: 8 },
  extraPhotosLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  extraPhotosRow: { flexDirection: "row", gap: 10, flexWrap: "wrap" },
  extraPhotoWrapper: { position: "relative" },
  extraPhotoThumb: { width: 80, height: 80, borderRadius: 10 },
  removeExtraBtn: {
    position: "absolute",
    top: -6,
    right: -6,
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  addExtraPhotoBtn: {
    width: 80,
    height: 80,
    borderRadius: 10,
    borderWidth: 1.5,
    borderStyle: "dashed",
    justifyContent: "center",
    alignItems: "center",
  },

  optionalHint: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    paddingHorizontal: 24,
    lineHeight: 18,
  },

  // Footer
  footer: {
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 16,
  },
  backBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  nextBtn: {
    flex: 1,
    height: 52,
    borderRadius: 26,
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
  },
  nextBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
});
