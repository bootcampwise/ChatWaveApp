import { Colors, Fonts } from "@/constants/Color";
import { useAppSelector } from "@/hooks/redux";
import React from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from "react-native";

interface CurrentUserProfileProps {
  /**
   * Size variant for the profile display
   * - 'small': 44x44 avatar (for headers)
   * - 'medium': 64x64 avatar (for cards)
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
   * Show status text (e.g., "Tap to change profile picture")
   */
  showStatus?: boolean;
  statusText?: string;
  
  /**
   * Custom container style
   */
  containerStyle?: ViewStyle;
  
  /**
   * Callback when profile is pressed
   */
  onPress?: () => void;
  
  /**
   * Show QR code icon (for settings)
   */
  showQRCode?: boolean;
  
  /**
   * Custom avatar size override
   */
  avatarSize?: number;
}

/**
 * Reusable component for displaying the current user's profile
 * Automatically fetches user data from Redux store
 */
export default function CurrentUserProfile({
  size = "medium",
  showName = true,
  showBio = false,
  showStatus = false,
  statusText,
  containerStyle,
  onPress,
  showQRCode = false,
  avatarSize,
}: CurrentUserProfileProps) {
  const user = useAppSelector((state) => state.auth.user);

  // Determine sizes based on variant
  const sizes = {
    small: { avatar: 44, name: 14, bio: 12 },
    medium: { avatar: 64, name: 18, bio: 14 },
    large: { avatar: 82, name: 20, bio: 14 },
  };

  const currentSize = sizes[size];
  const avatarSizeValue = avatarSize || currentSize.avatar;

  // Generate avatar URL with fallback
  const avatarUrl =
    user?.photoURL && user.photoURL.trim() !== ""
      ? user.photoURL
      : `https://ui-avatars.com/api/?name=${encodeURIComponent(
          user?.userName || "User"
        )}&size=${avatarSizeValue * 2}&background=8B4EFF&color=fff&bold=true`;

  const userName = user?.userName || "Your Name";
  const userBio = user?.bio || "";

  const content = (
    <View style={[styles.container, containerStyle]}>
      <View style={styles.avatarContainer}>
        <Image
          source={{ uri: avatarUrl }}
          style={[
            styles.avatar,
            { width: avatarSizeValue, height: avatarSizeValue, borderRadius: avatarSizeValue / 2 },
          ]}
        />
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

          {showStatus && (
            <Text style={styles.userStatus}>
              {statusText || "Tap to change profile picture"}
            </Text>
          )}
        </View>
      )}

      {showQRCode && (
        <View style={styles.rightIcons}>
          <Image
            source={require("../assets/images/qrcode.png")}
            style={styles.qrIcon}
          />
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
  avatarContainer: {
    justifyContent: "center",
    alignItems: "center",
  },
  avatar: {
    resizeMode: "cover",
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
  userBio: {
    fontFamily: Fonts.bodyAlt,
    fontWeight: "400",
    color: Colors.textMuted,
    marginTop: 4,
  },
  userStatus: {
    fontFamily: Fonts.bodyAlt,
    fontSize: 14,
    color: Colors.textMuted,
    marginTop: 4,
  },
  rightIcons: {
    flexDirection: "row",
    alignItems: "center",
  },
  qrIcon: {
    width: 24,
    height: 24,
  },
});

