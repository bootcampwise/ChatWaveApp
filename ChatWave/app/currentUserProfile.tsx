import InitialAvatar from "@/components/ui/InitialAvatar";
import { Colors, Fonts } from "@/constants/Color";
import { useCurrentUserProfile } from "@/hooks/screens/useCurrentUserProfile";
import { useRouter } from "expo-router";
import React from "react";
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function CurrentUserProfileScreen() {
  const router = useRouter();
  const { userData, username, loading } = useCurrentUserProfile();

  if (!userData) {
    return (
      <View style={styles.container}>
        <SafeAreaView style={styles.headerSafeArea} edges={["top"]}>
          <View style={styles.header}>
            <TouchableOpacity
              onPress={() => router.back()}
              style={styles.backButton}
            >
              <Image
                source={require("../assets/images/arrow.png")}
                style={styles.backIcon}
              />
            </TouchableOpacity>
          </View>
        </SafeAreaView>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>User data not available</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.headerSafeArea} edges={["top"]}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Image
              source={require("../assets/images/arrow.png")}
              style={styles.backIcon}
            />
          </TouchableOpacity>

          <View style={styles.profilePictureContainer}>
            {userData.photoURL && userData.photoURL.trim() !== "" ? (
              <Image
                source={{ uri: userData.photoURL }}
                style={styles.profilePicture}
              />
            ) : (
              <InitialAvatar name={userData.userName} size={82} />
            )}
          </View>

          <Text style={styles.userName}>{userData.userName}</Text>
          <Text style={styles.username}>{username}</Text>
        </View>
      </SafeAreaView>

      <View style={styles.contentCard}>
        <ScrollView
          style={styles.contentCardScroll}
          contentContainerStyle={styles.contentCardContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>Display Name</Text>
            <Text style={styles.fieldValue}>{userData.userName}</Text>
          </View>

          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>Email Address</Text>
            <Text style={styles.fieldValue}>{userData.email}</Text>
          </View>

          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>Bio</Text>
            {userData.bio ? (
              <Text style={styles.fieldValue}>{userData.bio}</Text>
            ) : (
              <Text style={styles.notProvidedText}>Not provided</Text>
            )}
          </View>

          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>Phone Number</Text>
            {userData.phoneNumber ? (
              <Text style={styles.fieldValue}>{userData.phoneNumber}</Text>
            ) : (
              <Text style={styles.notProvidedText}>Not provided</Text>
            )}
          </View>

          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>Address</Text>
            {userData.address ? (
              <Text style={styles.fieldValue}>{userData.address}</Text>
            ) : (
              <Text style={styles.notProvidedText}>Not provided</Text>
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
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  errorText: {
    fontFamily: Fonts.body,
    fontSize: 16,
    color: Colors.text,
    textAlign: "center",
  },
});
