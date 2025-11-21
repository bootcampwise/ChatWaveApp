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

export default function Contacts() {
  const dispatch = useAppDispatch();
  const { list } = useAppSelector((state) => state.contacts);
  const [showSearch, setShowSearch] = React.useState(false);

  useEffect(() => {
    dispatch(fetchContacts());
  }, [dispatch]);

  // for getting the grouped elements using sectionList
  const sections = React.useMemo(() => {
    const groups: any = {};
    list.forEach((user) => {
      const letter = user.userName.charAt(0).toUpperCase();
      if (!groups[letter]) groups[letter] = [];
      groups[letter].push(user);
    });
    // keys with value of sectionList 
    return Object.keys(groups)
      .sort()
      .map((letter) => ({
         title: letter,
        data: groups[letter] 
      }));
  }, [list]);

  // use this compo for search page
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

      {/* White Card */}
      <View style={styles.whiteCard}>
        <Text style={styles.myContactLabel}>My Contact</Text>

        <SectionList
          sections={sections}
          keyExtractor={(item) => item.uid}
          renderItem={({ item }) => (
            <View style={styles.userRow}>
              <Image source={{ uri: item.photoURL }} style={styles.avatar} />
              <View style={styles.userInfo}>
                <Text style={styles.userName}>{item.userName}</Text>
                <Text style={styles.status}>
                  {item.bio || item.status || "Hey there! I am using ChatWave"}
                </Text>
              </View>
            </View>
          )}
          renderSectionHeader={({ section }) => (
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionLetter}>{section.title}</Text>
            </View>
          )}
          showsVerticalScrollIndicator={false}
        />
      </View>
    </SafeAreaView>
  );
}

// Styles same as before (copy-paste kar lena)
const styles = StyleSheet.create({
  container: { 
     flex: 1, 
     backgroundColor: "black"
     },
  header: { height: 130, backgroundColor: "black", flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 24, paddingTop: 40 },
  iconCircle: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: "#363F3B", justifyContent: "center", alignItems: "center" },
  headerIcon: { width: 22, height: 22, tintColor: "#999" },
  headerTitle: { color: "white", fontSize: 20, fontWeight: "600" },
  whiteCard: { flex: 1, backgroundColor: "white", borderTopLeftRadius: 34, borderTopRightRadius: 34 },
  myContactLabel: { paddingHorizontal: 24, paddingVertical: 16, fontSize: 13, color: "#888", fontWeight: "600" },
  sectionHeader: { paddingHorizontal: 24, paddingVertical: 8 },
  sectionLetter: { fontSize: 18, fontWeight: "bold", color: "#333" },
  userRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 24, paddingVertical: 14 },
  avatar: { width: 48, height: 48, borderRadius: 24, marginRight: 16 },
  userInfo: { flex: 1 },
  userName: { fontSize: 17, fontWeight: "500", color: "#000" },
  status: { fontSize: 14, color: "#666", marginTop: 2 },
});