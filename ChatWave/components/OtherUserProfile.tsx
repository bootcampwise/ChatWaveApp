import { Colors, Fonts } from "@/constants/Color";
import React from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from "react-native";

export interface OtherUserProfileData {
  userId: string;
  userName: string;
  photoURL?: string | null;
  bio?: string | null;
  email?: string | null;
  phoneNumber?: string | null;
  address?: string | null;
}

interface OtherUserProfileProps {
 
  user: OtherUserProfileData | null;
  
  /**
   * Size variant for the profile display
   * - 'small': 40x40 avatar (for message avatars)
   * - 'medium': 56x56 avatar (for chat list)
   * - 'large': 82x82 avatar (for detailed views)
   */
  size?: "small" | "medium" | "large";
  
  /**
   * Show user name below avatar
   */
  showName?: boolean;
  
  /**
   * Show bio below name
   */
  showBio?: boolean;
  
  /**
   * Show online indicator dot
   */
  showOnlineDot?: boolean;
  
  /**
   * Custom container style
   */
  containerStyle?: ViewStyle;
  
  /**
   * Callback when profile is pressed
   */
  onPress?: () => void;
  
  /**
   * Custom avatar size override
   */
  avatarSize?: number;
  
  /**
   * Avatar background color for fallback
   */
  avatarBackgroundColor?: string;
  
  /**
   * Show username (e.g., @username)
   */
  showUsername?: boolean;
}

/**
 * Reusable component for displaying other users' profiles
 * Handles avatar fallback generation and consistent styling
 */
export default function OtherUserProfile({
  user,
  size = "medium",
  showName = true,
  showBio = false,
  showOnlineDot = false,
  containerStyle,
  onPress,
  avatarSize,
  avatarBackgroundColor = "#8B4EFF",
  showUsername = false,
}: OtherUserProfileProps) {
  if (!user) {
    return null;
  }

  // Determine sizes based on variant
  const sizes = {
    small: { avatar: 40, name: 14, bio: 12 },
    medium: { avatar: 56, name: 17, bio: 14 },
    large: { avatar: 82, name: 20, bio: 14 },
  };

  const currentSize = sizes[size];
  const avatarSizeValue = avatarSize || currentSize.avatar;

  // Generate avatar URL with fallback
  const avatarUrl =
    user.photoURL && user.photoURL.trim() !== ""
      ? user.photoURL
      : `https://ui-avatars.com/api/?name=${encodeURIComponent(
          user.userName || "User"
        )}&size=${avatarSizeValue * 2}&background=${avatarBackgroundColor.replace("#", "")}&color=fff&bold=true`;

  const userName = user.userName || "User";
  const userBio = user.bio || "";
  const username = `@${userName.toLowerCase().replace(/\s+/g, "")}`;

  const content = (
    <View style={[styles.container, containerStyle]}>
      <View style={styles.avatarWrapper}>
        <Image
          source={{ uri: avatarUrl }}
          style={[
            styles.avatar,
            { width: avatarSizeValue, height: avatarSizeValue, borderRadius: avatarSizeValue / 2 },
          ]}
        />
        {showOnlineDot && <View style={styles.onlineDot} />}
      </View>

      {showName && (
        <View style={styles.textContainer}>
          <Text
            style={[
              styles.userName,
              { fontSize: currentSize.name },
            ]}
            numberOfLines={1}
          >
            {userName}
          </Text>

          {showUsername && (
            <Text
              style={[
                styles.username,
                { fontSize: currentSize.bio },
              ]}
              numberOfLines={1}
            >
              {username}
            </Text>
          )}

          {showBio && userBio && (
            <Text
              style={[
                styles.userBio,
                { fontSize: currentSize.bio },
              ]}
              numberOfLines={2}
            >
              {userBio}
            </Text>
          )}
        </View>
      )}
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
        {content}
      </TouchableOpacity>
    );
  }

  return content;
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatarWrapper: {
    position: "relative",
  },
  avatar: {
    resizeMode: "cover",
  },
  onlineDot: {
    width: 14,
    height: 14,
    backgroundColor: "#4CAF50",
    borderRadius: 7,
    borderWidth: 3,
    borderColor: Colors.white,
    position: "absolute",
    bottom: 0,
    right: 0,
  },
  textContainer: {
    marginLeft: 16,
    flex: 1,
    justifyContent: "center",
  },
  userName: {
    fontFamily: Fonts.title,
    fontWeight: "700",
    color: Colors.text,
  },
  username: {
    fontFamily: Fonts.bodyAlt,
    fontWeight: "400",
    color: Colors.textMuted,
    marginTop: 2,
  },
  userBio: {
    fontFamily: Fonts.bodyAlt,
    fontWeight: "400",
    color: Colors.textMuted,
    marginTop: 4,
  },
});

