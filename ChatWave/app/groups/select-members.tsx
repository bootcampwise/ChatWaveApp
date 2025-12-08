import InitialAvatar from "@/components/ui/InitialAvatar";
import { Colors, Fonts } from "@/constants/Color";
import { useSelectMembers } from "@/hooks/screens/useSelectMembers";
import { useRouter } from "expo-router";
import React from "react";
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
  const {
    list,
    selectedIds,
    searchText,
    setSearchText,
    showSearch,
    setShowSearch,
    sections,
    toggleSelect,
    handleDone,
  } = useSelectMembers();

  // Search view
  if (showSearch) {
    return (
      <SafeAreaView style={styles.container}>
        {/* Search Bar */}
        <View style={styles.searchHeader}>
          <TouchableOpacity onPress={() => setShowSearch(false)} style={styles.searchBackButton}>
            <Image
              source={require("../../assets/images/arrow.png")}
              style={styles.searchBackIcon}
            />
          </TouchableOpacity>

          <TextInput
            placeholder="Search contacts..."
            placeholderTextColor={Colors.textMuted}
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

                {item.photoURL && item.photoURL.trim() !== "" ? (
                  <Image source={{ uri: item.photoURL }} style={styles.avatar} />
                ) : (
                  <View style={styles.avatarWrapper}>
                    <InitialAvatar name={item.userName} size={48} />
                  </View>
                )}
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
          contentContainerStyle={styles.listContent}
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
        {/* Left: Arrow Icon */}
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Image
            source={require("../../assets/images/arrow.png")}
            style={styles.backIcon}
          />
        </TouchableOpacity>

        {/* Center: Selected Members Count */}
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Select Members</Text>
          {selectedIds.length > 0 && (
            <Text style={styles.selectedCount}>
              {selectedIds.length} selected
            </Text>
          )}
        </View>

        {/* Right: Search Icon */}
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

              {item.photoURL && item.photoURL.trim() !== "" ? (
                <Image source={{ uri: item.photoURL }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarWrapper}>
                  <InitialAvatar name={item.userName} size={48} />
                </View>
              )}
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
          contentContainerStyle={styles.listContentLarge}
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
    backgroundColor: Colors.black,
  },
  header: {
    height: 130,
    backgroundColor: Colors.black,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 40,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  backIcon: {
    width: 20,
    height: 20,
    tintColor: Colors.white,
    resizeMode: "contain",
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
    borderColor: Colors.textMuted,
    justifyContent: "center",
    alignItems: "center",
  },
  headerIcon: {
    width: 22,
    height: 22,
    tintColor: Colors.textMuted,
  },
  headerTitle: {
    color: Colors.white,
    fontSize: 20,
    lineHeight: 24,
    fontWeight: "500",
    fontFamily: Fonts.body,
  },
  selectedCount: {
    color: Colors.primary,
    fontSize: 14,
    lineHeight: 18,
    marginTop: 4,
    fontFamily: Fonts.body,
    fontWeight: "500",
  },
  whiteCard: {
    flex: 1,
    backgroundColor: Colors.white,
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
  },
  myContactLabel: {
    paddingHorizontal: 24,
    paddingVertical: 16,
    fontSize: 13,
    lineHeight: 16,
    color: Colors.textMuted,
    fontWeight: "600",
    fontFamily: Fonts.subheading,
    textTransform: "uppercase",
  },
  sectionHeader: {
    paddingHorizontal: 24,
    paddingVertical: 8,
    backgroundColor: Colors.surfaceAlt,
  },
  sectionLetter: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: "700",
    fontFamily: Fonts.heading,
    color: Colors.text,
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
    borderColor: Colors.border,
    marginRight: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  checkboxSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  checkmark: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: "bold",
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 16,
  },
  avatarWrapper: {
    marginRight: 16,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    lineHeight: 22,
    fontWeight: "500",
    fontFamily: Fonts.body,
    color: Colors.text,
  },
  status: {
    fontSize: 14,
    lineHeight: 18,
    color: Colors.textMuted,
    fontFamily: Fonts.body,
    marginTop: 2,
  },
  doneButtonContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.white,
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  doneButton: {
    backgroundColor: Colors.primary,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: "center",
  },
  doneButtonText: {
    color: Colors.white,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: "600",
    fontFamily: Fonts.body,
  },
  // Search view styles
  searchHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  searchBackButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },
  searchBackIcon: {
    width: 20,
    height: 20,
    tintColor: Colors.text,
    resizeMode: "contain",
  },
  searchInput: {
    flex: 1,
    fontSize: 17,
    lineHeight: 20,
    color: Colors.text,
    fontFamily: Fonts.body,
  },
  clearText: {
    fontSize: 28,
    color: Colors.textMuted,
    paddingHorizontal: 8,
  },
  listContent: {
    paddingBottom: 20,
  },
  listContentLarge: {
    paddingBottom: 100,
  },
});

