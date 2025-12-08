import CurrentUserProfile from "@/components/CurrentUserProfile";
import OtherUserProfile, { OtherUserProfileData } from "@/components/OtherUserProfile";
import LoadingScreen from "@/components/ui/LoadingScreen";
import TypingDots from "@/components/ui/TypingDots";
import { Colors, Fonts } from "@/constants/Color";
import { auth } from "@/firebase/firebase";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { listenToInbox, listenToTypingForPreview } from "@/store/slices/chatPreviewsSlice";
import { Cairo_500Medium, Cairo_600SemiBold, useFonts } from '@expo-google-fonts/cairo';
import { useRouter } from "expo-router";
import React, { useEffect, useRef } from "react";
import {
  ActivityIndicator,
  Animated,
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

// Helper function to format the timestamp (e.g., "2 min ago" or "Yesterday")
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
      return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    } else if (diffDays === 1) {
      return "Yesterday";
    } else if (diffDays < 7) {
      return `${diffDays} days ago`;
    } else {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    }
  } catch {
    return "";
  }
};

// Beautiful Skeleton Loader Component
const SkeletonLoader = () => {
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(shimmerAnim, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [shimmerAnim]);

  const opacity = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.7],
  });

  return (
    <View style={styles.skeletonContainer}>
      {[1, 2, 3, 4, 5].map((item) => (
        <View key={item} style={styles.skeletonRow}>
          {/* Avatar skeleton */}
          <Animated.View
            style={[
              styles.skeletonAvatar,
              { opacity }
            ]}
          />

          {/* Content skeleton */}
          <View style={styles.skeletonContent}>
            <Animated.View
              style={[
                styles.skeletonLine,
                styles.skeletonTitle,
                { opacity }
              ]}
            />
            <Animated.View
              style={[
                styles.skeletonLine,
                styles.skeletonSubtitle,
                { opacity }
              ]}
            />
          </View>

          {/* Time skeleton */}
          <View style={styles.skeletonTimeContainer}>
            <Animated.View
              style={[
                styles.skeletonTime,
                { opacity }
              ]}
            />
          </View>
        </View>
      ))}
    </View>
  );
};

