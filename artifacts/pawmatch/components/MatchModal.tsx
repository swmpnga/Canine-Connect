import React, { useEffect, useRef } from "react";
import {
  Animated,
  Image,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useColors } from "@/hooks/useColors";
import type { DogProfile, MyDog } from "@/context/AppContext";

interface MatchModalProps {
  visible: boolean;
  dog: DogProfile | null;
  myDog: MyDog | null;
  onClose: () => void;
  onMessage: () => void;
}

export function MatchModal({
  visible,
  dog,
  myDog,
  onClose,
  onMessage,
}: MatchModalProps) {
  const colors = useColors();
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 50,
          friction: 7,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      scaleAnim.setValue(0);
      opacityAnim.setValue(0);
    }
  }, [visible]);

  if (!dog) return null;

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <Animated.View
          style={[
            styles.container,
            { backgroundColor: colors.card, opacity: opacityAnim, transform: [{ scale: scaleAnim }] },
          ]}
        >
          <View style={[styles.heartBg, { backgroundColor: colors.primary + "20" }]}>
            <Text style={styles.matchTitle}>It's a Match!</Text>
            <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
              You and {dog.name} liked each other
            </Text>

            <View style={styles.photos}>
              <View style={[styles.photoWrapper, { borderColor: colors.primary }]}>
                {myDog?.imageUri ? (
                  <Image source={{ uri: myDog.imageUri }} style={styles.photo} />
                ) : (
                  <View style={[styles.photoPlaceholder, { backgroundColor: colors.secondary }]}>
                    <Text style={styles.photoPlaceholderText}>
                      {myDog?.name?.charAt(0) || "?"}
                    </Text>
                  </View>
                )}
              </View>
              <View style={styles.heartCenter}>
                <Text style={styles.heart}>♥</Text>
              </View>
              <View style={[styles.photoWrapper, { borderColor: colors.primary }]}>
                <Image source={{ uri: dog.imageUri }} style={styles.photo} />
              </View>
            </View>

            <Text style={[styles.dogNames, { color: colors.foreground }]}>
              {myDog?.name || "You"} & {dog.name}
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.messageBtn, { backgroundColor: colors.primary }]}
            onPress={onMessage}
          >
            <Text style={[styles.messageBtnText, { color: colors.primaryForeground }]}>
              Send a Woof
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.keepSwipingBtn} onPress={onClose}>
            <Text style={[styles.keepSwipingText, { color: colors.mutedForeground }]}>
              Keep Sniffing
            </Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
  },
  container: {
    width: "85%",
    borderRadius: 24,
    overflow: "hidden",
    alignItems: "center",
  },
  heartBg: {
    width: "100%",
    alignItems: "center",
    paddingTop: 32,
    paddingBottom: 24,
    paddingHorizontal: 24,
  },
  matchTitle: {
    fontSize: 32,
    fontFamily: "Inter_700Bold",
    color: "#FF6B6B",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    marginBottom: 24,
    textAlign: "center",
  },
  photos: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  photoWrapper: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    overflow: "hidden",
  },
  photo: {
    width: "100%",
    height: "100%",
  },
  photoPlaceholder: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  photoPlaceholderText: {
    fontSize: 36,
    fontFamily: "Inter_700Bold",
    color: "#FF6B6B",
  },
  heartCenter: {
    marginHorizontal: -8,
    zIndex: 1,
  },
  heart: {
    fontSize: 32,
    color: "#FF6B6B",
  },
  dogNames: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
  },
  messageBtn: {
    width: "80%",
    paddingVertical: 14,
    borderRadius: 30,
    alignItems: "center",
    marginBottom: 12,
  },
  messageBtnText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  keepSwipingBtn: {
    paddingVertical: 12,
    marginBottom: 20,
  },
  keepSwipingText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
});
