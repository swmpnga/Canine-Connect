import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  FlatList,
  Image,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export interface PhotoLightboxProps {
  photos: string[];
  initialIndex: number;
  onClose: (lastIndex: number) => void;
}

export function PhotoLightbox({ photos, initialIndex, onClose }: PhotoLightboxProps) {
  const insets = useSafeAreaInsets();
  const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");
  const listRef = useRef<FlatList<string>>(null);
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, []);

  useEffect(() => {
    if (listRef.current && photos.length > 0) {
      listRef.current.scrollToIndex({ index: initialIndex, animated: false });
    }
  }, [initialIndex]);

  const handleClose = () => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 180,
      useNativeDriver: true,
    }).start(() => onClose(currentIndex));
  };

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: Array<{ index: number | null }> }) => {
      if (viewableItems.length > 0 && viewableItems[0].index != null) {
        setCurrentIndex(viewableItems[0].index);
      }
    }
  ).current;

  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 50 }).current;

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <Animated.View style={[styles.lbOverlay, { opacity: fadeAnim }]}>
        <TouchableOpacity
          style={[styles.lbClose, { top: insets.top + 12 }]}
          onPress={handleClose}
          hitSlop={12}
        >
          <Text style={styles.lbCloseText}>✕</Text>
        </TouchableOpacity>

        {photos.length > 1 && (
          <View style={[styles.lbCounter, { top: insets.top + 16 }]}>
            <Text style={styles.lbCounterText}>
              {currentIndex + 1} / {photos.length}
            </Text>
          </View>
        )}

        <FlatList
          ref={listRef}
          data={photos}
          horizontal
          pagingEnabled
          keyExtractor={(uri, i) => `${uri}-${i}`}
          showsHorizontalScrollIndicator={false}
          getItemLayout={(_, index) => ({
            length: SCREEN_W,
            offset: SCREEN_W * index,
            index,
          })}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={viewabilityConfig}
          renderItem={({ item }) => (
            <TouchableWithoutFeedback onPress={handleClose}>
              <View style={{ width: SCREEN_W, height: SCREEN_H, justifyContent: "center" }}>
                <Image
                  source={{ uri: item }}
                  style={{ width: SCREEN_W, height: SCREEN_H }}
                  resizeMode="contain"
                />
              </View>
            </TouchableWithoutFeedback>
          )}
        />

        {photos.length > 1 && (
          <View style={[styles.lbDots, { bottom: insets.bottom + 24 }]}>
            {photos.map((_, i) => (
              <View
                key={i}
                style={[
                  styles.lbDot,
                  { opacity: i === currentIndex ? 1 : 0.35 },
                ]}
              />
            ))}
          </View>
        )}
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  lbOverlay: {
    flex: 1,
    backgroundColor: "#000",
    justifyContent: "center",
  },
  lbClose: {
    position: "absolute",
    right: 16,
    zIndex: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "center",
    alignItems: "center",
  },
  lbCloseText: {
    color: "#fff",
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  lbCounter: {
    position: "absolute",
    alignSelf: "center",
    zIndex: 10,
    backgroundColor: "rgba(0,0,0,0.45)",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  lbCounterText: {
    color: "#fff",
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  lbDots: {
    position: "absolute",
    alignSelf: "center",
    flexDirection: "row",
    gap: 6,
    zIndex: 10,
  },
  lbDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#fff",
  },
});
