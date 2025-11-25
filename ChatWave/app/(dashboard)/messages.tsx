import TypingDots from "@/components/ui/TypingDots";
import { auth } from "@/firebase/firebase";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { listenToInbox, listenToTypingForPreview } from "@/store/slices/chatPreviewsSlice";
import { useRouter } from "expo-router";
import React, { useEffect } from "react";
import {
    FlatList,
    Image,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// MOCK STATUS (Kept for UI structure)
const mockStatuses = [
  { id: "1", name: "My status", image: "https://randomuser.me/api/portraits/men/32.jpg", hasStory: true },
  { id: "2", name: "Adil", image: "https://randomuser.me/api/portraits/men/45.jpg", hasStory: true },
  { id: "3", name: "Marina", image: "https://randomuser.me/api/portraits/women/44.jpg", hasStory: true },
  { id: "4", name: "Dean", image: "https://randomuser.me/api/portraits/men/62.jpg", hasStory: false },
  { id: "5", name: "Max", image: "https://randomuser.me/api/portraits/men/86.jpg", hasStory: true },
];

// Helper function to format the timestamp (e.g., "10:30 AM" or "Yesterday")
const formatTime = (isoString: string | null): string => {
  if (!isoString) return "";
  try {
    const date = new Date(isoString);
    const now = new Date();

    if (date.toDateString() === now.toDateString()) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    // Simple date format for older messages
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  } catch {
    return "";
  }
};

export default function Messages() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  // We use `previews` from the chatPreview slice to power the inbox list
  const { previews } = useAppSelector((state) => state.chatPreview);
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
  const handleOpenChat = (item: typeof previews[0]) => {
    console.log('[Messages] Opening chat:', {
      type: item.type,
      conversationId: item.conversationId,
      isGroup: item.type === 'group'
    });
    
    if (item.type === 'group') {
      // Navigate to group conversation
      router.push({
        pathname: "/chat/conversation",
        params: {
          conversationId: item.conversationId,
          type: 'group',
          groupName: item.groupName ,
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
          otherUserName: item.otherUserName ,
          otherUserPhoto: item.otherUserPhoto ,
        },
      });
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity>
          <Image source={require("../../assets/images/search.png")} style={styles.searchIcon} />
        </TouchableOpacity>
        <Text style={styles.title}>Home</Text>
        <Image
          source={{ uri: auth.currentUser?.photoURL || "https://via.placeholder.com/60" }}
          style={styles.profilePic}
        />
      </View>

      {/* STATUS BAR */}
      <View style={styles.statusBar}>
        <ScrollView horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.statusScroll}>
          {mockStatuses.map((item) => (
            <TouchableOpacity key={item.id} style={styles.statusItem}>
              <View style={styles.ring}>
                {item.hasStory && <View style={styles.purpleRing} />}
                <Image source={{ uri: item.image }} style={styles.statusImage} />
              </View>
              <Text style={styles.statusName} numberOfLines={1}>
                {item.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* CHAT LIST */}
      <View style={styles.chatContainer}>
        {previews.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No messages yet</Text>
            <Text style={styles.emptySub}>Start a conversation!</Text>
          </View>
        ) : (
          <FlatList
            data={previews}
            keyExtractor={(item) => item.conversationId}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => {
              const unread = item.unreadCount;
              const isMine = item.lastMessageBy === currentUserId;
              const timeDisplay = formatTime(item.lastMessageTime);
              
              // Determine display name and photo based on chat type
              const isGroup = item.type === 'group';
              const displayName = isGroup ? item.groupName : (item.otherUserName || item.otherUserId);
              const displayPhoto = isGroup ? item.groupPhoto : item.otherUserPhoto;
              
              // Check if anyone is typing
              const typingUsers = item.typingUsers || [];
              const isTyping = typingUsers.length > 0;
              
              // Debug log to see what data we have
              console.log('[Messages] Rendering chat:', {
                conversationId: item.conversationId,
                type: item.type,
                displayName,
                displayPhoto,
                hasPhoto: !!displayPhoto,
                isTyping,
                typingCount: typingUsers.length
              });

              return (
                <TouchableOpacity 
                  style={styles.chatRow} 
                  onPress={() => handleOpenChat(item)}
                >
                  {/* AVATAR */}
                  <View style={styles.avatarWrapper}>
                    <Image
                      source={{ 
                        uri: (displayPhoto && displayPhoto.trim() !== '') 
                          ? displayPhoto 
                          : `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName ||"")}&size=120&background=8B4EFF&color=fff`
                      }} 
                      style={styles.avatar}
                    />
                    {!isGroup && <View style={styles.onlineDot} />}
                  </View>

                  {/* NAME + LAST MESSAGE OR TYPING INDICATOR */}
                  <View style={styles.chatInfo}>
                    <Text style={styles.chatName}>{displayName }</Text>
                    
                    {isTyping ? (
                      <View style={styles.typingRow}>
                        <Text style={styles.typingIndicatorText}>
                          {isGroup
                            ? typingUsers.length === 1
                              ? `${typingUsers[0].userName} is typing`
                              : typingUsers.length === 2
                              ? `${typingUsers[0].userName} and ${typingUsers[1].userName} are typing`
                              : `${typingUsers[0].userName}, ${typingUsers[1].userName} and ${typingUsers.length - 2} others are typing`
                            : "typing"}
                        </Text>
                        <TypingDots />
                      </View>
                    ) : (
                      <Text 
                        style={[styles.lastMsg, unread > 0 && styles.unreadMessageText]} 
                        numberOfLines={1}
                      >
                        {isMine && "You: "}
                        {item.lastMessageText}
                      </Text>
                    )}
                  </View>
                  
                  {/* TIME & UNREAD COUNT */}
                  <View style={styles.timeAndBadge}>
                    <Text style={styles.timeText}>{timeDisplay}</Text>
                    {unread > 0 && (
                      <View style={styles.unreadBadge}>
                        <Text style={styles.unreadText}>{unread}</Text>
                      </View>
                    )}
                  </View>
                </TouchableOpacity>
              );
            }}
          />
        )}
      </View>

      {/* Floating Action Button for Creating Group */}
      <TouchableOpacity 
        style={styles.fab}
        onPress={() => router.push('/groups/create' )}
        activeOpacity={0.8}
      >
        <Text style={styles.fabIcon}>+</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  header: {
    height: 100,
    backgroundColor: "#000",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  searchIcon: { width: 24, height: 24, tintColor: "#999" },
  title: { color: "#fff", fontSize: 22, fontWeight: "600" },
  profilePic: { width: 40, height: 40, borderRadius: 20 },

  statusBar: { 
    paddingVertical: 16, 
    backgroundColor: "#000",
    paddingTop: 8,
    paddingBottom: 12,
  },
  statusScroll: { paddingHorizontal: 16 },
  statusItem: { alignItems: "center", marginRight: 20, width: 80 },

  ring: { 
    position: "relative",
    width: 64,
    height: 64,
    justifyContent: "center",
    alignItems: "center",
  },
  purpleRing: {
    position: "absolute",
    top: -4,
    left: -4,
    right: -4,
    bottom: -4,
    borderRadius: 38,
    borderWidth: 3,
    borderColor: "#8B4EFF",
    zIndex: 1,
  },
  statusImage: { width: 64, height: 64, borderRadius: 32, borderWidth: 3, borderColor: "#000" },
  statusName: { color: "#ccc", fontSize: 12, marginTop: 6, maxWidth: 70 },

  chatContainer: {
    flex: 1,
    backgroundColor: "#fff",
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
    paddingTop: 8,
    overflow: "hidden",
  },

  emptyContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  emptyText: { fontSize: 18, color: "#999", fontWeight: "600" },
  emptySub: { fontSize: 14, color: "#aaa", marginTop: 8 },

  chatRow: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingVertical: 16,
    alignItems: "center",
    borderBottomWidth: 0.5,
    borderBottomColor: "#eee",
  },
  avatarWrapper: { position: "relative" },
  avatar: { width: 56, height: 56, borderRadius: 28 },
  onlineDot: {
    width: 14,
    height: 14,
    backgroundColor: "#4CAF50",
    borderRadius: 7,
    borderWidth: 3,
    borderColor: "#fff",
    position: "absolute",
    bottom: 0,
    right: 0,
  },
  chatInfo: { flex: 1, marginLeft: 16 },
  chatName: { fontSize: 17, fontWeight: "600", color: "#000" },
  lastMsg: { fontSize: 14, color: "#666", marginTop: 4 },
  unreadMessageText: { fontWeight: "bold", color: "#000" }, // Highlight unread messages
  
  // Typing Indicator
  typingRow: { 
    flexDirection: "row", 
    alignItems: "center", 
    marginTop: 4 
  },
  typingIndicatorText: { 
    fontSize: 14, 
    color: "#797C7B", 
    fontStyle: "italic" 
  },

  timeAndBadge: { alignItems: "flex-end" },
  timeText: { fontSize: 12, color: "#999", marginBottom: 4 },
  
  unreadBadge: {
    backgroundColor: "#E91E63",
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 8,
    paddingHorizontal: 5,
  },
  unreadText: { color: "#fff", fontSize: 11, fontWeight: "bold" },
  
  // Floating Action Button
  fab: {
    position: "absolute",
    bottom: 20,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#8B4EFF",
    justifyContent: "center",
    alignItems: "center",
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  fabIcon: {
    color: "#fff",
    fontSize: 28,
    fontWeight: "600",
  },
});