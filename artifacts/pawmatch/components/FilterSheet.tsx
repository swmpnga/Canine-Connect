import React, { useMemo, useRef, useState } from "react";
import {
  type LayoutChangeEvent,
  Modal,
  PanResponder,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  DEFAULT_FILTERS,
  SAMPLE_DOGS,
  filterDogs,
  useApp,
  type DogFilters,
} from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

const MIN_DISTANCE = 0.5;
const MAX_DISTANCE = 10;
const MIN_AGE = 0;
const MAX_AGE = 30;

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
  // Use refs for layout + onChange so the PanResponder closure always reads the
  // latest values. Using state here would freeze them inside the responder
  // created on first render and the slider would not move.
  const layoutRef = useRef({ width: 0, pageX: 0 });
  const viewRef = useRef<View>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const [, forceRender] = useState(0);

  const clampToStep = (raw: number) => {
    const clamped = Math.max(min, Math.min(max, raw));
    const stepped = Math.round((clamped - min) / step) * step + min;
    return Math.max(min, Math.min(max, Number(stepped.toFixed(2))));
  };

  const updateFromPageX = (pageX: number) => {
    const { width, pageX: layoutX } = layoutRef.current;
    if (width <= 0) return;
    const x = pageX - layoutX;
    const ratio = Math.max(0, Math.min(1, x / width));
    onChangeRef.current(clampToStep(min + ratio * (max - min)));
  };

  const onLayout = (e: LayoutChangeEvent) => {
    layoutRef.current.width = e.nativeEvent.layout.width;
    viewRef.current?.measureInWindow((x) => {
      layoutRef.current.pageX = x;
      forceRender((n) => n + 1);
    });
  };

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onStartShouldSetPanResponderCapture: () => true,
        onMoveShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponderCapture: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (e) => updateFromPageX(e.nativeEvent.pageX),
        onPanResponderMove: (e) => updateFromPageX(e.nativeEvent.pageX),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const pct = ((value - min) / (max - min)) * 100;

  return (
    <View
      ref={viewRef}
      style={styles.sliderRoot}
      onLayout={onLayout}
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

interface AgeFieldProps {
  label: string;
  value: number;
  onChange: (v: number) => void;
  bg: string;
  fg: string;
  accent: string;
  border: string;
  muted: string;
}

function AgeField({
  label,
  value,
  onChange,
  bg,
  fg,
  accent,
  border,
  muted,
}: AgeFieldProps) {
  const [text, setText] = useState(String(value));

  React.useEffect(() => {
    setText(String(value));
  }, [value]);

  const commit = (raw: string) => {
    const trimmed = raw.trim();
    if (trimmed === "") {
      setText(String(value));
      return;
    }
    const n = parseInt(trimmed, 10);
    if (Number.isNaN(n)) {
      setText(String(value));
      return;
    }
    const clamped = Math.max(MIN_AGE, Math.min(MAX_AGE, n));
    onChange(clamped);
    setText(String(clamped));
  };

  const step = (delta: number) => {
    const next = Math.max(MIN_AGE, Math.min(MAX_AGE, value + delta));
    onChange(next);
  };

  return (
    <View style={styles.ageBox}>
      <Text style={[styles.ageLabel, { color: muted }]}>{label}</Text>
      <View style={[styles.stepper, { backgroundColor: bg, borderColor: border }]}>
        <TouchableOpacity
          style={styles.stepBtn}
          onPress={() => step(-1)}
          accessibilityLabel={`Decrease ${label}`}
        >
          <Text style={[styles.stepText, { color: accent }]}>−</Text>
        </TouchableOpacity>
        <TextInput
          style={[styles.ageInput, { color: fg }]}
          value={text}
          onChangeText={(v) => setText(v.replace(/[^0-9]/g, "").slice(0, 2))}
          onBlur={() => commit(text)}
          onSubmitEditing={() => commit(text)}
          keyboardType="number-pad"
          returnKeyType="done"
          maxLength={2}
          selectTextOnFocus
          accessibilityLabel={`${label} age`}
        />
        <TouchableOpacity
          style={styles.stepBtn}
          onPress={() => step(1)}
          accessibilityLabel={`Increase ${label}`}
        >
          <Text style={[styles.stepText, { color: accent }]}>+</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export function FilterSheet({
  visible,
  initial,
  onApply,
  onClose,
}: FilterSheetProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { userLocation } = useApp();
  const [draft, setDraft] = useState<DogFilters>(initial);

  // Reset draft when sheet opens with new initial values
  React.useEffect(() => {
    if (visible) setDraft(initial);
  }, [visible, initial]);

  const allBreeds = useMemo(
    () => Array.from(new Set(SAMPLE_DOGS.map((d) => d.breed))).sort(),
    []
  );

  const matchCount = useMemo(
    () => filterDogs(SAMPLE_DOGS, draft, userLocation).length,
    [draft, userLocation]
  );

  const toggleBreed = (b: string) => {
    setDraft((d) => ({
      ...d,
      breeds: d.breeds.includes(b)
        ? d.breeds.filter((x) => x !== b)
        : [...d.breeds, b],
    }));
  };

  const setMinAge = (n: number) => {
    setDraft((d) => ({ ...d, minAge: Math.min(n, d.maxAge) }));
  };
  const setMaxAge = (n: number) => {
    setDraft((d) => ({ ...d, maxAge: Math.max(n, d.minAge) }));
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
          keyboardShouldPersistTaps="handled"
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
              <AgeField
                label="Min"
                value={draft.minAge}
                onChange={setMinAge}
                bg={colors.secondary}
                fg={colors.foreground}
                accent={colors.primary}
                border={colors.border}
                muted={colors.mutedForeground}
              />
              <AgeField
                label="Max"
                value={draft.maxAge}
                onChange={setMaxAge}
                bg={colors.secondary}
                fg={colors.foreground}
                accent={colors.primary}
                border={colors.border}
                muted={colors.mutedForeground}
              />
            </View>
            <Text style={[styles.helperText, { color: colors.mutedForeground }]}>
              Tap a number to type, or use − / + to adjust. Range {MIN_AGE}–{MAX_AGE} years.
            </Text>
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
            style={[
              styles.applyBtn,
              { backgroundColor: colors.primary, opacity: matchCount === 0 ? 0.45 : 1 },
            ]}
            disabled={matchCount === 0}
            onPress={() => {
              onApply(draft);
              onClose();
            }}
          >
            <Text style={styles.applyText}>
              {matchCount === 0
                ? "No dogs match"
                : `See ${matchCount} ${matchCount === 1 ? "dog" : "dogs"}`}
            </Text>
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
    height: 44,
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
    width: 24,
    height: 24,
    borderRadius: 12,
    marginLeft: -12,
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
    borderWidth: 1,
    paddingHorizontal: 4,
    height: 48,
  },
  stepBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
  },
  stepText: { fontSize: 22, fontFamily: "Inter_600SemiBold", lineHeight: 24 },
  ageInput: {
    flex: 1,
    height: 36,
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    textAlign: "center",
    padding: 0,
  },
  helperText: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    marginTop: 8,
  },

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
