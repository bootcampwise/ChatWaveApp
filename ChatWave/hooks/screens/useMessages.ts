import { auth } from "@/firebase/firebase";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { listenToInbox, listenToTypingForPreview } from "@/store/slices/chatPreviewsSlice";
import { ChatPreview } from "@/types";
import { useRouter } from "expo-router";
import { useEffect } from "react";

export const useMessages = () => {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { previews, loading } = useAppSelector((state) => state.chatPreview);
  const currentUser = useAppSelector((state) => state.auth.user);
  const currentUserId = auth.currentUser?.uid;

  // 1. LISTENING TO INBOX
  useEffect(() => {
    // Start the real-time listener for the user's inbox/previews list
    dispatch(listenToInbox());

    // The cleanup is handled within listenToInbox itself (it kills the previous listener)
    // but the clearInbox reducer should be dispatched if the component unmounts entirely (e.g., app closes)
    return () => {
      // If we had a dedicated stop/clear thunk, it would go here.
      // Since listenToInbox handles stopping the previous one, we just rely on that for navigation.
    };
  }, [dispatch]);

  // 2. LISTENING TO TYPING STATUS FOR VISIBLE CHATS
  useEffect(() => {
    // Listen to typing status for top 15 chats (performance optimization)
    const visibleChats = previews.slice(0, 15);
    visibleChats.forEach((chat) => {
      dispatch(listenToTypingForPreview({ conversationId: chat.conversationId }));
    });
  }, [previews, dispatch]);

  // Handler for opening a chat. This navigates to the Conversation screen.
  const handleOpenChat = (item: ChatPreview) => {
    if (item.type === 'group') {
      // Navigate to group conversation
      router.push({
        pathname: "/chat/conversation",
        params: {
          conversationId: item.conversationId,
          type: 'group',
          groupName: item.groupName,
          groupPhoto: item.groupPhoto || "",
          memberIds: (item.memberIds || []).join(","),
        },
      });
    } else {
      // Navigate to direct conversation
      router.push({
        pathname: "/chat/conversation",
        params: {
          conversationId: item.conversationId,
          type: 'direct',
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
  };
};

