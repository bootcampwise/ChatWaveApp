import { db } from "@/firebase/firebase";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { doLogout, setUser } from "@/store/slices/authSlice";
import { Cairo_500Medium, useFonts } from "@expo-google-fonts/cairo";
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

  const menuItems = [
    { image: require("../../assets/images/account.png"), title: "Account", subtitle: "Privacy, security, change number", route: "/accountSettings" },
    { image: require("../../assets/images/Message.png"), title: "Chat", subtitle: "Chat history, theme, wallpapers", route: null },
    { image: require("../../assets/images/Notification.png"), title: "Notifications", subtitle: "Messages, groups and others", route: null },
    { image: require("../../assets/images/Help.png"), title: "Help", subtitle: "Help center, contact us, privacy policy", route: null },
    { image: require("../../assets/images/Data.png"), title: "Storage and data", subtitle: "Network usage, storage usage", route: null },
    { image: require("../../assets/images/friend.png"), title: "Invite a friend", route: null },
  ];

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
          <TouchableOpacity style={styles.userCard} onPress={handleProfileUpload}>
            <Image
              source={{ uri: user?.photoURL || "https://via.placeholder.com/64" }}
              style={styles.avatar}
            />
            <View style={styles.userInfo}>
              <Text style={styles.userName}>{user?.userName || "Your Name"}</Text>
              <Text style={styles.userStatus}>Tap to change profile picture</Text>
            </View>
            <View style={styles.rightIcons}>
              <Image
                source={require("../../assets/images/qrcode.png")}
                style={styles.qrIcon}
              />
            </View>
          </TouchableOpacity>
            <TouchableOpacity onPress={()=>dispatch(doLogout())} >
              <Text>Logout</Text></TouchableOpacity>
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
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  headerSafeArea: { backgroundColor: "#000" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 30, position: "relative" },
  backButton: { position: "absolute", top: 28, left: 8 },
  backIcon: { width: 20, height: 20, tintColor: "#FFFFFF", resizeMode: "contain" },
  headerTitle: { fontSize: 20, lineHeight: 20, fontFamily: "Cairo_500Medium", fontWeight: "bold", color: "#fff" },
  whiteCard: { flex: 1, backgroundColor: "#fff", borderTopLeftRadius: 40, borderTopRightRadius: 40, overflow: "hidden", marginTop: 10 },
  userCard: { flexDirection: "row", alignItems: "center", paddingHorizontal: 24, paddingTop: 32, paddingBottom: 24, backgroundColor: "#fff" },
  avatar: { width: 64, height: 64, borderRadius: 32 },
  userInfo: { marginLeft: 16, flex: 1 },
  userName: { fontSize: 18, fontWeight: "600", color: "#111" },
  userStatus: { fontSize: 14, color: "#666", marginTop: 4 },
  rightIcons: { flexDirection: "row", alignItems: "center" },
  qrIcon: { width: 24, height: 24 },
  menuContainer: { paddingTop: 8 },
  menuItem: { flexDirection: "row", alignItems: "center", paddingHorizontal: 24, paddingVertical: 16 },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#F2F8F7",
    justifyContent: "center",
    alignItems: "center",
  },
  menuIcon: {
    width: 24,
    height: 24,
  },
  menuTextContainer: { marginLeft: 20, flex: 1 },
  menuTitle: {
    fontFamily: "Caros",
    fontSize: 16,
    fontWeight: "500",
    lineHeight: 16,
    color: "#000E08",
  },
  menuSubtitle: { fontSize: 13, color: "#888", marginTop: 2 },
});
