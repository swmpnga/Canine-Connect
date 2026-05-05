import React, { useMemo, useRef, useState } from "react";
import {
  Modal,
  PanResponder,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  DEFAULT_FILTERS,
  SAMPLE_DOGS,
  type DogFilters,
} from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

const MIN_DISTANCE = 0.5;
const MAX_DISTANCE = 10;
const MIN_AGE = 0;
const MAX_AGE = 15;

interface SliderProps {
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  color: string;
  trackColor: string;
}

function Slider({
  value,
  min,
  max,
  step,
  onChange,
  color,
  trackColor,
}: SliderProps) {
  const [width, setWidth] = useState(0);

  const clampToStep = (raw: number) => {
    const clamped = Math.max(min, Math.min(max, raw));
    const stepped = Math.round((clamped - min) / step) * step + min;
    return Math.max(min, Math.min(max, Number(stepped.toFixed(2))));
  };

  const updateFromX = (x: number) => {
    if (width <= 0) return;
    const ratio = Math.max(0, Math.min(1, x / width));
    onChange(clampToStep(min + ratio * (max - min)));
  };

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => updateFromX(e.nativeEvent.locationX),
      onPanResponderMove: (e) => updateFromX(e.nativeEvent.locationX),
    })
  ).current;

  const pct = ((value - min) / (max - min)) * 100;

  return (
    <View
      style={styles.sliderRoot}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      {...responder.panHandlers}
    >
      <View style={[styles.sliderTrack, { backgroundColor: trackColor }]} />
      <View
        style={[
          styles.sliderFill,
          { backgroundColor: color, width: `${pct}%` },
        ]}
      />
      <View
        style={[
          styles.sliderThumb,
          { backgroundColor: color, left: `${pct}%` },
        ]}
      />
    </View>
  );
}

interface FilterSheetProps {
  visible: boolean;
  initial: DogFilters;
  onApply: (f: DogFilters) => void;
  onClose: () => void;
}

