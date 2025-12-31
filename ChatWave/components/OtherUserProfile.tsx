import { Colors, Fonts } from "@/constants/Color";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { OtherUserProfileProps } from "@/types";
import React from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import InitialAvatar from "./ui/InitialAvatar";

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

  const sizes = {
    small: { avatar: 40, name: 14, nameLine: 18, bio: 12, bioLine: 16 },
    medium: { avatar: 56, name: 18, nameLine: 22, bio: 14, bioLine: 18 },
    large: { avatar: 82, name: 20, nameLine: 24, bio: 14, bioLine: 18 },
  };

  const currentSize = sizes[size];
  const avatarSizeValue = avatarSize || currentSize.avatar;
  const hasPhoto = Boolean(user.photoURL && user.photoURL.trim() !== "");
  const userName = user.userName || "User";
  const userBio = user.bio || "";
  const username = `@${userName.toLowerCase().replace(/\s+/g, "")}`;

  const hookOnlineStatus = useOnlineStatus(user.userId);
  const onlineStatus =
    user.isOnline !== undefined ? user.isOnline : hookOnlineStatus;
  const shouldShowOnlineDot = showOnlineDot && onlineStatus;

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
      <View style={styles.avatarWrapper}>
        {hasPhoto ? (
          <Image
            source={{ uri: user.photoURL as string }}
            style={[styles.avatar, avatarDynamicStyle]}
          />
        ) : (
          <InitialAvatar name={userName} size={avatarSizeValue} />
        )}
        {shouldShowOnlineDot && (
          <View
            style={[
              styles.onlineDot,
              {
                width: avatarSizeValue * 0.25,
                height: avatarSizeValue * 0.25,
                borderRadius: (avatarSizeValue * 0.25) / 2,
              },
            ]}
          />
        )}
      </View>

      {showName && (
        <View style={styles.textContainer}>
          <Text style={[styles.userName, nameDynamicStyle]} numberOfLines={1}>
            {userName}
          </Text>

          {showUsername && (
            <Text style={[styles.username, bioDynamicStyle]} numberOfLines={1}>
              {username}
            </Text>
          )}

          {showBio && userBio && (
            <Text style={[styles.userBio, bioDynamicStyle]} numberOfLines={2}>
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
    position: "absolute",
    bottom: 0,
    right: 0,
    backgroundColor: "#4CAF50",
    borderWidth: 2,
    borderColor: Colors.white,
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
