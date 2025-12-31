import InitialAvatar from "@/components/ui/InitialAvatar";
import { Colors, Fonts } from "@/constants/Color";
import { useSearchContact } from "@/hooks/screens/useSearchContact";
import { SearchContactScreenProps } from "@/types";
import React from "react";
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

export default function SearchContactsScreen({
  onClose,
}: SearchContactScreenProps) {
  const {
    searchText,
    setSearchText,
    filteredList,
    handleUserPress,
    isNavigating,
  } = useSearchContact(onClose);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.searchContainer}>
        <View style={styles.searchInputWrapper}>
          <View style={styles.searchIconContainer}>
            <Image
              source={require("../assets/images/search.png")}
              style={styles.searchIcon}
            />
          </View>
          <TextInput
            placeholder="People"
            placeholderTextColor="#000E08"
            style={styles.input}
            autoFocus
            value={searchText}
            onChangeText={setSearchText}
          />
          {searchText.trim().length > 0 && (
            <TouchableOpacity
              onPress={() => setSearchText("")}
              style={styles.clearButton}
            >
              <Image
                source={require("../assets/images/remove.png")}
                style={styles.clearIcon}
              />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <FlatList
        data={filteredList}
        keyExtractor={(item) => item.uid}
        ListHeaderComponent={
          searchText.trim() === "" ? (
            <Text style={styles.peopleLabel}>People</Text>
          ) : null
        }
        renderItem={({ item }) => {
          const hasPhoto = item.photoURL && item.photoURL.trim() !== "";

          return (
            <TouchableOpacity
              style={styles.resultRow}
              onPress={() => handleUserPress(item)}
              disabled={isNavigating}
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
  searchContainer: {
    marginTop: 17,
    paddingHorizontal: 24,
  },
  searchInputWrapper: {
    height: 44,
    borderRadius: 12,
    backgroundColor: "#F3F6F6",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
  },
  searchIconContainer: {
    width: 20,
    height: 20,
    marginRight: 12,
    marginTop: 2,
    marginLeft: 2,
    justifyContent: "center",
    alignItems: "center",
  },
  searchIcon: {
    width: 20,
    height: 20,
    tintColor: "#000E08",
  },
  input: {
    flex: 1,
    fontSize: 12,
    lineHeight: 22,
    letterSpacing: 0,
    color: "#000E08",
    fontFamily: Fonts.body,
    fontWeight: "500",
    padding: 0,
  },
  clearButton: {
    padding: 4,
    marginLeft: 8,
  },
  clearIcon: {
    width: 22,
    height: 22,
    tintColor: "#000E08",
  },
  peopleLabel: {
    fontSize: 20,
    fontWeight: "700",
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
    color: Colors.text,
    fontFamily: Fonts.heading,
  },
  resultRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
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
