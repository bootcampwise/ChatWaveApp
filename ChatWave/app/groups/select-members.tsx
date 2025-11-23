import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { fetchContacts } from "@/store/slices/contactSlice";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
    Image,
    SectionList,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function SelectMembers() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { list } = useAppSelector((state) => state.contacts);
  const params = useLocalSearchParams();

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [searchText, setSearchText] = useState("");
  const [showSearch, setShowSearch] = useState(false);

  // Parse already selected members from params
  useEffect(() => {
    if (params.alreadySelected) {
      try {
        const alreadySelectedIds = JSON.parse(params.alreadySelected as string);
        setSelectedIds(alreadySelectedIds);
      } catch (error) {
        console.error("Failed to parse alreadySelected:", error);
      }
    }
  }, [params.alreadySelected]);

  // Fetch contacts if not already loaded
  useEffect(() => {
    if (list.length === 0) {
      dispatch(fetchContacts());
    }
  }, [dispatch, list.length]);

  // Filter contacts by search text
  const filteredList = useMemo(() => {
    if (!searchText) return list;
    return list.filter((user) =>
      user.userName.toLowerCase().includes(searchText.toLowerCase())
    );
  }, [list, searchText]);

  // Group contacts A-Z for section list
  const sections = useMemo(() => {
    const groups: Record<string, any[]> = {};
    filteredList.forEach((user) => {
      const letter = user.userName.charAt(0).toUpperCase();
      if (!groups[letter]) groups[letter] = [];
      groups[letter].push(user);
    });
    return Object.keys(groups)
      .sort()
      .map((letter) => ({
        title: letter,
        data: groups[letter],
      }));
  }, [filteredList]);

  // Toggle member selection
  const toggleSelect = (userId: string) => {
    setSelectedIds((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  // Return selected members to Create Group screen
  const handleDone = () => {
    const selectedMembers = list.filter((u) => selectedIds.includes(u.uid));
    router.push({
      pathname: "/groups/create",
      params: {
        selectedMembers: JSON.stringify(selectedMembers),
      },
    });
  };

  // Search view
  if (showSearch) {
    return (
      <SafeAreaView style={styles.container}>
        {/* Search Bar */}
        <View style={styles.searchHeader}>
          <TouchableOpacity onPress={() => setShowSearch(false)}>
            <Image
              source={require("../../assets/images/arrow.png")}
              style={styles.backIcon}
            />
          </TouchableOpacity>

          <TextInput
            placeholder="Search contacts..."
            placeholderTextColor="#999"
            style={styles.searchInput}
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

        {/* Search Results */}
        <View style={styles.whiteCard}>
          <SectionList
            sections={sections}
            keyExtractor={(item) => item.uid}
            renderItem={({ item }) => (
              <TouchableOpacity
                onPress={() => toggleSelect(item.uid)}
                activeOpacity={0.7}
                style={styles.userRow}
              >
                {/* Checkbox */}
                <View
                  style={[
                    styles.checkbox,
                    selectedIds.includes(item.uid) && styles.checkboxSelected,
                  ]}
                >
                  {selectedIds.includes(item.uid) && (
                    <Text style={styles.checkmark}>✓</Text>
                  )}
                </View>

                <Image
                  source={{
                    uri:
                      item.photoURL ||
                      `https://ui-avatars.com/api/?name=${encodeURIComponent(
                        item.userName
                      )}&size=120&background=8B4EFF&color=fff`,
                  }}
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

  // Main view
  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Black Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <View style={styles.iconCircle}>
            <Image
              source={require("../../assets/images/arrow.png")}
              style={styles.headerBackIcon}
            />
          </View>
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Select Members</Text>
          {selectedIds.length > 0 && (
            <Text style={styles.selectedCount}>
              {selectedIds.length} selected
            </Text>
          )}
        </View>

        <TouchableOpacity onPress={() => setShowSearch(true)}>
          <View style={styles.iconCircle}>
            <Image
              source={require("../../assets/images/search.png")}
              style={styles.headerIcon}
            />
          </View>
        </TouchableOpacity>
      </View>

      {/* White Card - Contact List */}
      <View style={styles.whiteCard}>
        <Text style={styles.myContactLabel}>Select from contacts</Text>

        <SectionList
          sections={sections}
          keyExtractor={(item) => item.uid}
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => toggleSelect(item.uid)}
              activeOpacity={0.7}
              style={styles.userRow}
            >
              {/* Checkbox */}
              <View
                style={[
                  styles.checkbox,
                  selectedIds.includes(item.uid) && styles.checkboxSelected,
                ]}
              >
                {selectedIds.includes(item.uid) && (
                  <Text style={styles.checkmark}>✓</Text>
                )}
              </View>

              <Image
                source={{
                  uri:
                    item.photoURL ||
                    `https://ui-avatars.com/api/?name=${encodeURIComponent(
                      item.userName
                    )}&size=120&background=8B4EFF&color=fff`,
                }}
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
          contentContainerStyle={{ paddingBottom: 100 }}
        />
      </View>

      {/* Done Button - Fixed at bottom */}
      {selectedIds.length > 0 && (
        <View style={styles.doneButtonContainer}>
          <TouchableOpacity style={styles.doneButton} onPress={handleDone}>
            <Text style={styles.doneButtonText}>
              Done ({selectedIds.length})
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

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
  headerCenter: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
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
  headerBackIcon: {
    width: 20,
    height: 16,
    tintColor: "#999",
    transform: [{ rotate: "180deg" }],
  },
  headerTitle: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "600",
  },
  selectedCount: {
    color: "#8B4EFF",
    fontSize: 14,
    marginTop: 4,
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
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#ccc",
    marginRight: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  checkboxSelected: {
    backgroundColor: "#8B4EFF",
    borderColor: "#8B4EFF",
  },
  checkmark: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "bold",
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
    color: "#000E08",
  },
  status: {
    fontSize: 14,
    color: "#797C7B",
    marginTop: 2,
  },
  doneButtonContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#fff",
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: "#eee",
  },
  doneButton: {
    backgroundColor: "#8B4EFF",
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: "center",
  },
  doneButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  // Search view styles
  searchHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  backIcon: {
    width: 22,
    height: 22,
    marginRight: 12,
    tintColor: "#000",
    transform: [{ rotate: "180deg" }],
  },
  searchInput: {
    flex: 1,
    fontSize: 17,
    color: "#000",
  },
  clearText: {
    fontSize: 28,
    color: "#999",
    paddingHorizontal: 8,
  },
});

