import { Colors, Fonts, getAvatarColorForLetter } from "@/constants/Color";
import { InitialAvatarProps } from "@/types";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

export default function InitialAvatar({ name, size = 56, containerStyle }: InitialAvatarProps) {
  const letter = (name || "U").trim().charAt(0).toUpperCase() || "U";
  const backgroundColor = getAvatarColorForLetter(letter);
  const fontSize = Math.max(16, Math.min(24, size * 0.45));

  // Extract backgroundColor from containerStyle if it exists, but we'll override it
  const { backgroundColor: _, ...restContainerStyle } = containerStyle || {};
  
  const dynamicStyles = {
    width: size,
    height: size,
    borderRadius: size / 2,
    backgroundColor,
  };

  const dynamicTextStyles = {
    fontSize,
  };
  
  return (
    <View
      style={[
        styles.avatar,
        dynamicStyles,
        restContainerStyle,
      ]}
    >
      <Text
        style={[
          styles.initial,
          dynamicTextStyles,
        ]}
      >
        {letter}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    justifyContent: "center",
    alignItems: "center",
  },
  initial: {
    color: Colors.white,
    fontFamily: Fonts.title,
    fontWeight: "700",
  },
});

