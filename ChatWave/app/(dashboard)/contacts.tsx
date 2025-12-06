// app/(dashboard)/contacts.tsx
import SearchContactsScreen from "@/components/SearchContactScreen";
import LoadingScreen from "@/components/ui/LoadingScreen";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { fetchContacts } from "@/store/slices/contactSlice";
import { Cairo_500Medium, Cairo_600SemiBold, useFonts } from '@expo-google-fonts/cairo';
import React, { useEffect } from "react";
import {
  Image,
  SectionList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { User } from "@/store/slices/authSlice";
import { createConversation } from "@/store/slices/chatPreviewsSlice";
import { useRouter } from "expo-router";

// Helper function to get initials from name (e.g., "Muhammad Noman" → "MN")
const getInitials = (name: string): string => {
  if (!name) return "U";
  const words = name.trim().split(/\s+/);
  if (words.length === 0) return "U";
  if (words.length === 1) {
    return words[0].charAt(0).toUpperCase();
  }
  // Return first letter of first and last word
  return (words[0].charAt(0) + words[words.length - 1].charAt(0)).toUpperCase();
};

export default function Contacts() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { list, isLoading } = useAppSelector((state) => state.contacts);
  const [showSearch, setShowSearch] = React.useState(false);


  const [fontsLoaded] = useFonts({
    Cairo_500Medium,
    Cairo_600SemiBold,
  });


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
      // start the conversation for between User - Pass object with targetUserId
      const result = await dispatch(createConversation({ targetUserId: user.uid })).unwrap();
      const conversationId = result;

      // Redirect to Conversation Screen with all needed data
      router.push({
        pathname: "/chat/conversation",
        params: {
          conversationId,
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

  // Show loading screen if loading and list is empty
  if (isLoading && list.length === 0) {
    return <LoadingScreen />;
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
        <Text style={styles.myContactLabel}>My Contact</Text>

        <SectionList
          sections={sections}
          keyExtractor={(item) => item.uid}
          renderItem={({ item }) => {
            const hasPhoto = item.photoURL && item.photoURL.trim() !== "";
            const initials = getInitials(item.userName);

            return (
              <TouchableOpacity
                onPress={() => handleUserPress(item)}
                activeOpacity={0.7}
                style={styles.userRow}
              >
                {hasPhoto ? (
                  <Image
                    source={{ uri: item.photoURL }}
                    style={styles.avatar}
                  />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <Text style={styles.avatarInitials}>{initials}</Text>
                  </View>
                )}
                <View style={styles.userInfo}>
                  <Text style={styles.userName}>{item.userName}</Text>
                  <Text style={styles.status}>
                    {item.bio || "Hey there! I am using ChatWave"}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          }}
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
    height: 135,
    backgroundColor: "#000",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
    marginTop: 20,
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
    fontFamily: "Cairo_500Medium",
    fontWeight: "bold",
    lineHeight: 20
  },
  whiteCard: {
    flex: 1,
    backgroundColor: "#fff",
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
  },
  myContactLabel: {
    paddingHorizontal: 24,
    paddingVertical: 24,
    fontSize: 16,
    color: "#000E08",
    fontFamily: 'Cairo_500Medium',
    fontWeight: "bold",
    textTransform: "uppercase",
  },
  sectionHeader: {
    paddingHorizontal: 24,
    paddingVertical: 8,

  },
  sectionLetter: {
    fontSize: 16,
    fontWeight: "bold",
    fontFamily: 'Cairo_500Medium',
    color: "#000E08",
    lineHeight: 16
  },
  userRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 14,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 31,
    marginRight: 16,
  },
  avatarPlaceholder: {
    width: 52,
    height: 52,
    borderRadius: 31,
    marginRight: 16,
    backgroundColor: "#8B4EFF",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarInitials: {
    fontSize: 18,
    fontFamily: "Cairo_600SemiBold",
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    lineHeight: 18,
    fontFamily: 'Cairo_500Medium',
    fontWeight: "bold",
    color: "#000E08",
  },
  status: {
    fontSize: 12,
    lineHeight: 12,
    color: "#797C7B",
    marginTop: 5,
  },
});