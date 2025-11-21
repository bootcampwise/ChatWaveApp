import React, { useEffect } from "react";
import {
  View,
  Text,
  SectionList,
  Image,
  StyleSheet,
  TouchableOpacity,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { fetchContacts } from "@/store/slices/contactSlice";
import SearchContactsScreen from "@/components/SearchContactScreen";

import { useRouter } from "expo-router";
import { auth } from "@/firebase/firebase";
import { createConversation } from "@/store/slices/chatPreviewsSlice";
import { User } from "@/store/slices/authSlice";

export default function Contacts() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { list } = useAppSelector((state) => state.contacts);
  const [showSearch, setShowSearch] = React.useState(false);

  useEffect(() => {
    dispatch(fetchContacts());
  }, [dispatch]);

  // A-Z Grouped Contacts use sectionList 
  const sections = React.useMemo(() => {
    const groups: Record<string, any[]> = {}; 
    list.forEach((user) => {
      const letter = user.userName.charAt(0).toUpperCase();
      // agar groups m kuch nhi h to phir ik ke add krdo
      if (!groups[letter]) groups[letter] = [];
      groups[letter].push(user); // add new user in group
    });
    // sort them 
    return Object.keys(groups)
      .sort()
      .map((letter) => ({
        title: letter,
        data: groups[letter],
      }));
  }, [list]);

  // TAP ON CONTACT → START CHAT + GO TO CHAT SCREEN
  const handleUserPress = async (user: User) => {
    try {
      // start the conversation for between User.
      const result = await dispatch(createConversation(user.uid)).unwrap();
      const chatId = result;
      // Set current chat in Redux
      // dispatch(set(chatId));

      // Redirect to Chat Screen with all needed data
      router.push({
        pathname: "/(dashboard)/messages",
        params: {
          chatId,
          otherUserId: user.uid,
          otherUserName: user.userName,
          otherUserPhoto: user.photoURL || "",
        },
      });
    } catch (error) {
      console.log("Failed to start chat:", error);
      // Optional: Toast 
    }
  };

  if (showSearch) {
    return <SearchContactsScreen onClose={() => setShowSearch(false)} />;
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Black Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => setShowSearch(true)}>
          <View style={styles.iconCircle}>
            <Image source={require("../../assets/images/search.png")} style={styles.headerIcon} />
          </View>
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Contacts</Text>

        <View style={styles.iconCircle}>
          <Image source={require("../../assets/images/contact.png")} style={styles.headerIcon} />
        </View>
      </View>

      {/* White Card - Full Height */}
      <View style={styles.whiteCard}>
        <Text style={styles.myContactLabel}>My Contacts</Text>

        <SectionList
          sections={sections}
          keyExtractor={(item) => item.uid}
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => handleUserPress(item)}
              activeOpacity={0.7}
              style={styles.userRow}
            >
              <Image
                source={{ uri: item.photoURL || "https://via.placeholder.com/60" }}
                style={styles.avatar}
              />
              <View style={styles.userInfo}>
                <Text style={styles.userName}>{item.userName}</Text>
                <Text style={styles.status}>
                  {item.bio || "Hey there! I am using ChatWave"}
                </Text>
              </View>
            </TouchableOpacity>
          )}
          renderSectionHeader={({ section }) => (
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionLetter}>{section.title}</Text>
            </View>
          )}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 20 }}
        />
      </View>
    </SafeAreaView>
  );
}

// CLEAN & MODULAR STYLES
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },
  header: {
    height: 130,
    backgroundColor: "#000",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 40,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#363F3B",
    justifyContent: "center",
    alignItems: "center",
  },
  headerIcon: {
    width: 22,
    height: 22,
    tintColor: "#999",
  },
  headerTitle: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "600",
  },
  whiteCard: {
    flex: 1,
    backgroundColor: "#fff",
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
  },
  myContactLabel: {
    paddingHorizontal: 24,
    paddingVertical: 16,
    fontSize: 13,
    color: "#888",
    fontWeight: "600",
    textTransform: "uppercase",
  },
  sectionHeader: {
    paddingHorizontal: 24,
    paddingVertical: 8,
    backgroundColor: "#f5f5f5",
  },
  sectionLetter: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#666",
  },
  userRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 14,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 16,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 17,
    fontWeight: "500",
    color: "#000",
  },
  status: {
    fontSize: 14,
    color: "#666",
    marginTop: 2,
  },
});