export function FilterSheet({
  visible,
  initial,
  onApply,
  onClose,
}: FilterSheetProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState<DogFilters>(initial);

  // Reset draft when sheet opens with new initial values
  React.useEffect(() => {
    if (visible) setDraft(initial);
  }, [visible, initial]);

  const allBreeds = useMemo(
    () => Array.from(new Set(SAMPLE_DOGS.map((d) => d.breed))).sort(),
    []
  );

  const toggleBreed = (b: string) => {
    setDraft((d) => ({
      ...d,
      breeds: d.breeds.includes(b)
        ? d.breeds.filter((x) => x !== b)
        : [...d.breeds, b],
    }));
  };

  const stepAge = (key: "minAge" | "maxAge", delta: number) => {
    setDraft((d) => {
      const next = Math.max(MIN_AGE, Math.min(MAX_AGE, d[key] + delta));
      if (key === "minAge" && next > d.maxAge) return d;
      if (key === "maxAge" && next < d.minAge) return d;
      return { ...d, [key]: next };
    });
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        <View
          style={[
            styles.header,
            {
              paddingTop: insets.top + 12,
              borderBottomColor: colors.border,
            },
          ]}
        >
          <TouchableOpacity onPress={onClose} hitSlop={10}>
            <Text style={[styles.headerCancel, { color: colors.mutedForeground }]}>
              Cancel
            </Text>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>
            Filters
          </Text>
          <TouchableOpacity
            onPress={() => setDraft(DEFAULT_FILTERS)}
            hitSlop={10}
          >
            <Text style={[styles.headerCancel, { color: colors.primary }]}>
              Reset
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Distance */}
          <View style={styles.section}>
            <View style={styles.sectionHead}>
              <Text style={[styles.sectionLabel, { color: colors.foreground }]}>
                Distance
              </Text>
              <Text style={[styles.sectionValue, { color: colors.primary }]}>
                {draft.maxDistance >= MAX_DISTANCE
                  ? "Any distance"
                  : `Within ${draft.maxDistance} mi`}
              </Text>
            </View>
            <Slider
              value={draft.maxDistance}
              min={MIN_DISTANCE}
              max={MAX_DISTANCE}
              step={0.5}
              onChange={(v) => setDraft((d) => ({ ...d, maxDistance: v }))}
              color={colors.primary}
              trackColor={colors.border}
            />
            <View style={styles.sliderScale}>
              <Text style={[styles.scaleText, { color: colors.mutedForeground }]}>
                {MIN_DISTANCE} mi
              </Text>
              <Text style={[styles.scaleText, { color: colors.mutedForeground }]}>
                {MAX_DISTANCE}+ mi
              </Text>
            </View>
          </View>

          {/* Age */}
          <View style={styles.section}>
            <View style={styles.sectionHead}>
              <Text style={[styles.sectionLabel, { color: colors.foreground }]}>
                Age range
              </Text>
              <Text style={[styles.sectionValue, { color: colors.primary }]}>
                {draft.minAge === MIN_AGE && draft.maxAge >= MAX_AGE
                  ? "Any age"
                  : `${draft.minAge} – ${draft.maxAge} yrs`}
              </Text>
            </View>
            <View style={styles.ageRow}>
              <View style={styles.ageBox}>
                <Text style={[styles.ageLabel, { color: colors.mutedForeground }]}>
                  Min
                </Text>
                <View
                  style={[
                    styles.stepper,
                    { backgroundColor: colors.secondary },
                  ]}
                >
                  <TouchableOpacity
                    style={styles.stepBtn}
                    onPress={() => stepAge("minAge", -1)}
                  >
                    <Text style={[styles.stepText, { color: colors.primary }]}>
                      −
                    </Text>
                  </TouchableOpacity>
                  <Text
                    style={[styles.stepValue, { color: colors.foreground }]}
                  >
                    {draft.minAge}
                  </Text>
                  <TouchableOpacity
                    style={styles.stepBtn}
                    onPress={() => stepAge("minAge", 1)}
                  >
                    <Text style={[styles.stepText, { color: colors.primary }]}>
                      +
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
              <View style={styles.ageBox}>
                <Text style={[styles.ageLabel, { color: colors.mutedForeground }]}>
                  Max
                </Text>
                <View
                  style={[
                    styles.stepper,
                    { backgroundColor: colors.secondary },
                  ]}
                >
                  <TouchableOpacity
                    style={styles.stepBtn}
                    onPress={() => stepAge("maxAge", -1)}
                  >
                    <Text style={[styles.stepText, { color: colors.primary }]}>
                      −
                    </Text>
                  </TouchableOpacity>
                  <Text
                    style={[styles.stepValue, { color: colors.foreground }]}
                  >
                    {draft.maxAge}
                  </Text>
                  <TouchableOpacity
                    style={styles.stepBtn}
                    onPress={() => stepAge("maxAge", 1)}
                  >
                    <Text style={[styles.stepText, { color: colors.primary }]}>
                      +
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </View>

          {/* Breeds */}
          <View style={styles.section}>
            <View style={styles.sectionHead}>
              <Text style={[styles.sectionLabel, { color: colors.foreground }]}>
                Breeds
              </Text>
              <Text style={[styles.sectionValue, { color: colors.primary }]}>
                {draft.breeds.length === 0
                  ? "All breeds"
                  : `${draft.breeds.length} selected`}
              </Text>
            </View>
            <View style={styles.breedWrap}>
              {allBreeds.map((breed) => {
                const selected = draft.breeds.includes(breed);
                return (
                  <TouchableOpacity
                    key={breed}
                    onPress={() => toggleBreed(breed)}
                    style={[
                      styles.breedChip,
                      {
                        backgroundColor: selected
                          ? colors.primary
                          : colors.secondary,
                        borderColor: selected
                          ? colors.primary
                          : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.breedChipText,
                        {
                          color: selected ? "white" : colors.foreground,
                        },
                      ]}
                    >
                      {breed}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </ScrollView>

        <View
          style={[
            styles.applyBar,
            {
              backgroundColor: colors.card,
              borderTopColor: colors.border,
              paddingBottom: insets.bottom + 12,
            },
          ]}
        >
          <TouchableOpacity
            style={[styles.applyBtn, { backgroundColor: colors.primary }]}
            onPress={() => {
              onApply(draft);
              onClose();
            }}
          >
            <Text style={styles.applyText}>Apply filters</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  headerCancel: { fontSize: 15, fontFamily: "Inter_500Medium" },

  section: { marginBottom: 28 },
  sectionHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    marginBottom: 14,
  },
  sectionLabel: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  sectionValue: { fontSize: 14, fontFamily: "Inter_600SemiBold" },

  sliderRoot: {
    height: 36,
    justifyContent: "center",
  },
  sliderTrack: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 4,
    borderRadius: 2,
  },
  sliderFill: {
    position: "absolute",
    left: 0,
    height: 4,
    borderRadius: 2,
  },
  sliderThumb: {
    position: "absolute",
    width: 22,
    height: 22,
    borderRadius: 11,
    marginLeft: -11,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  sliderScale: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 6,
  },
  scaleText: { fontSize: 11, fontFamily: "Inter_400Regular" },

  ageRow: { flexDirection: "row", gap: 14 },
  ageBox: { flex: 1 },
  ageLabel: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 6,
  },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 12,
    paddingHorizontal: 6,
    height: 44,
  },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  stepText: { fontSize: 20, fontFamily: "Inter_600SemiBold", lineHeight: 22 },
  stepValue: { fontSize: 16, fontFamily: "Inter_600SemiBold" },

  breedWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  breedChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
  },
  breedChipText: { fontSize: 13, fontFamily: "Inter_500Medium" },

  applyBar: {
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  applyBtn: {
    height: 50,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
  },
  applyText: { color: "white", fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
