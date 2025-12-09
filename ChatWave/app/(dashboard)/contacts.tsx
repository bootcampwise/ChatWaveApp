// app/(dashboard)/contacts.tsx
import SearchContactsScreen from "@/components/SearchContactScreen";
import InitialAvatar from "@/components/ui/InitialAvatar";
import LoadingScreen from "@/components/ui/LoadingScreen";
import { Colors, Fonts } from "@/constants/Color";
import { useContacts } from "@/hooks/screens/useContacts";
import React from "react";
import {
  Image,
  SectionList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Contacts() {
  const {
    list,
    isLoading,
    showSearch,
    setShowSearch,
    sections,
    handleUserPress,
  } = useContacts();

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

            return (
              <TouchableOpacity
                onPress={() => handleUserPress(item)}
                activeOpacity={0.7}
                style={styles.userRow}
              >
                {hasPhoto ? (
                  <Image
                    source={{ uri: item.photoURL || "" }}
                    style={styles.avatar}
                  />
                ) : (
                  <View style={styles.avatarWrapper}>
                    <InitialAvatar name={item.userName} size={52} />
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


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.black,
  },
  header: {
    height: 135,
    backgroundColor: Colors.black,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 24,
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
    fontFamily: Fonts.heading,
    fontWeight: "bold",
    lineHeight: 20
  },
  whiteCard: {
    flex: 1,
    backgroundColor: Colors.white,
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
    marginTop: -20,
  },
  myContactLabel: {
    paddingHorizontal: 24,
    paddingVertical: 24,
    fontSize: 16,
    color: Colors.text,
    fontFamily: Fonts.heading,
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
    fontFamily: Fonts.heading,
    color: Colors.text,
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
  avatarWrapper: {
    marginRight: 16,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    lineHeight: 22,
    fontFamily: Fonts.body,
    fontWeight: "500",
    color: Colors.text,
    flexShrink: 1,
  },
  status: {
    fontSize: 12,
    lineHeight: 12,
    color: Colors.textMuted,
    marginTop: 5,
    height:20,
    fontFamily: Fonts.body,
  },
});


