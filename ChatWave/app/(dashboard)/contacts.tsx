// app/(tabs)/contacts.tsx
import React, { useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  Image,
  StyleSheet,
  SafeAreaView,
} from "react-native";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { fetchContacts } from "@/store/contactSlice";

export default function Contacts() {
  const dispatch = useAppDispatch();
  const { list } = useAppSelector((state) => state.contacts);

  useEffect(() => {
    dispatch(fetchContacts());
  }, [dispatch]);

  return (
    <SafeAreaView style={styles.container}>
      {/* Black Header - bilkul tera wala */}
      <View style={styles.header}>
        <Image
          source={require("../../assets/images/search.png")}
          style={styles.headerIcon}
        />
        <Text style={styles.headerTitle}>Contacts</Text>
        <Image
          source={require("../../assets/images/contact.png")}
          style={styles.headerIcon}
        />
      </View>

      {/* White Card Area */}
      <View style={styles.card}>
        {/* "My Contact" Label */}
        <Text style={styles.label}>My Contact</Text>

        {/* User List */}
        <FlatList
          data={list}
          keyExtractor={(item) => item.uid}
          renderItem={({ item }) => (
            <View style={styles.userRow}>
              <Image
                source={{ uri: item.photoURL || "https://via.placeholder.com/60" }}
                style={styles.avatar}
              />
              <View style={styles.userInfo}>
                <Text style={styles.userName}>{item.userName}</Text>
                <Text style={styles.status}>
                  {item.status || "Hey there! I am using ChatWave"}
                </Text>
              </View>
            </View>
          )}
          showsVerticalScrollIndicator={false}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "black",
  },
  header: {
    height: 135,
    backgroundColor: "black",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 50,
  },
  headerIcon: {
    width: 24,
    height: 24,
  },
  headerTitle: {
    color: "white",
    fontSize: 18,
    fontWeight: "600",
  },
  card: {
    flex: 1,
    backgroundColor: "white",
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    overflow: "hidden",
  },
  label: {
    paddingHorizontal: 20,
    paddingVertical: 15,
    fontSize: 13,
    color: "#888",
    fontWeight: "600",
    backgroundColor: "#f7f7f7",
  },
  userRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 15,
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