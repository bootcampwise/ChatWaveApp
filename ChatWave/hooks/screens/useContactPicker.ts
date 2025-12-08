import { useAppDispatch } from "@/hooks/redux";
import { useChatMedia } from "@/hooks/useChatMedia";
import { sendContact } from "@/store/slices/messagesSlice";
import * as Contacts from "expo-contacts";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";

export const useContactPicker = () => {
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

  useEffect(() => {
    if (searchText.trim() === "") {
      setFilteredContacts(contacts);
    } else {
      const filtered = contacts.filter((contact) =>
        contact.name?.toLowerCase().includes(searchText.toLowerCase())
      );
      setFilteredContacts(filtered);
    }
  }, [searchText, contacts]);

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
    if (!contact.name) return;

    // Format contact data for sending
    const contactData = {
      name: contact.name,
      phoneNumbers: contact.phoneNumbers?.map((p) => p.number).filter((num): num is string => !!num) || [],
      emails: contact.emails?.map((e) => e.email).filter((email): email is string => !!email) || [],
      imageUri: contact.image?.uri || null,
    };

    try {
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
      // Failed to send contact
    }
  };

  return {
    loading,
    contacts: filteredContacts,
    searchText,
    setSearchText,
    handleSelectContact,
  };
};

