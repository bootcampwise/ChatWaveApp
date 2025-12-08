import { Colors, Fonts } from "@/constants/Color";
import { db } from "@/firebase/firebase";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { doLogout, setUser } from "@/store/slices/authSlice";
import { Cairo_500Medium, useFonts } from "@expo-google-fonts/cairo";
import { MaterialIcons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { doc, setDoc } from "firebase/firestore";
import React from "react";
import { Alert, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Settings() {
  const [fontsLoaded] = useFonts({ Cairo_500Medium });
  const router = useRouter();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);

  if (!fontsLoaded) return null;

  const handleMenuItemPress = (title: string) => {
  switch (title) {
    case "Help":
      router.push("/ChangePassword");
      break;

    case "Chat":
      router.push("/(dashboard)/messages");
      break;

    case "Storage and data":
      router.push("/(dashboard)/messages");
      break;

    case "Invite a friend":
      Alert.alert(
        "Invite a Friend",
        "Share ChatWave with your friends! This feature will be available soon.",
        [{ text: "OK" }]
      );
      break;

    default:
      break;
  }
};

  const menuItems = [
    { image: require("../../assets/images/account.png"), title: "Account", subtitle: "Privacy, security, change number", route: "/accountSettings" },
    { image: require("../../assets/images/Message.png"), title: "Chat", subtitle: "Chat history, theme, wallpapers", route: null },
    { image: require("../../assets/images/Notification.png"), title: "Notifications", subtitle: "Messages, groups and others", route: null },
    { image: require("../../assets/images/Help.png"), title: "Help", subtitle: "Help center, contact us, privacy policy", route: null },
    { image: require("../../assets/images/Data.png"), title: "Storage and data", subtitle: "Network usage, storage usage", route: null },
    { image: require("../../assets/images/friend.png"), title: "Invite a friend", route: null },
  ];

  const handleLogout = async () => {
    Alert.alert(
      "Logout",
      "Are you sure you want to logout?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Logout",
          style: "destructive",
          onPress: async () => {
            try {
              await dispatch(doLogout()).unwrap();
              // Navigate to root which will redirect to welcome screen
              router.replace("/");
            } catch (error) {
              Alert.alert("Error", "Failed to logout. Please try again.");
            }
          },
        },
      ]
    );
  };

  const handleProfileUpload = async () => {
    if (!user) {
      Alert.alert("Not signed in", "Please log in again before uploading.");
      return;
    }

    try {
      // Request permissions
      const { granted } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!granted) {
        Alert.alert("Permission needed", "Please allow photo access");
        return;
      }

      // Pick image
      const result = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }
      const uri = result.assets[0].uri;

      // Upload to Cloudinary
      const data = new FormData();
      data.append("file", {
        uri,
        type: "image/jpeg",
        name: "profile.jpg",
      } as any);
      data.append("upload_preset", "my-uploads");
      data.append("cloud_name", "dfgz4koce");

      const res = await fetch("https://api.cloudinary.com/v1_1/dfgz4koce/image/upload", {
        method: "POST",
        body: data,
      });

      if (!res.ok) {
        const errorBody = await res.text();
        throw new Error(`Cloudinary error: ${errorBody}`);
      }

      const cloudinaryResult = await res.json();
      if (!cloudinaryResult.secure_url) throw new Error("Upload failed");

      // Update Firestore
      await setDoc(
        doc(db, "users", user.uid),
        { photoURL: cloudinaryResult.secure_url },
        { merge: true }
      );

      // Update Redux state
      dispatch(setUser({ ...user, photoURL: cloudinaryResult.secure_url }));

      Alert.alert("Success!", "Profile picture updated 🎉");
    } catch (error:any) {
      console.log("Profile upload error:", error.message);
      Alert.alert("Error", "Failed to upload photo");
    }
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.headerSafeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Image
              source={require("../../assets/images/arrow.png")}
              style={styles.backIcon}
            />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Settings</Text>
          <View style={{ width: 50 }} />
        </View>
      </SafeAreaView>

      <View style={styles.whiteCard}>
        <ScrollView showsVerticalScrollIndicator={false}>
          {/* User Card */}
          <View style={styles.userCard}>
            <View style={styles.userCardContent}>
              <View style={styles.profileSection}>
                {/* Profile Picture with Edit Icon */}
                <TouchableOpacity
                  onPress={handleProfileUpload}
                  style={styles.profileImageContainer}
                  activeOpacity={0.7}
                >
                  {user?.photoURL ? (
                    <Image
                      source={{ uri: user.photoURL }}
                      style={styles.profileImage}
                    />
                  ) : (
                    <View style={styles.profileImagePlaceholder}>
                      <Text style={styles.profileImageInitial}>
                        {user?.userName?.charAt(0).toUpperCase() || "U"}
                      </Text>
                    </View>
                  )}
                  {/* Edit Icon Overlay */}
                  <View style={styles.editIconContainer}>
                    <MaterialIcons name="edit" size={12} color="#000000" />
                  </View>
                </TouchableOpacity>

                {/* User Info */}
                <View style={styles.userInfoContainer}>
                  <Text style={styles.userName} numberOfLines={1}>
                    {user?.userName || "Your Name"}
                  </Text>
                  <Text style={styles.userStatus}>
                    Tap edit icon to change profile picture
                  </Text>
                </View>

                {/* QR Code Icon */}
                <View style={styles.qrCodeContainer}>
                  <Image
                    source={require("../../assets/images/qrcode.png")}
                    style={styles.qrIcon}
                    resizeMode="contain"
                  />
                </View>
              </View>
            </View>
          </View>
          {/* Menu Items */}
          <View style={styles.menuContainer}>
            {menuItems.map((item, index) => (
              <TouchableOpacity
                key={index}
                style={styles.menuItem}
                onPress={() => {
                  if (item.route) {
                    router.push({
                      pathname: item.route as any,
                    });
                  } else {
                    handleMenuItemPress(item.title);
                  }
                }}
              >
                <View style={styles.iconContainer}>
                  <Image
                    source={item.image}
                    style={styles.menuIcon}
                    resizeMode="contain"
                  />
                </View>
                <View style={styles.menuTextContainer}>
                  <Text style={styles.menuTitle}>{item.title}</Text>
                  {item.subtitle && <Text style={styles.menuSubtitle}>{item.subtitle}</Text>}
                </View>
              </TouchableOpacity>
            ))}
            
            {/* Logout Item */}
            <TouchableOpacity
              style={styles.menuItem}
              onPress={handleLogout}
            >
              <View style={styles.logoutIconContainer}>
                {user?.photoURL ? (
                  <Image
                    source={{ uri: user.photoURL }}
                    style={styles.logoutUserImage}
                  />
                ) : (
                  <View style={styles.logoutUserPlaceholder}>
                    <Text style={styles.logoutUserInitial}>
                      {user?.userName?.charAt(0).toUpperCase() || "U"}
                    </Text>
                  </View>
                )}
              </View>
              <View style={styles.menuTextContainer}>
                <Text style={styles.menuTitle}>Logout</Text>
              </View>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.black },
  headerSafeArea: { backgroundColor: Colors.black },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 30, position: "relative" },
  backButton: { position: "absolute", top: 28, left: 8 },
  backIcon: { width: 20, height: 20, tintColor: Colors.white, resizeMode: "contain" },
  headerTitle: { fontSize: 20, lineHeight: 22, fontFamily: Fonts.heading, fontWeight: "700", color: Colors.white },
  whiteCard: { flex: 1, backgroundColor: Colors.white, borderTopLeftRadius: 40, borderTopRightRadius: 40, overflow: "hidden", marginTop: 10 },
  userCard: { paddingHorizontal: 24, paddingTop: 32, paddingBottom: 24, backgroundColor: Colors.white },
  userCardContent: { width: "100%" },
  profileSection: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
  },
  profileImageContainer: {
    position: "relative",
    width: 64,
    height: 64,
    borderRadius: 32,
    overflow: "hidden",
  },
  profileImage: {
    width: 64,
    height: 64,
    borderRadius: 32,
    resizeMode: "cover",
  },
  profileImagePlaceholder: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  profileImageInitial: {
    color: Colors.white,
    fontSize: 24,
    fontWeight: "600",
    fontFamily: Fonts.title,
  },
  editIconContainer: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.white,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.black,
  },
  userInfoContainer: {
    marginLeft: 16,
    flex: 1,
    justifyContent: "center",
  },
  userName: {
    fontFamily: Fonts.title,
    fontSize: 18,
    fontWeight: "700",
    color: Colors.text,
    lineHeight: 22,
  },
  userStatus: {
    fontFamily: Fonts.body,
    fontSize: 14,
    color: Colors.textMuted,
    marginTop: 4,
    lineHeight: 18,
  },
  qrCodeContainer: {
    marginLeft: 12,
  },
  qrIcon: {
    width: 24,
    height: 24,
  },
  menuContainer: { paddingTop: 8 },
  menuItem: { flexDirection: "row", alignItems: "center", paddingHorizontal: 24, paddingVertical: 16 },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surface,
    justifyContent: "center",
    alignItems: "center",
  },
  menuIcon: {
    width: 24,
    height: 24,
  },
  menuTextContainer: { marginLeft: 20, flex: 1 },
  menuTitle: {
    fontFamily: Fonts.body, // Cairo 500
    fontSize: 16,
    fontWeight: "700",
    lineHeight: 20,
    color: Colors.text,
  },
  menuSubtitle: { fontSize: 13, color: Colors.textMuted, marginTop: 2, fontFamily: Fonts.body },
  logoutIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surface,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  logoutUserImage: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  logoutUserPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  logoutUserInitial: {
    color: Colors.white,
    fontSize: 18,
    fontWeight: "600",
    fontFamily: Fonts.title,
  },
});
