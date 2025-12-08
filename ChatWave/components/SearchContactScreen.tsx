import InitialAvatar from "@/components/ui/InitialAvatar";
import { Colors, Fonts } from "@/constants/Color";
import { useAppSelector } from "@/hooks/redux";
import { SearchContactScreenProps } from "@/types";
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

export default function SearchContactsScreen({ onClose }: SearchContactScreenProps) {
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
                <View style={styles.avatarWrapper}>
                  <InitialAvatar name={item.userName || "User"} size={50} />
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
  avatarWrapper: {
    marginRight: 16,
  },
  info: { flex: 1 },
  name: {
    fontSize: 18,
    lineHeight: 20,
    fontFamily: Fonts.body,
    fontWeight: "500",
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
