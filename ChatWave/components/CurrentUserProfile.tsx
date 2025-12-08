import { Colors, Fonts } from "@/constants/Color";
import { useAppSelector } from "@/hooks/redux";
import { CurrentUserProfileProps } from "@/types";
import React from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import InitialAvatar from "./ui/InitialAvatar";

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

  const sizes = {
    small: { avatar: 44, name: 14, nameLine: 18, bio: 12, bioLine: 16 },
    medium: { avatar: 64, name: 18, nameLine: 22, bio: 14, bioLine: 18 },
    large: { avatar: 82, name: 20, nameLine: 24, bio: 14, bioLine: 18 },
  };

  const currentSize = sizes[size];
  const avatarSizeValue = avatarSize || currentSize.avatar;
  const hasPhoto = Boolean(user?.photoURL && user.photoURL.trim() !== "");
  const userName = user?.userName || "Your Name";
  const userBio = user?.bio || "";

  const avatarDynamicStyle = {
    width: avatarSizeValue,
    height: avatarSizeValue,
    borderRadius: avatarSizeValue / 2,
  };

  const nameDynamicStyle = {
    fontSize: currentSize.name,
    lineHeight: currentSize.nameLine,
  };

  const bioDynamicStyle = {
    fontSize: currentSize.bio,
    lineHeight: currentSize.bioLine,
  };

  const content = (
    <View style={[styles.container, containerStyle]}>
      <View style={styles.avatarContainer}>
        {hasPhoto ? (
          <Image source={{ uri: user?.photoURL as string }} style={[styles.avatar, avatarDynamicStyle]} />
        ) : (
          <InitialAvatar name={userName} size={avatarSizeValue} />
        )}
      </View>

      {showName && (
        <View style={styles.textContainer}>
          <Text style={[styles.userName, nameDynamicStyle]} numberOfLines={1}>
            {userName}
          </Text>

          {showBio && userBio && (
            <Text style={[styles.userBio, bioDynamicStyle]} numberOfLines={2}>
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
    fontFamily: Fonts.body,
    fontWeight: "500",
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

