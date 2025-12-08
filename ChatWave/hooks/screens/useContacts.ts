import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { createConversation } from "@/store/slices/chatPreviewsSlice";
import { fetchContacts } from "@/store/slices/contactSlice";
import { User } from "@/types";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";

export const useContacts = () => {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { list, isLoading } = useAppSelector((state) => state.contacts);
  const [showSearch, setShowSearch] = useState(false);

  useEffect(() => {
    dispatch(fetchContacts());
  }, [dispatch]);

  // A-Z Grouped Contacts using sectionList
  const sections = useMemo(() => {
    const groups: Record<string, User[]> = {};
    list.forEach((user) => {
      const letter = user.userName.charAt(0).toUpperCase();
      if (!groups[letter]) groups[letter] = [];
      groups[letter].push(user);
    });
    // Sort them
    return Object.keys(groups)
      .sort()
      .map((letter) => ({
        title: letter,
        data: groups[letter],
      }));
  }, [list]);

  // TAP ON CONTACT → START CHAT + GO TO CHAT SCREEN
  const handleUserPress = async (user: User) => {
    try {
      // Start the conversation between User - Pass object with targetUserId
      const result = await dispatch(createConversation({ targetUserId: user.uid })).unwrap();
      const conversationId = result;

      // Redirect to Conversation Screen with all needed data
      router.push({
        pathname: "/chat/conversation",
        params: {
          conversationId,
          otherUserId: user.uid,
          otherUserName: user.userName,
          otherUserPhoto: user.photoURL || "",
        },
      });
    } catch (error) {
      // Optionally handle error with a toast or alert
    }
  };

  return {
    list,
    isLoading,
    showSearch,
    setShowSearch,
    sections,
    handleUserPress,
  };
};

