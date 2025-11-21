import React, { useState } from "react";
import {
  View,
  Text,
  FlatList,
  Image,
  StyleSheet,
  TextInput,
  TouchableOpacity,
 
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAppSelector } from "@/hooks/redux";

interface Props {
  onClose: () => void;
}

export default function SearchContactsScreen({ onClose }: Props) {
  const { list } = useAppSelector((state) => state.contacts);
  const [searchText, setSearchText] = useState("");

  const filteredList = list.filter((user) =>
    user.userName.toLowerCase().includes(searchText.toLowerCase())
  );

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
          placeholderTextColor="#999"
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
        renderItem={({ item }) => (
          <View style={styles.resultRow}>
            <Image
              source={{ uri: item.photoURL || "https://via.placeholder.com/60" }}
              style={styles.avatar}
            />
            <View style={styles.info}>
              <Text style={styles.name}>{item.userName}</Text>
              <Text style={styles.status}>
                {item.bio || "Hey there! I am using ChatWave"}
              </Text>
            </View>
          </View>
        )}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "white" },
  searchHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  searchIcon: { width: 22, height: 22, marginRight: 12 },
  input: { flex: 1, fontSize: 17, color: "#000" },
  clearText: { fontSize: 28, color: "#999", paddingHorizontal: 8 },
  peopleLabel: { fontSize: 20, fontWeight: "bold", padding: 20, paddingBottom: 10, color: "#333" },
  resultRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 20, paddingVertical: 14 },
  avatar: { width: 50, height: 50, borderRadius: 25, marginRight: 16 },
  info: { flex: 1 },
  name: { fontSize: 17, fontWeight: "500", color: "#000" },
  status: { fontSize: 14, color: "#666", marginTop: 2 },
});