import { useAppDispatch } from "@/hooks/redux";
import { useChatMedia } from "@/hooks/useChatMedia";
import { sendContact } from "@/store/slices/messagesSlice";
import {
    Cairo_500Medium,
    Cairo_600SemiBold,
    useFonts,
} from "@expo-google-fonts/cairo";
import * as Contacts from "expo-contacts";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
    ActivityIndicator,
    FlatList,
    Image,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ContactPicker() {
  const [fontsLoaded] = useFonts({
    Cairo_600SemiBold,
    Cairo_500Medium,
  });

  const router = useRouter();
  const params = useLocalSearchParams();
  const conversationId = params.conversationId as string;
  const type = (params.type as string) || "direct";
  const otherUserId = params.otherUserId as string | undefined;

  const dispatch = useAppDispatch();
  const { fetchContacts, loading } = useChatMedia();
  const [contacts, setContacts] = useState<Contacts.Contact[]>([]);
  const [filteredContacts, setFilteredContacts] = useState<Contacts.Contact[]>([]);
  const [searchText, setSearchText] = useState("");

  useEffect(() => {
    loadContacts();
  }, []);

//   useEffect(() => {
//     if (searchText.trim()) {
//       const filtered = contacts.filter((contact) => {
//         const name = contact.name?.toLowerCase() || "";
//         const phone = contact.phoneNumbers?.[0]?.number?.toLowerCase() || "";
//         const email = contact.emails?.[0]?.email?.toLowerCase() || "";
//         const search = searchText.toLowerCase();
//         return name.includes(search) || phone.includes(search) || email.includes(search);
//       });
//       setFilteredContacts(filtered);
//     } else {
//       setFilteredContacts(contacts);
//     }
//   }, [searchText, contacts]);

  const loadContacts = async () => {
    const fetchedContacts = await fetchContacts();
    if (fetchedContacts) {
      // Sort contacts alphabetically
      const sorted = fetchedContacts.sort((a, b) => {
        const nameA = a.name || "";
        const nameB = b.name || "";
        return nameA.localeCompare(nameB);
      });
      setContacts(sorted);
      setFilteredContacts(sorted);
    }
  };

  const handleSelectContact = async (contact: Contacts.Contact) => {
    if (!contact.name) return; // Skip if no name

    // Format contact data for sending
    const contactData = {
      name: contact.name,
      phoneNumbers: contact.phoneNumbers?.map((p) => p.number).filter((num): num is string => !!num) || [],
      emails: contact.emails?.map((e) => e.email).filter((email): email is string => !!email) || [],
      imageUri: contact.image?.uri || null,
    };

    try {
      // Send contact directly to chat
      await dispatch(
        sendContact({
          conversationId,
          contactData,
          receiverId: type === "direct" ? otherUserId : undefined,
        })
      ).unwrap();

      // Navigate back after successful send
      router.back();
    } catch (error) {
      console.error("Failed to send contact:", error);
      // Optionally show error alert
    }
  };

  const renderContact = ({ item }: { item: Contacts.Contact }) => {
    const name = item.name ;
    const phone = item.phoneNumbers?.[0]?.number || "";
    const email = item.emails?.[0]?.email || "";

    return (
      <TouchableOpacity
        style={styles.contactItem}
        onPress={() => handleSelectContact(item)}
        activeOpacity={0.7}
      >
        <View style={styles.avatarContainer}>
          {item.image?.uri ? (
            <Image source={{ uri: item.image.uri }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Text style={styles.avatarText}>
                {name.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
        </View>
        <View style={styles.contactInfo}>
          <Text style={styles.contactName}>{name}</Text>
          {phone ? <Text style={styles.contactDetail}>{phone}</Text> : null}
          {email && !phone ? <Text style={styles.contactDetail}>{email}</Text> : null}
        </View>
      </TouchableOpacity>
    );
  };

  if (!fontsLoaded) return null;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Image
            source={require("../../assets/images/arrow.png")}
            style={styles.backIcon}
          />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Select Contact</Text>
        <View style={styles.placeholder} />
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#43116A" />
          <Text style={styles.loadingText}>Loading contacts...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredContacts}
          renderItem={renderContact}
          keyExtractor={(item, index) => (item as any).id || item.name || `contact-${index}`}
          contentContainerStyle={styles.listContainer}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No contacts found</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#EEFAF8",
  },
  backButton: {
    padding: 4,
  },
  backIcon: {
    width: 20,
    height: 16,
    tintColor: "#000E08",
    resizeMode: "contain",
  },
  headerTitle: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 18,
    fontWeight: "700",
    color: "#000E08",
  },
  placeholder: {
    width: 28,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: "#797C7B",
  },
  listContainer: {
    paddingVertical: 8,
  },
  contactItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F5F5F5",
  },
  avatarContainer: {
    marginRight: 12,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  avatarPlaceholder: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#43116A",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "600",
  },
  contactInfo: {
    flex: 1,
  },
  contactName: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 16,
    fontWeight: "600",
    color: "#000E08",
    marginBottom: 4,
  },
  contactDetail: {
    fontFamily: "Circular Std",
    fontSize: 14,
    color: "#797C7B",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    color: "#797C7B",
  },
});

