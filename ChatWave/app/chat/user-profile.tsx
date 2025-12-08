import InitialAvatar from "@/components/ui/InitialAvatar";
import { Colors, Fonts } from "@/constants/Color";
import { useUserProfile } from "@/hooks/screens/useUserProfile";
import { useRouter } from "expo-router";
import React from "react";
import {
  ActivityIndicator,
  Dimensions,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

export default function UserProfile() {
  const router = useRouter();
  const {
    userId,
    userName,
    userPhoto,
    userData,
    mediaItems,
    loading,
    error,
    showAllMedia,
    setShowAllMedia,
  } = useUserProfile();

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (error || !userData) {
    return (
      <View style={styles.container}>
        <SafeAreaView style={styles.headerSafeArea} edges={["top"]}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
              <Image
                source={require("../../assets/images/arrow.png")}
                style={styles.backIcon}
              />
            </TouchableOpacity>
          </View>
        </SafeAreaView>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error || "User not found"}</Text>
        </View>
      </View>
    );
  }

  const username = `@${userData.userName.toLowerCase().replace(/\s+/g, "")}`;
  const displayedMedia = showAllMedia ? mediaItems : mediaItems.slice(0, 3);

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.headerSafeArea} edges={["top"]}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Image
              source={require("../../assets/images/arrow.png")}
              style={styles.backIcon}
            />
          </TouchableOpacity>

          {/* Profile Picture */}
          <View style={styles.profilePictureContainer}>
            {userData.photoURL && userData.photoURL.trim() !== "" ? (
              <Image source={{ uri: userData.photoURL }} style={styles.profilePicture} />
            ) : (
              <InitialAvatar name={userData.userName} size={82} />
            )}
          </View>

          {/* Name, Username, and Email */}
          <Text style={styles.userName}>{userData.userName}</Text>
          <Text style={styles.username}>{username}</Text>
          
        </View>
      </SafeAreaView>

      {/* Content Card */}
      <View style={styles.contentCard}>
        <ScrollView 
          style={styles.contentCardScroll}
          contentContainerStyle={styles.contentCardContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Display Name */}
          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>Display Name</Text>
            <Text style={styles.fieldValue}>{userData.userName}</Text>
          </View>

          {/* Email Address */}
          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>Email Address</Text>
            <Text style={styles.fieldValue}>{userData.email}</Text>
          </View>

          {/* Address */}
          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>Address</Text>
            {userData.address ? (
              <Text style={styles.fieldValue}>{userData.address}</Text>
            ) : (
              <Text style={styles.notProvidedText}>Not provided</Text>
            )}
          </View>

          {/* Phone Number */}
          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>Phone Number</Text>
            {userData.phoneNumber ? (
              <Text style={styles.fieldValue}>{userData.phoneNumber}</Text>
            ) : (
              <Text style={styles.notProvidedText}>Not provided</Text>
            )}
          </View>

          {/* Media Shared Section */}
          <View style={styles.mediaSection}>
          <View style={styles.mediaSectionHeader}>
            <Text style={styles.mediaSectionLabel}>Media Shared</Text>
            {mediaItems.length > 3 && (
              <TouchableOpacity onPress={() => setShowAllMedia(!showAllMedia)}>
                <Text style={styles.viewAllText}>
                  {showAllMedia ? "Show Less" : "View All"}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {mediaItems.length > 0 ? (
            <View style={showAllMedia ? styles.mediaGridScroll : styles.mediaGrid}>
              {displayedMedia.map((item, index) => (
                <View 
                  key={item.id} 
                  style={[
                    styles.mediaThumbnailContainer,
                    showAllMedia && styles.mediaThumbnailContainerExpanded
                  ]}
                >
                  <Image
                    source={{ uri: item.url }}
                    style={styles.mediaThumbnail}
                    resizeMode="cover"
                  />
                  {!showAllMedia && index === 2 && mediaItems.length > 3 && (
                    <View style={styles.mediaOverlay}>
                      <Text style={styles.mediaCountText}>
                        {mediaItems.length - 3}+
                      </Text>
                    </View>
                  )}
                </View>
              ))}
              {/* Fill empty slots if less than 3 and not showing all */}
              {!showAllMedia && displayedMedia.length < 3 &&
                Array.from({ length: 3 - displayedMedia.length }).map((_, index) => (
                  <View key={`empty-${index}`} style={styles.mediaThumbnailPlaceholder} />
                ))}
            </View>
          ) : (
            <Text style={styles.noMediaText}>No media shared yet</Text>
          )}
          </View>
        </ScrollView>
      </View>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.black,
  },
  headerSafeArea: {
    backgroundColor: Colors.black,
  },
  header: {
    alignItems: "center",
    paddingTop: 10,
    paddingBottom: 30,
    paddingHorizontal: 20,
    position: "relative",
  },
  backButton: {
    position: "absolute",
    left: 20,
    top: 50,
    zIndex: 10,
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  backIcon: {
    width: 20,
    height: 20,
    tintColor: Colors.white,
    resizeMode: "contain",
  },
  profilePictureContainer: {
    marginTop: 20,
    marginBottom: 12,
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: Colors.secondary,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  profilePicture: {
    width: 82,
    height: 82,
    borderRadius: 41,
    resizeMode: "cover",
  },
  userName: {
    fontFamily: Fonts.body,
    fontSize: 20,
    fontWeight: "500",
    color: Colors.white,
    marginTop: 12,
    marginBottom: 0,
    textAlign: "center",
    lineHeight: 24,
    letterSpacing: 0,
  },
  username: {
    fontFamily: Fonts.bodyAlt,
    fontSize: 12,
    fontWeight: "400",
    fontStyle: "normal",
    lineHeight: 12,
    letterSpacing: 0,
    marginTop: 4,
    marginBottom: 20,
    color: Colors.textMuted,
    textAlign: "center",
  },

  contentCard: {
    flex: 1,
    backgroundColor: Colors.white,
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
    marginTop: -20,
    overflow: "hidden",
  },
  contentCardScroll: {
    flex: 1,
  },
  contentCardContent: {
    padding: 24,
    paddingTop: 50,
  },
  fieldContainer: {
    marginBottom: 24,
    paddingTop: 10,
  },
  fieldLabel: {
    fontFamily: Fonts.subheading,
    fontSize: 14,
    color: Colors.textMuted,
    marginBottom: 6,
    fontWeight: "600",
    lineHeight: 16,
  },
  fieldValue: {
    fontFamily: Fonts.body,
    fontSize: 18,
    fontWeight: "500",
    fontStyle: "normal",
    lineHeight: 22,
    letterSpacing: 0,
    color: Colors.text,
  },
  notProvidedText: {
    fontFamily: Fonts.bodyAlt,
    fontSize: 16,
    color: Colors.textMuted,
    fontStyle: "italic",
  },
  mediaSection: {
    marginTop: 13,
  },
  mediaSectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  mediaSectionLabel: {
    fontFamily: Fonts.bodyAlt,
    fontSize: 14,
    lineHeight: 16,
    color: Colors.textMuted,
  },
  viewAllText: {
    fontFamily: Fonts.subheading,
    fontSize: 14,
    color: Colors.primary,
    fontWeight: "600",
    
  },
  mediaGrid: {
    flexDirection: "row",
    gap: 12,
  },
  mediaGridScroll: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  mediaThumbnailContainer: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 12,
    overflow: "hidden",
    position: "relative",
  },
  mediaThumbnailContainerExpanded: {
    width: (SCREEN_WIDTH - 48 - 24) / 3, // 3 columns with padding (24*2) and gaps (12*2)
    flex: 0, // Remove flex when expanded to use fixed width
  },
  mediaThumbnail: {
    width: "100%",
    height: "100%",
  },
  mediaThumbnailPlaceholder: {
    flex: 1,
    aspectRatio: 1,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: 12,
  },
  mediaOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    justifyContent: "center",
    alignItems: "center",
  },
  mediaCountText: {
    fontFamily: Fonts.subheading,
    fontSize: 18,
    fontWeight: "700",
    color: Colors.white,
  },
  noMediaText: {
    fontFamily: Fonts.bodyAlt,
    fontSize: 14,
    color: Colors.textMuted,
    textAlign: "center",
    paddingVertical: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: Colors.white,
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  errorText: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 16,
    color: "#000E08",
    textAlign: "center",
  },
});