export default function Messages() {
  const dispatch = useAppDispatch();
  const router = useRouter();

  const [fontsLoaded] = useFonts({
    Cairo_500Medium,
    Cairo_600SemiBold,
  });

  // We use `previews` and `loading` from the chatPreview slice to power the inbox list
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

  if (!fontsLoaded || (loading && previews.length === 0)) {
    return <LoadingScreen />;
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* BLACK SECTION (Header + Status) */}
      <View style={styles.blackSection}>
        {/* HEADER */}
        <View style={styles.headerContainer}>
          <TouchableOpacity style={styles.searchButton}>
            <Image source={require("../../assets/images/search.png")} style={styles.searchIcon} />
          </TouchableOpacity>
          <Text style={styles.title}>Home</Text>
          <View style={styles.profilePicContainer}>
            <CurrentUserProfile size="small" showName={false} />
          </View>
        </View>

        {/* STATUS BAR */}
        <View style={styles.statusBar}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.statusScrollContent}
          >
            {mockStatuses.map((item) => (
              <TouchableOpacity key={item.id} style={styles.statusItem}>
                <View style={styles.statusPhotoContainer}>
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
      </View>

      {/* CHAT LIST */}
      <View style={styles.chatContainer}>
        {!fontsLoaded ? (
          // Wait for fonts to load before rendering
          <View style={styles.emptyContainer}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.emptyText}>Loading...</Text>
          </View>
        ) : previews.length === 0 ? (
          // Show loading when no messages are present (initial load)
          loading ? (
            <View style={styles.emptyContainer}>
              <ActivityIndicator size="large" color={Colors.primary} />
              <Text style={styles.emptyText}>Loading messages...</Text>
            </View>
          ) : (
            // Show empty state only after loading is complete and no messages
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No messages yet</Text>
            <Text style={styles.emptySub}>Start a conversation!</Text>
          </View>
          )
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

              // Prepare user data for OtherUserProfile component
              const userProfileData: OtherUserProfileData | null = isGroup
                ? null // Groups don't have a single user profile
                : {
                  userId: item.otherUserId || "",
                  userName: item.otherUserName || displayName || "",
                  photoURL: displayPhoto || null,
                };

              return (
                <TouchableOpacity
                  style={styles.chatRow}
                  onPress={() => handleOpenChat(item)}
                >
                  {/* AVATAR */}
                  {isGroup ? (
                    <View style={styles.avatarWrapper}>
                      <Image
                        source={{
                          uri: (displayPhoto && displayPhoto.trim() !== '')
                            ? displayPhoto
                            : `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName || "")}&size=120&background=8B4EFF&color=fff`
                        }}
                        style={styles.avatar}
                      />
                    </View>
                  ) : (
                    <OtherUserProfile
                      user={userProfileData}
                      size="medium"
                      showName={false}
                      showOnlineDot={true}
                    />
                  )}

                  {/* NAME + LAST MESSAGE OR TYPING INDICATOR */}
                  <View style={styles.chatInfo}>
                    <Text style={styles.chatName}>{displayName}</Text>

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
        onPress={() => router.push('/groups/create')}
        activeOpacity={0.8}
      >
        <Text style={styles.fabIcon}>+</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.black },

  // Increased top padding so header items have more margin from top
  blackSection: {
    height: 257,
    backgroundColor: Colors.black,
    paddingTop: 30,
    paddingHorizontal: 24,

  },

  headerContainer: {
    width: 327,
    height: 44,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  searchButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.06)",
    justifyContent: "center",
    alignItems: "center",
  },
  searchIcon: {
    width: 18,
    height: 18,
    tintColor: Colors.white
  },
  title: {
    fontFamily: Fonts.heading,
    color: Colors.white,
    fontSize: 20,
    fontWeight: "bold",
    fontStyle: "normal",
    lineHeight: 20,
    letterSpacing: 0,
    textAlign: "center",
    position: "absolute",
    top: 8,
    left: 0,
    right: 0,
  },
  profilePicContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: "hidden",
  },
  profilePic: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },

  statusBar: {
    width: 359,
    height: 92,
    marginTop: 40

  },
  statusScrollContent: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    alignItems: "flex-start",
  },
  statusItem: {
    alignItems: "center",
    marginRight: 16,
    width: 64,

  },

  statusPhotoContainer: {
    position: "relative",
    width: 58,
    height: 58,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 6,
  },
  // Ring sits behind the avatar and is slightly larger than the image
  purpleRing: {
    position: "absolute",
    top: -6,
    left: -6,
    right: -6,
    bottom: -6,
    borderRadius: 36,
    borderWidth: 3,
    borderColor: "#8B4EFF",
    zIndex: 0,
  },

  statusImage: {
    width: 58,
    height: 58,
    borderRadius: 29,
    zIndex: 1,

  },
  statusName: {
    color: Colors.textMuted,
    fontSize: 14,
    fontFamily: Fonts.body,
    fontWeight: 'bold',
    marginTop: 4,
    textAlign: "center",
    width: 64,
  },

  chatContainer: {
    flex: 1,
    backgroundColor: Colors.white,
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
    marginTop: -20,
    paddingTop: 28,
    overflow: "hidden",
  },

  emptyContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  emptyText: { fontSize: 18, color: Colors.textMuted, fontWeight: "600", marginTop: 12, fontFamily: Fonts.heading },
  emptySub: { fontSize: 14, color: Colors.textMuted, marginTop: 8, fontFamily: Fonts.body },

  // Skeleton Loader Styles
  skeletonContainer: {
    flex: 1,
    paddingTop: 8,
  },
  skeletonRow: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingVertical: 16,
    alignItems: "center",
    borderBottomWidth: 0.5,
    borderBottomColor: Colors.border,
  },
  skeletonAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.surfaceAlt,
  },
  skeletonContent: {
    flex: 1,
    marginLeft: 16,
    justifyContent: "center",
  },
  skeletonLine: {
    backgroundColor: Colors.surfaceAlt,
    borderRadius: 4,
    marginBottom: 8,
  },
  skeletonTitle: {
    width: "60%",
    height: 16,
  },
  skeletonSubtitle: {
    width: "80%",
    height: 12,
    marginBottom: 0,
  },
  skeletonTimeContainer: {
    alignItems: "flex-end",
  },
  skeletonTime: {
    width: 50,
    height: 12,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: 4,
  },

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
  chatInfo: { flex: 1, marginLeft: 16 },
  chatName: { fontSize: 18, lineHeight: 22, fontFamily: Fonts.title, fontWeight: "700", color: Colors.text },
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
