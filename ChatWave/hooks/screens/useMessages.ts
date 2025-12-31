import { auth } from "@/firebase/firebase";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import {
  deleteChatPreview,
  listenToInbox,
  listenToTypingForPreview,
  toggleChatMute,
} from "@/store/slices/chatPreviewsSlice";
import {
  ChatPreview,
  ChatRowData,
  OtherUserProfileData,
  StatusItem,
  TypingUser,
} from "@/types";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import { Swipeable } from "react-native-gesture-handler";

export const useMessages = () => {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { previews, loading } = useAppSelector((state) => state.chatPreview);
  const currentUser = useAppSelector((state) => state.auth.user);
  const currentUserId = auth.currentUser?.uid;

  const [isOpening, setIsOpening] = useState(false);
  const [swipedRowId, setSwipedRowId] = useState<string | null>(null);
  const isNavigatingRef = useRef<boolean>(false);
  const openingConversationIdRef = useRef<string | null>(null);
  const navigationTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const swipeableRefs = useRef<Map<string, Swipeable>>(new Map());

  const mockStatuses: StatusItem[] = [
    {
      id: "1",
      name: "My status",
      image: "https://randomuser.me/api/portraits/men/32.jpg",
      hasStory: true,
    },
    {
      id: "2",
      name: "Adil",
      image: "https://randomuser.me/api/portraits/men/45.jpg",
      hasStory: true,
    },
    {
      id: "3",
      name: "Marina",
      image: "https://randomuser.me/api/portraits/women/44.jpg",
      hasStory: true,
    },
    {
      id: "4",
      name: "Dean",
      image: "https://randomuser.me/api/portraits/men/62.jpg",
      hasStory: false,
    },
    {
      id: "5",
      name: "Max",
      image: "https://randomuser.me/api/portraits/men/86.jpg",
      hasStory: true,
    },
  ];

  const formatTime = (isoString: string | null): string => {
    if (!isoString) return "";
    try {
      const date = new Date(isoString);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMs / 3600000);
      const diffDays = Math.floor(diffMs / 86400000);

      if (diffMins < 1) {
        return "Just now";
      } else if (diffMins < 60) {
        return `${diffMins} min ago`;
      } else if (diffHours < 24) {
        return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
      } else if (diffDays === 1) {
        return "Yesterday";
      } else if (diffDays < 7) {
        return `${diffDays} days ago`;
      } else {
        return date.toLocaleDateString([], { month: "short", day: "numeric" });
      }
    } catch {
      return "";
    }
  };

  const getChatRowData = (item: ChatPreview): ChatRowData => {
    const unread = item.unreadCount;
    const isMine = item.lastMessageBy === currentUserId;
    const timeDisplay = formatTime(item.lastMessageTime);
    const isGroup = item.type === "group";
    const displayName = isGroup
      ? item.groupName
      : item.otherUserName || item.otherUserId;
    const displayPhoto = isGroup ? item.groupPhoto : item.otherUserPhoto;
    const typingUsers = item.typingUsers || [];
    const isTyping = typingUsers.length > 0;

    const userProfileData: OtherUserProfileData | null = isGroup
      ? null
      : {
          userId: item.otherUserId || "",
          userName: item.otherUserName || displayName || "",
          photoURL: displayPhoto || null,
          isOnline: item.otherUserOnline || false,
        };

    return {
      unread,
      isMine,
      timeDisplay,
      isGroup,
      displayName: displayName || "",
      displayPhoto,
      typingUsers,
      isTyping,
      userProfileData,
    };
  };

  const handleChatPress = (item: ChatPreview) => {
    if (isNavigatingRef.current) {
      return;
    }

    if (navigationTimeoutRef.current) {
      clearTimeout(navigationTimeoutRef.current);
    }

    isNavigatingRef.current = true;
    openingConversationIdRef.current = item.conversationId;
    setIsOpening(true);

    handleOpenChat(item);

    navigationTimeoutRef.current = setTimeout(() => {
      isNavigatingRef.current = false;
      openingConversationIdRef.current = null;
      setIsOpening(false);
      navigationTimeoutRef.current = null;
    }, 800);
  };

  const handleCreateGroup = () => {
    router.push("/groups/Create");
  };

  const handleDeleteChat = (conversationId: string) => {
    Alert.alert(
      "Delete Chat",
      "Are you sure you want to delete this chat? This action cannot be undone.",
      [
        {
          text: "Cancel",
          style: "cancel",
          onPress: () => {
            closeSwipeable(conversationId);
          },
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await dispatch(deleteChatPreview({ conversationId })).unwrap();
              closeSwipeable(conversationId);
            } catch (error) {
              Alert.alert("Error", "Failed to delete chat. Please try again.");
            }
          },
        },
      ]
    );
  };

  const handleToggleMute = async (conversationId: string, isMuted: boolean) => {
    try {
      await dispatch(
        toggleChatMute({ conversationId, isMuted: !isMuted })
      ).unwrap();
      closeSwipeable(conversationId);
    } catch (error) {
      Alert.alert("Error", "Failed to update mute status. Please try again.");
    }
  };

  const closeSwipeable = (conversationId: string) => {
    const swipeable = swipeableRefs.current.get(conversationId);
    if (swipeable) {
      swipeable.close();
    }
    setSwipedRowId(null);
  };

  const handleSwipeOpen = (conversationId: string) => {
    if (swipedRowId && swipedRowId !== conversationId) {
      closeSwipeable(swipedRowId);
    }
    setSwipedRowId(conversationId);
  };

  const handleSwipeClose = () => {
    setSwipedRowId(null);
  };

  const getTypingIndicatorText = (
    typingUsers: TypingUser[],
    isGroup: boolean
  ): string => {
    if (!isGroup) {
      return "typing";
    }
    if (typingUsers.length === 1) {
      return `${typingUsers[0].userName} is typing`;
    } else if (typingUsers.length === 2) {
      return `${typingUsers[0].userName} and ${typingUsers[1].userName} are typing`;
    } else {
      return `${typingUsers[0].userName}, ${typingUsers[1].userName} and ${
        typingUsers.length - 2
      } others are typing`;
    }
  };

  useEffect(() => {
    dispatch(listenToInbox());
    return () => {
      if (navigationTimeoutRef.current) {
        clearTimeout(navigationTimeoutRef.current);
      }
      isNavigatingRef.current = false;
      openingConversationIdRef.current = null;
    };
  }, [dispatch]);

  // 2. LISTENING TO TYPING STATUS FOR VISIBLE CHATS
  useEffect(() => {
    const visibleChats = previews.slice(0, 15);
    visibleChats.forEach((chat) => {
      dispatch(
        listenToTypingForPreview({ conversationId: chat.conversationId })
      );
    });
  }, [previews, dispatch]);

  const handleOpenChat = (item: ChatPreview) => {
    if (item.type === "group") {
      router.push({
        pathname: "/chat/Conversation",
        params: {
          conversationId: item.conversationId,
          type: "group",
          groupName: item.groupName,
          groupPhoto: item.groupPhoto || "",
          memberIds: (item.memberIds || []).join(","),
        },
      });
    } else {
      router.push({
        pathname: "/chat/Conversation",
        params: {
          conversationId: item.conversationId,
          type: "direct",
          otherUserId: item.otherUserId,
          otherUserName: item.otherUserName,
          otherUserPhoto: item.otherUserPhoto,
        },
      });
    }
  };

  return {
    previews,
    loading,
    currentUser,
    currentUserId,
    handleOpenChat,
    mockStatuses,
    formatTime,
    getChatRowData,
    handleChatPress,
    handleCreateGroup,
    getTypingIndicatorText,
    isOpening,
    handleDeleteChat,
    handleToggleMute,
    swipeableRefs,
    swipedRowId,
    handleSwipeOpen,
    handleSwipeClose,
  };
};
