import CurrentUserProfile from "@/components/CurrentUserProfile";
import OtherUserProfile from "@/components/OtherUserProfile";
import SearchContactsScreen from "@/components/SearchContactScreen";
import InitialAvatar from "@/components/ui/InitialAvatar";
import TypingDots from "@/components/ui/TypingDots";
import { Colors, Fonts } from "@/constants/Color";
import { useMessages } from "@/hooks/screens/useMessages";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Swipeable } from "react-native-gesture-handler";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Messages() {
  const router = useRouter();
  const {
    previews,
    loading,
    currentUserId,
    mockStatuses,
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
  } = useMessages();

  const [showSearch, setShowSearch] = useState(false);

  if (showSearch) {
    return <SearchContactsScreen onClose={() => setShowSearch(false)} />;
  }

  if (loading && previews.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loaderText}>Loading messages...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.blackSection}>
        <View style={styles.headerContainer}>
          <TouchableOpacity
            style={styles.searchButton}
            onPress={() => setShowSearch(true)}
          >
            <Image
              source={require("../../assets/images/search.png")}
              style={styles.searchIcon}
            />
          </TouchableOpacity>
          <Text style={styles.title}>Home</Text>
          <TouchableOpacity
            style={styles.profilePicContainer}
            onPress={() => router.push("/CurrentUserProfile")}
          >
            <CurrentUserProfile size="small" showName={false} />
          </TouchableOpacity>
        </View>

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
                  <Image
                    source={{ uri: item.image }}
                    style={styles.statusImage}
                  />
                </View>
                <Text style={styles.statusName} numberOfLines={1}>
                  {item.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>

      <View style={styles.chatContainer}>
        {previews.length === 0 ? (
          loading ? (
            <View style={styles.emptyContainer}>
              <ActivityIndicator size="large" color={Colors.primary} />
              <Text style={styles.emptyText}>Loading messages...</Text>
            </View>
          ) : (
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
            onScrollBeginDrag={() => {
              if (swipedRowId) {
                const swipeable = swipeableRefs.current.get(swipedRowId);
                if (swipeable) {
                  swipeable.close();
                }
                handleSwipeClose();
              }
            }}
            renderItem={({ item }) => {
              const chatData = getChatRowData(item);
              const isMuted = item.isMuted || false;

              const renderRightActions = () => {
                return (
                  <View style={styles.swipeActionsContainer}>
                    <TouchableOpacity
                      style={styles.swipeActionButton}
                      onPress={() =>
                        handleToggleMute(item.conversationId, isMuted)
                      }
                    >
                      <View
                        style={[styles.swipeActionCircle, styles.muteButton]}
                      >
                        <Image
                          source={require("../../assets/images/Notification.png")}
                          style={styles.swipeActionIcon}
                        />
                      </View>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.swipeActionButton}
                      onPress={() => handleDeleteChat(item.conversationId)}
                    >
                      <View
                        style={[styles.swipeActionCircle, styles.deleteButton]}
                      >
                        <Image
                          source={require("../../assets/images/remove.png")}
                          style={styles.swipeActionIcon}
                        />
                      </View>
                    </TouchableOpacity>
                  </View>
                );
              };

              return (
                <Swipeable
                  ref={(ref) => {
                    if (ref) {
                      swipeableRefs.current.set(item.conversationId, ref);
                    } else {
                      swipeableRefs.current.delete(item.conversationId);
                    }
                  }}
                  renderRightActions={renderRightActions}
                  onSwipeableOpen={() => handleSwipeOpen(item.conversationId)}
                  onSwipeableClose={handleSwipeClose}
                  rightThreshold={30}
                  overshootFriction={8}
                  overshootRight={false}
                >
                  <TouchableOpacity
                    style={styles.chatRow}
                    onPress={() => handleChatPress(item)}
                    disabled={isOpening}
                  >
                    {chatData.isGroup ? (
                      <View style={styles.avatarWrapper}>
                        {chatData.displayPhoto &&
                        chatData.displayPhoto.trim() !== "" ? (
                          <Image
                            source={{ uri: chatData.displayPhoto }}
                            style={styles.avatar}
                          />
                        ) : (
                          <InitialAvatar
                            name={chatData.displayName}
                            size={56}
                          />
                        )}
                      </View>
                    ) : (
                      <OtherUserProfile
                        user={chatData.userProfileData}
                        size="medium"
                        showName={false}
                        showOnlineDot={true}
                      />
                    )}

                    <View style={styles.chatInfo}>
                      <Text style={styles.chatName}>
                        {chatData.displayName}
                      </Text>

                      {chatData.isTyping ? (
                        <View style={styles.typingRow}>
                          <Text style={styles.typingIndicatorText}>
                            {getTypingIndicatorText(
                              chatData.typingUsers,
                              chatData.isGroup
                            )}
                          </Text>
                          <TypingDots />
                        </View>
                      ) : (
                        <Text
                          style={[
                            styles.lastMsg,
                            chatData.unread > 0 && styles.unreadMessageText,
                          ]}
                          numberOfLines={1}
                        >
                          {chatData.isMine && "You: "}
                          {item.lastMessageText}
                        </Text>
                      )}
                    </View>

                    <View style={styles.timeAndBadge}>
                      <Text style={styles.timeText}>
                        {chatData.timeDisplay}
                      </Text>
                      {chatData.unread > 0 && (
                        <View style={styles.unreadBadge}>
                          <Text style={styles.unreadText}>
                            {chatData.unread}
                          </Text>
                        </View>
                      )}
                    </View>
                  </TouchableOpacity>
                </Swipeable>
              );
            }}
          />
        )}
      </View>

      <TouchableOpacity
        style={styles.fab}
        onPress={handleCreateGroup}
        activeOpacity={0.8}
      >
        <Text style={styles.fabIcon}>+</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.black,
  },
  loaderContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: Colors.black,
  },
  loaderText: {
    marginTop: 12,
    fontFamily: Fonts.body,
    fontSize: 16,
    color: Colors.white,
  },

  blackSection: {
    height: 257,
    backgroundColor: Colors.black,
    paddingTop: 30,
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
    tintColor: Colors.white,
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
    height: 92,
    marginTop: 40,
  },
  statusScrollContent: {
    paddingLeft: 24,
    paddingRight: 8,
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
    fontWeight: "bold",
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
  emptyText: {
    fontSize: 18,
    color: Colors.textMuted,
    fontWeight: "600",
    marginTop: 12,
    fontFamily: Fonts.heading,
  },
  emptySub: {
    fontSize: 14,
    color: Colors.textMuted,
    marginTop: 8,
    fontFamily: Fonts.body,
  },

  skeletonContainer: {
    flex: 1,
    paddingTop: 8,
  },
  skeletonRow: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingVertical: 16,
    alignItems: "center",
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
  },
  avatarWrapper: { position: "relative" },
  avatar: { width: 56, height: 56, borderRadius: 28 },
  chatInfo: { flex: 1, marginLeft: 16 },
  chatName: {
    fontSize: 18,
    lineHeight: 22,
    fontFamily: Fonts.body,
    fontWeight: "500",
    color: Colors.text,
  },
  lastMsg: { fontSize: 14, color: "#666", marginTop: 4 },
  unreadMessageText: { fontWeight: "bold", color: "#000" },

  typingRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
  },
  typingIndicatorText: {
    fontSize: 14,
    color: "#797C7B",
    fontStyle: "italic",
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

  swipeActionsContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    paddingRight: 20,
    gap: 12,
    width: 145,
  },
  swipeActionButton: {
    justifyContent: "center",
    alignItems: "center",
  },
  swipeActionCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
  },
  muteButton: {
    backgroundColor: "#000000",
  },
  deleteButton: {
    backgroundColor: "#E91E63",
  },
  swipeActionIcon: {
    width: 24,
    height: 24,
    tintColor: Colors.white,
  },
});
