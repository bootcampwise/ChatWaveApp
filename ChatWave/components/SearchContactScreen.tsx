import { Colors, Fonts } from "@/constants/Color";
import { useAppSelector } from "@/hooks/redux";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  FlatList,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

interface Props {
  onClose: () => void;
}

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

export default function SearchContactsScreen({ onClose }: Props) {
  const { list } = useAppSelector((state) => state.contacts);
  const [searchText, setSearchText] = useState("");
  const router = useRouter();

  const filteredList = list.filter((user) =>
    user.userName?.toLowerCase().includes(searchText.toLowerCase())
  );

  const handleUserPress = (user: any) => {
    onClose();
    router.push({
      pathname: "/chat/user-profile",
      params: {
        userId: user.uid,
        userName: user.userName,
        userPhoto: user.photoURL || "",
      },
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Search Bar */}
      <View style={styles.searchHeader}>
        <TouchableOpacity onPress={onClose}>
          <Image
            source={require("../assets/images/search.png")}
            style={styles.searchIcon}
          />
        </TouchableOpacity>
        <TextInput
          placeholder="People"
          placeholderTextColor={Colors.textMuted}
          style={styles.input}
          autoFocus
          value={searchText}
          onChangeText={setSearchText}
        />
        {searchText.length > 0 && (
          <TouchableOpacity onPress={() => setSearchText("")}>
            <Text style={styles.clearText}>×</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Label*/}
      {searchText === "" && <Text style={styles.peopleLabel}>People</Text>}

      {/* Results */}
      <FlatList
        data={filteredList}
        keyExtractor={(item) => item.uid}
        renderItem={({ item }) => {
          const hasPhoto = item.photoURL && item.photoURL.trim() !== "";
          const initials = getInitials(item.userName || "User");

          return (
            <TouchableOpacity
              style={styles.resultRow}
              onPress={() => handleUserPress(item)}
            >
              {hasPhoto ? (
                <Image
                  source={{ uri: item.photoURL as string }}
                  style={styles.avatar}
                />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Text style={styles.avatarInitials}>{initials}</Text>
                </View>
              )}
              <View style={styles.info}>
                <Text style={styles.name}>{item.userName}</Text>
                <Text style={styles.status}>
                  {item.bio || "Hey there! I am using ChatWave"}
                </Text>
              </View>
            </TouchableOpacity>
          );
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.white },
  searchHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  searchIcon: { width: 22, height: 22, marginRight: 12 },
  input: { flex: 1, fontSize: 17, color: Colors.text },
  clearText: { fontSize: 28, color: Colors.textMuted, paddingHorizontal: 8 },
  peopleLabel: {
    fontSize: 20,
    fontWeight: "700",
    padding: 20,
    paddingBottom: 10,
    color: Colors.text,
    fontFamily: Fonts.heading,
  },
  resultRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 20, paddingVertical: 14 },
  avatar: { width: 50, height: 50, borderRadius: 25, marginRight: 16 },
  avatarPlaceholder: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 16,
    backgroundColor: Colors.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarInitials: {
    fontSize: 18,
    fontWeight: "bold",
    color: Colors.white,
  },
  info: { flex: 1 },
  name: {
    fontSize: 18,
    lineHeight: 22,
    fontFamily: Fonts.title,
    fontWeight: "700",
    color: Colors.text,
  },
  status: {
    fontSize: 14,
    lineHeight: 18,
    color: Colors.textMuted,
    marginTop: 2,
    fontFamily: Fonts.body,
  },
});
