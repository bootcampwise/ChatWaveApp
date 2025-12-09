import InitialAvatar from "@/components/ui/InitialAvatar";
import { Colors, Fonts } from "@/constants/Color";
import { useSettings } from "@/hooks/screens/useSettings";
import { MaterialIcons } from "@expo/vector-icons";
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

const menuItems = [
  {
    image: require("../../assets/images/account.png"),
    title: "Account",
    subtitle: "Privacy, security, change number",
    route: "/accountSettings",
  },
  {
    image: require("../../assets/images/Message.png"),
    title: "Chat",
    subtitle: "Chat history, theme, wallpapers",
    route: null,
  },
  {
    image: require("../../assets/images/Notification.png"),
    title: "Notifications",
    subtitle: "Messages, groups and others",
    route: null,
  },
  {
    image: require("../../assets/images/Help.png"),
    title: "Help",
    subtitle: "Help center, contact us, privacy policy",
    route: null,
  },
  {
    image: require("../../assets/images/Data.png"),
    title: "Storage and data",
    subtitle: "Network usage, storage usage",
    route: null,
  },
  {
    image: require("../../assets/images/friend.png"),
    title: "Invite a friend",
    route: null,
  },
];

export default function Settings() {
  const router = useRouter();
  const {
    user,
    handleMenuItemPress,
    handleLogout,
    handleProfileUpload,
  } = useSettings();

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.headerSafeArea}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Image
              source={require("../../assets/images/arrow.png")}
              style={styles.backIcon}
            />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Settings</Text>
          <View style={styles.headerSpacer} />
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
                    <InitialAvatar name={user?.userName || "User"} size={64} />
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
                  {item.subtitle && (
                    <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
                  )}
                </View>
              </TouchableOpacity>
            ))}

            {/* Logout Item */}
            <TouchableOpacity style={styles.menuItem} onPress={handleLogout}>
              <View style={styles.logoutIconContainer}>
                {user?.photoURL ? (
                  <Image
                    source={{ uri: user.photoURL }}
                    style={styles.logoutUserImage}
                  />
                ) : (
                  <InitialAvatar name={user?.userName || "User"} size={44} />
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
  container: { flex: 1, 
    backgroundColor: Colors.black
   },
  headerSafeArea: { 
    backgroundColor: Colors.black
   },
  header: {
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 24,
    height: 135,
    position: "relative",
  },
  backButton: { 
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 10,
    width: 44,
    justifyContent: "center",
    alignItems: "center",
  },
  backIcon: {
    width: 20,
    height: 20,
    tintColor: Colors.white,
    resizeMode: "contain",
  },
  headerTitle: {
    fontSize: 20,
    lineHeight: 24,
    fontFamily: Fonts.subheading,
    fontWeight: "500",
    color: Colors.white,
    
    textAlign: "center",

  },
  whiteCard: {
    flex: 1,
    backgroundColor: Colors.white,
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
    overflow: "hidden",
    marginTop: -20,
  },
  userCard: {
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 24,
    backgroundColor: Colors.white,
  },
  userCardContent: {
     width: "100%"
     },
  profileSection: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    marginTop:25,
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
  headerSpacer: {
    width: 50,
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
    paddingTop: 6,
  },
  userName: {
    fontFamily: Fonts.subheading,
    fontSize: 20,
    fontWeight: "600",
    color: Colors.text,
    lineHeight: 24,
    marginTop:10,
  },
  userStatus: {
    fontFamily: Fonts.body,
    fontSize: 14,
    color: Colors.textMuted,
    marginTop: 6,
    lineHeight: 20,
  },
  qrCodeContainer: {
    marginLeft: 12,
  },
  qrIcon: {
    width: 24,
    height: 24,
  },
  menuContainer: { paddingTop: 8 },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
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
    fontFamily: Fonts.subheading,
    fontSize: 16,
    fontWeight: "500",
    lineHeight: 20,
    color: Colors.text,
  },
  menuSubtitle: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 4,
    lineHeight: 18,
    fontFamily: Fonts.body,
  },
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
});
