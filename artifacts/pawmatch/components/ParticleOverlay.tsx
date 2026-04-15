import React, { useEffect, useRef, useState } from "react";
import { Animated, Dimensions, StyleSheet, View } from "react-native";

const { width: W, height: H } = Dimensions.get("window");

export type EffectType = "hearts" | "bones" | "leash";

// ─── Hearts ──────────────────────────────────────────────────────────────────
function HeartBurst({ onDone }: { onDone: () => void }) {
  const COUNT = 10;
  const [data] = useState(() =>
    Array.from({ length: COUNT }, () => ({
      x: W * 0.2 + Math.random() * W * 0.6,
      startY: H * 0.7,
      travelY: 180 + Math.random() * 140,
      offsetX: (Math.random() - 0.5) * 80,
      size: 18 + Math.random() * 18,
      duration: 750 + Math.random() * 450,
      delay: Math.random() * 220,
      rot: (Math.random() - 0.5) * 50,
    }))
  );
  const anims = useRef(data.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    Animated.parallel(
      data.map((d, i) =>
        Animated.timing(anims[i], {
          toValue: 1,
          duration: d.duration,
          delay: d.delay,
          useNativeDriver: true,
        })
      )
    ).start(() => onDone());
  }, []);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {data.map((d, i) => {
        const translateY = anims[i].interpolate({
          inputRange: [0, 1],
          outputRange: [0, -d.travelY],
        });
        const translateX = anims[i].interpolate({
          inputRange: [0, 1],
          outputRange: [0, d.offsetX],
        });
        const opacity = anims[i].interpolate({
          inputRange: [0, 0.55, 1],
          outputRange: [1, 1, 0],
        });
        const scale = anims[i].interpolate({
          inputRange: [0, 0.12, 1],
          outputRange: [0.2, 1.3, 1],
        });
        return (
          <Animated.Text
            key={i}
            style={{
              position: "absolute",
              left: d.x,
              top: d.startY,
              fontSize: d.size,
              opacity,
              transform: [
                { translateY },
                { translateX },
                { scale },
                { rotate: `${d.rot}deg` },
              ],
            }}
          >
            ❤️
          </Animated.Text>
        );
      })}
    </View>
  );
}

// ─── Bones / Biscuits ────────────────────────────────────────────────────────
function BoneStamp({ onDone }: { onDone: () => void }) {
  const COUNT = 9;
  const [data] = useState(() =>
    Array.from({ length: COUNT }, (_, i) => ({
      x: 30 + Math.random() * (W - 80),
      y: H * 0.08 + Math.random() * (H * 0.62),
      size: 24 + Math.random() * 20,
      rot: (Math.random() - 0.5) * 70,
      delay: i * 55,
    }))
  );
  const anims = useRef(data.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    Animated.parallel(
      data.map((d, i) =>
        Animated.sequence([
          Animated.delay(d.delay),
          Animated.timing(anims[i], {
            toValue: 1,
            duration: 520,
            useNativeDriver: true,
          }),
        ])
      )
    ).start(() => onDone());
  }, []);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {data.map((d, i) => {
        const scale = anims[i].interpolate({
          inputRange: [0, 0.18, 0.45, 0.7, 1],
          outputRange: [0, 1.7, 1.1, 1, 0],
        });
        const opacity = anims[i].interpolate({
          inputRange: [0, 0.08, 0.65, 1],
          outputRange: [0, 1, 1, 0],
        });
        return (
          <Animated.Text
            key={i}
            style={{
              position: "absolute",
              left: d.x,
              top: d.y,
              fontSize: d.size,
              opacity,
              transform: [{ scale }, { rotate: `${d.rot}deg` }],
            }}
          >
            🦴
          </Animated.Text>
        );
      })}
    </View>
  );
}

// ─── Leash Walk-Off ──────────────────────────────────────────────────────────
function LeashWalkOff({ onDone }: { onDone: () => void }) {
  const dogX = useRef(new Animated.Value(W * 0.1)).current;
  const bobY = useRef(new Animated.Value(0)).current;
  const leashScale = useRef(new Animated.Value(0)).current;

  // Pawprint data: placed in the wake path of the dog
  const COUNT = 5;
  const [prints] = useState(() =>
    Array.from({ length: COUNT }, (_, i) => ({
      x: W * 0.1 + i * (W * 0.14),
      y: H * 0.76 + (i % 2 === 0 ? 10 : -8),
      delay: 120 + i * 140,
    }))
  );
  const printAnims = useRef(prints.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    Animated.parallel([
      // Dog walks right and off screen
      Animated.timing(dogX, {
        toValue: W * 1.25,
        duration: 1300,
        useNativeDriver: true,
      }),
      // Bob up-down as it walks
      Animated.loop(
        Animated.sequence([
          Animated.timing(bobY, {
            toValue: -10,
            duration: 180,
            useNativeDriver: true,
          }),
          Animated.timing(bobY, {
            toValue: 2,
            duration: 180,
            useNativeDriver: true,
          }),
        ]),
        { iterations: 4 }
      ),
      // Leash rope grows then fades
      Animated.sequence([
        Animated.timing(leashScale, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.delay(600),
        Animated.timing(leashScale, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
      ]),
      // Pawprints stamp into existence one by one
      ...printAnims.map((anim, i) =>
        Animated.sequence([
          Animated.delay(prints[i].delay),
          Animated.timing(anim, {
            toValue: 1,
            duration: 350,
            useNativeDriver: true,
          }),
        ])
      ),
    ]).start(() => onDone());
  }, []);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* Pawprints left behind */}
      {prints.map((p, i) => {
        const opacity = printAnims[i].interpolate({
          inputRange: [0, 0.2, 0.6, 1],
          outputRange: [0, 1, 1, 0],
        });
        const scale = printAnims[i].interpolate({
          inputRange: [0, 0.25, 1],
          outputRange: [0, 1.4, 1],
        });
        return (
          <Animated.Text
            key={i}
            style={{
              position: "absolute",
              left: p.x,
              top: p.y,
              fontSize: 18,
              opacity,
              transform: [{ scale }],
            }}
          >
            🐾
          </Animated.Text>
        );
      })}

      {/* The dog walking off */}
      <Animated.Text
        style={{
          position: "absolute",
          top: H * 0.7,
          left: 0,
          fontSize: 52,
          transform: [{ translateX: dogX }, { translateY: bobY }],
        }}
      >
        🐕
      </Animated.Text>

      {/* Leash rope (wavy line) leading off */}
      <Animated.Text
        style={{
          position: "absolute",
          top: H * 0.74,
          left: W * 0.04,
          fontSize: 28,
          opacity: leashScale,
          transform: [{ scaleX: leashScale }],
        }}
      >
        〰️〰️〰️
      </Animated.Text>
    </View>
  );
}

// ─── Public export ────────────────────────────────────────────────────────────
interface ParticleOverlayProps {
  effect: EffectType;
  onDone: () => void;
}

export function ParticleOverlay({ effect, onDone }: ParticleOverlayProps) {
  if (effect === "hearts") return <HeartBurst onDone={onDone} />;
  if (effect === "bones") return <BoneStamp onDone={onDone} />;
  if (effect === "leash") return <LeashWalkOff onDone={onDone} />;
  return null;
}
