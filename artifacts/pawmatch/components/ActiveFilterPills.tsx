import React from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import {
  DEFAULT_FILTERS,
  type DogFilters,
} from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

interface Pill {
  key: string;
  label: string;
  onRemove: () => void;
}

interface Props {
  filters: DogFilters;
  setFilters: (f: DogFilters) => void;
  style?: StyleProp<ViewStyle>;
}

export function buildActivePills(
  filters: DogFilters,
  setFilters: (f: DogFilters) => void
): Pill[] {
  const pills: Pill[] = [];

  if (filters.maxDistance !== DEFAULT_FILTERS.maxDistance) {
    pills.push({
      key: "distance",
      label: `Within ${filters.maxDistance} mi`,
      onRemove: () =>
        setFilters({ ...filters, maxDistance: DEFAULT_FILTERS.maxDistance }),
    });
  }

  if (
    filters.minAge !== DEFAULT_FILTERS.minAge ||
    filters.maxAge !== DEFAULT_FILTERS.maxAge
  ) {
    pills.push({
      key: "age",
      label: `${filters.minAge}–${filters.maxAge} yrs`,
      onRemove: () =>
        setFilters({
          ...filters,
          minAge: DEFAULT_FILTERS.minAge,
          maxAge: DEFAULT_FILTERS.maxAge,
        }),
    });
  }

  for (const breed of filters.breeds) {
    pills.push({
      key: `breed:${breed}`,
      label: breed,
      onRemove: () =>
        setFilters({
          ...filters,
          breeds: filters.breeds.filter((b) => b !== breed),
        }),
    });
  }

  return pills;
}

export function ActiveFilterPills({ filters, setFilters, style }: Props) {
  const colors = useColors();
  const pills = buildActivePills(filters, setFilters);

  if (pills.length === 0) return null;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      style={style}
    >
      {pills.map((pill) => (
        <View
          key={pill.key}
          style={[
            styles.pill,
            {
              backgroundColor: colors.card,
              borderColor: colors.primary + "55",
            },
          ]}
        >
          <Text
            style={[styles.pillText, { color: colors.primary }]}
            numberOfLines={1}
          >
            {pill.label}
          </Text>
          <TouchableOpacity
            onPress={pill.onRemove}
            hitSlop={8}
            accessibilityLabel={`Remove ${pill.label} filter`}
            style={[
              styles.removeBtn,
              { backgroundColor: colors.primary + "22" },
            ]}
          >
            <Text style={[styles.removeText, { color: colors.primary }]}>
              ✕
            </Text>
          </TouchableOpacity>
        </View>
      ))}
      {pills.length >= 2 && (
        <TouchableOpacity
          onPress={() => setFilters(DEFAULT_FILTERS)}
          hitSlop={8}
          accessibilityLabel="Clear all filters"
          style={[
            styles.clearAllPill,
            {
              backgroundColor: colors.primary,
              borderColor: colors.primary,
            },
          ]}
        >
          <Text style={[styles.clearAllText, { color: colors.card }]}>
            Clear all
          </Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: 12,
    gap: 8,
    alignItems: "center",
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingLeft: 12,
    paddingRight: 4,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  pillText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  removeBtn: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  removeText: {
    fontSize: 11,
    fontFamily: "Inter_700Bold",
    lineHeight: 12,
  },
  clearAllPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  clearAllText: {
    fontSize: 12,
    fontFamily: "Inter_700Bold",
  },
});
