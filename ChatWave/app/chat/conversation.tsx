import { MessageItem } from "@/components/conversation/MessageItem";
import OtherUserProfile from "@/components/OtherUserProfile";
import ShareContentModal from "@/components/ShareContentModal";
import TypingDots from "@/components/ui/TypingDots";
import { Colors, Fonts } from "@/constants/Color";
import { useConversation } from "@/hooks/screens/useConversation";
import { Message, OtherUserProfileData } from "@/types";
import { useRouter } from "expo-router";
import React, { useCallback } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

export default function Conversation() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  
  const {
    conversationId,
    type,
    otherUserId,
    otherUserPhoto,
    otherUserName,
    groupName,
    groupPhoto,
    memberIds,
    currentUserId,
    messages,
    typingUsers,
    text,
    setText,
    isInputFocused,
    setIsInputFocused,
    isKeyboardVisible,
    userProfiles,
    currentUserProfile,
    isTyping,
    showShareModal,
    setShowShareModal,
    pollDataMap,
    pendingAttachment,
    uploadedAttachment,
    isUploading,
    downloadingDocId,
    handleTextChange,
    handleAttachmentSelect,
    handleDocumentDownload,
    handleSend,
    handleRemoveAttachment,
    handleInputBlur,
  } = useConversation();

  const renderMessage = useCallback(({ item }: { item: Message }) => {
    const isMine = item.senderId === currentUserId;
    const conversationType = (type === "group" ? "group" : "direct") as "direct" | "group";

    // For group chats, get sender info from userProfiles
    const senderProfile =
      conversationType === "group" && !isMine && item.senderId
        ? userProfiles[item.senderId]
        : null;

    // Prepare user profile data for components
    const otherUserData: OtherUserProfileData | null = isMine
      ? null
      : conversationType === "group" && senderProfile
      ? {
          userId: item.senderId,
          userName: senderProfile.userName || "Unknown User",
          photoURL: senderProfile.photoURL,
        }
      : {
          userId: otherUserId || "",
          userName: otherUserName || "User",
          photoURL: otherUserPhoto || null,
        };

    const displayName =
      conversationType === "group" && senderProfile
        ? senderProfile.userName
        : otherUserName;

    return (
      <MessageItem
        message={item}
        isMine={isMine}
        type={conversationType}
        otherUserData={otherUserData}
        displayName={displayName}
        pollDataMap={pollDataMap}
        currentUserId={currentUserId}
        conversationId={conversationId}
        downloadingDocId={downloadingDocId}
        onDocumentDownload={handleDocumentDownload}
      />
    );
  }, [currentUserId, type, otherUserId, otherUserName, otherUserPhoto, userProfiles, pollDataMap, conversationId, handleDocumentDownload, downloadingDocId]);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <KeyboardAvoidingView
        style={styles.keyboardAvoider}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={styles.flexGrow}>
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

            {type === "direct" ? (
              <TouchableOpacity
                style={styles.headerTapArea}
                activeOpacity={0.7}
                onPress={() => {
                  if (otherUserId) {
                    router.push({
                      pathname: "/chat/user-profile",
                      params: {
                        userId: otherUserId,
                        userName: otherUserName,
                        userPhoto: otherUserPhoto || "",
                      },
                    });
                  }
                }}
              >
                <OtherUserProfile
                  user={{
                    userId: otherUserId || "",
                    userName: otherUserName,
                    photoURL: otherUserPhoto || null,
                  }}
                  size="small"
                  showName={false}
                  avatarSize={44}
                  containerStyle={styles.headerAvatarContainer}
                />
                <View style={styles.headerInfo}>
                  <Text style={styles.headerName}>{otherUserName}</Text>
                  <Text style={styles.activeText}>Active now</Text>
                </View>
              </TouchableOpacity>
            ) : (
              <>
                <View style={styles.headerAvatar}>
                  <Image
                    source={{
                      uri:
                        groupPhoto && groupPhoto.trim() !== ""
                          ? groupPhoto
                          : `https://ui-avatars.com/api/?name=${encodeURIComponent(
                              groupName
                            )}&size=120&background=8B4EFF&color=fff`,
                    }}
                    style={styles.headerAvatarImage}
                  />
                </View>

                <View style={styles.headerInfo}>
                  <Text style={styles.headerName}>{groupName}</Text>
                  <Text
                    style={styles.activeText}
                  >{`${memberIds.length} members`}</Text>
                </View>
              </>
            )}
          </View>

          {/* Messages List */}
          <FlatList
            data={messages}
            renderItem={renderMessage}
            inverted
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.messagesList}
            showsVerticalScrollIndicator={false}
            removeClippedSubviews={true}
            maxToRenderPerBatch={10}
            windowSize={10}
            initialNumToRender={15}
            updateCellsBatchingPeriod={50}
            ListFooterComponent={
              typingUsers.length > 0 ? (
                <View style={styles.typingIndicatorContainer}>
                  <Text style={styles.typingText}>
                    {type === "direct"
                      ? "typing"
                      : typingUsers.length === 1
                      ? `${typingUsers[0].userName} is typing`
                      : typingUsers.length === 2
                      ? `${typingUsers[0].userName} and ${typingUsers[1].userName} are typing`
                      : `${typingUsers[0].userName}, ${
                          typingUsers[1].userName
                        } and ${typingUsers.length - 2} others are typing`}
                  </Text>
                  <TypingDots />
                </View>
              ) : null
            }
          />
        </View>

        {/* Message Input */}
        <View style={styles.inputContainerWrapper}>
          <View
            style={[
              styles.inputContainer,
              isInputFocused && styles.inputContainerFocused,
              pendingAttachment ? styles.inputContainerWithPreview : null,
            ]}
          >
            {/* Attachment Preview Area */}
            {pendingAttachment && (
              <View style={styles.previewContainer}>
                {pendingAttachment.type === "image" ? (
                  <Image
                    source={{ uri: pendingAttachment.uri }}
                    style={styles.previewImage}
                  />
                ) : pendingAttachment.type === "video" ? (
                  <View style={styles.previewDocument}>
                    <Image
                      source={require("../../assets/images/media.png")}
                      style={styles.previewDocIcon}
                    />
                    <Text style={styles.previewDocName} numberOfLines={1}>
                      {pendingAttachment.name || "Video"}
                    </Text>
                  </View>
                ) : (
                  <View style={styles.previewDocument}>
                    <Image
                      source={require("../../assets/images/document.png")}
                      style={styles.previewDocIcon}
                    />
                    <Text style={styles.previewDocName} numberOfLines={1}>
                      {pendingAttachment.name || "Document"}
                    </Text>
                  </View>
                )}
                <TouchableOpacity
                  style={styles.removePreviewButton}
                  onPress={handleRemoveAttachment}
                >
                  <Image
                    source={require("../../assets/images/cross.png")}
                    style={styles.removeIcon}
                  />
                </TouchableOpacity>
              </View>
            )}

            <View style={styles.inputRow}>
              {/* Attachment icon */}
              <TouchableOpacity
                style={styles.iconButton}
                onPress={() => setShowShareModal(true)}
                disabled={isUploading}
              >
                <Image
                  source={require("../../assets/images/document.png")}
                  style={styles.inputIcon}
                />
              </TouchableOpacity>

              {/* Input + copy icon inside */}
              <View style={styles.inputWrapper}>
                <TextInput
                  placeholder={
                    pendingAttachment
                      ? "Add a caption..."
                      : "Write your message"
                  }
                  placeholderTextColor={Colors.textMuted}
                  style={styles.input}
                  value={text}
                  onChangeText={handleTextChange}
                  onFocus={() => setIsInputFocused(true)}
                  onBlur={handleInputBlur}
                  editable={!isUploading}
                />
                <TouchableOpacity style={styles.copyButton}>
                  <Image
                    source={require("../../assets/images/copy.png")}
                    style={styles.copyIcon}
                  />
                </TouchableOpacity>
              </View>

              {/* Camera or Send or Loading */}
              {isUploading ? (
                <View style={styles.sendButton}>
                  <ActivityIndicator size="small" color={Colors.white} />
                </View>
              ) : text.trim().length === 0 && !pendingAttachment ? (
                <TouchableOpacity style={styles.iconButton}>
                  <Image
                    source={require("../../assets/images/camera.png")}
                    style={styles.inputIcon}
                  />
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={styles.sendButton}
                  onPress={handleSend}
                >
                  <Image
                    source={require("../../assets/images/sends.png")}
                    style={styles.sendIcon}
                  />
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>

      <ShareContentModal
        visible={showShareModal}
        onClose={() => setShowShareModal(false)}
        onAttachmentSelect={handleAttachmentSelect}
        conversationId={conversationId}
        type={type}
        otherUserId={otherUserId}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  keyboardAvoider: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  flexGrow: {
    flex: 1,
  },


  // Header Styles
  header: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.white,
    height: 60,
    paddingHorizontal: 20,
  },
  backButton: {
    marginRight: 12,
    justifyContent: "center",
    alignItems: "center",
    width: 24,
    height: 24,
  },
  backIcon: {
    width: 20,
    height: 16,
    tintColor: Colors.text,
    resizeMode: "contain",
  },
  headerTapArea: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  headerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 31,
    marginRight: 12,
    backgroundColor: Colors.secondary,
    justifyContent: "center",
    alignItems: "center",
  },
  headerAvatarImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderColor: "none",
  },
  headerInfo: {
    flex: 1,
    justifyContent: "center",
  },
  headerName: {
    fontFamily: Fonts.title,
    fontSize: 16,
    fontWeight: "700", // Bold
    color: Colors.text,
    lineHeight: 16,
    marginBottom: 4,
  },
  activeText: {
    fontFamily: Fonts.bodyAlt,
    fontSize: 12,
    fontWeight: "400", // Book ~400/450
    color: Colors.textMuted,
    lineHeight: 12,
  },

  // Messages List
  messagesList: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 50,
  },
  messageContainer: {
    marginBottom: 24,
  },

  // Received Message Styles
  otherUserInfo: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginRight: "auto",
    maxWidth: "85%",
    width: "100%",
  },
  messageAvatar: {
    width: 44,
    height: 44,
    borderRadius: 31,
    marginRight: 12,
    backgroundColor: Colors.secondary,
    justifyContent: "center",
    alignItems: "center",
  },
  messageAvatarImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  otherUserMessageContainer: {
    flex: 1,
    minWidth: 0,
  },
  otherUserName: {
    fontFamily: Fonts.body,
    fontSize: 14,
    top: 10,
    fontWeight: "bold",
    color: Colors.text,
    marginBottom: 4,
    marginLeft: 12,
    lineHeight: 18,
  },
  theirBubble: {
    backgroundColor: Colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginTop: 14,
    borderRadius: 16,
    borderTopLeftRadius: 0,
    maxWidth: "100%",
    alignSelf: "flex-start",
  },
  theirText: {
    fontFamily: Fonts.bodyAlt,
    fontSize: 14,
    fontWeight: "400",
    color: Colors.text,
    lineHeight: 20,
  },
  theirTimeText: {
    fontFamily: Fonts.bodyAlt,
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 6,
    marginLeft: 56,
    textAlign: "left",
  },

  // Sent Message Styles
  myMessageWrapper: {
    alignSelf: "flex-end",
    alignItems: "flex-end",
    maxWidth: "80%",
  },
  myUserInfo: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-end",
    marginBottom: 4,
    gap: 10,
  },
  myUserLabel: {
    fontFamily: Fonts.title,
    fontSize: 14,
    fontWeight: "700",
    color: Colors.text,
    marginRight: 4,
  },
  headerAvatarContainer: {
    marginRight: 12,
  },

  myMessageContent: {
    alignSelf: "flex-end",
    alignItems: "flex-end",
  },
  myBubble: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 15,
    borderTopRightRadius: 0,
    maxWidth: 250,
  },
  myText: {
    fontFamily: Fonts.bodyAlt,
    fontSize: 12,
    fontWeight: "400",
    color: Colors.white,
    lineHeight: 16,
    textAlign: "left",
  },
  myTimeText: {
    fontFamily: Fonts.bodyAlt,
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: 4,
    textAlign: "right",
    alignSelf: "flex-end",
  },

  // Input Container Wrapper (handles safe area)
  inputContainerWrapper: {
    // height:90,
    paddingBottom: 0,
  },
  // Input Container
  inputContainer: {
    flexDirection: "row",
    paddingHorizontal: 20,
    backgroundColor: Colors.white,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 20,
    paddingBottom: 10,
    justifyContent: "space-between",
  },
  inputContainerFocused: {
    // height: 90,
  },
  iconButton: {
    padding: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  inputIcon: {
    width: 24,
    height: 24,
    resizeMode: "contain",
  },
  inputWrapper: {
    width: 216,
    height: 40,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
  },
  input: {
    flex: 1,
    fontSize: 12,
    fontFamily: Fonts.bodyAlt,
    color: Colors.text,
  },
  copyButton: {
    width: 28,
    height: 28,
    justifyContent: "center",
    alignItems: "center",
  },
  copyIcon: {
    width: 16,
    height: 16,
    resizeMode: "contain",
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 4,
  },
  sendIcon: {
    width: 18,
    height: 18,
    resizeMode: "contain",
  },

  // Typing Indicator Styles
  typingIndicatorContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  typingText: {
    fontFamily: Fonts.bodyAlt,
    fontSize: 12,
    color: Colors.textMuted,
    fontStyle: "italic",
  },

  // Attachment Styles
  messageImage: {
    width: 200,
    height: 200,
    borderRadius: 12,
    marginBottom: 8,
  },
  documentPreview: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    maxWidth: 250,
    borderWidth: 1,
    borderColor: "rgba(67,17,106,0.1)",
  },
  documentPreviewSender: {
    backgroundColor: Colors.primary,
    alignSelf: "flex-end",
    borderColor: "rgba(255,255,255,0.1)",
  },
  documentIcon: {
    width: 32,
    height: 32,
    marginRight: 10,
  },
  documentTextContainer: {
    flex: 1,
    marginRight: 8,
  },
  documentName: {
    fontSize: 14,
    color: Colors.text,
    fontWeight: "500",
    fontFamily: Fonts.bodyAlt,
    marginBottom: 2,
  },
  documentNameSender: {
    color: Colors.white,
  },
  documentDownloadText: {
    fontSize: 11,
    color: Colors.textMuted,
    fontFamily: Fonts.bodyAlt,
    fontStyle: "italic",
  },
  documentDownloadTextSender: {
    color: "rgba(255,255,255,0.7)",
  },
  documentLoadingIndicator: {
    marginLeft: 8,
  },

  // Preview Styles
  inputContainerWithPreview: {
    height: "auto",
    minHeight: 80,
    flexDirection: "column",
    paddingTop: 12,
    paddingBottom: 20,
    justifyContent: "flex-start",
  },
  previewContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    marginHorizontal: 4,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 8,
    alignSelf: "flex-start",
  },
  previewImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 8,
  },
  previewDocument: {
    flexDirection: "row",
    alignItems: "center",
    paddingRight: 12,
  },
  previewDocIcon: {
    width: 24,
    height: 24,
    marginRight: 8,
  },
  previewDocName: {
    fontSize: 12,
    color: Colors.text,
    maxWidth: 150,
  },
  removePreviewButton: {
    padding: 4,
    backgroundColor: "rgba(0,0,0,0.1)",
    borderRadius: 12,
    marginLeft: 8,
  },
  removeIcon: {
    width: 10,
    height: 10,
    tintColor: Colors.text,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    height: 40,
  },

  // Contact Card Styles
  contactCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderTopLeftRadius: 0,
    padding: 0,
    width: 250,
    overflow: "hidden",
  },
  contactCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
  },
  contactAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    marginRight: 12,
  },
  contactAvatarPlaceholder: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primary,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  contactAvatarText: {
    color: Colors.white,
    fontSize: 24,
    fontWeight: "600",
  },
  contactNameContainer: {
    flex: 1,
    justifyContent: "center",
  },
  contactName: {
    fontFamily: Fonts.heading,
    fontSize: 14,
    fontWeight: "600",
    color: Colors.text,
    lineHeight: 18,
  },
  contactPhoneRow: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    paddingTop: 4,
  },
  contactPhoneText: {
    fontFamily: Fonts.bodyAlt,
    fontSize: 14,
    color: Colors.primary,
    fontWeight: "400",
  },
  contactEmailRow: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    paddingTop: 4,
  },
  contactEmailText: {
    fontFamily: Fonts.bodyAlt,
    fontSize: 14,
    color: Colors.primary,
    fontWeight: "400",
  },

  // RECEIVER LOCATION (LEFT)

  locationCardReceiver: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderTopLeftRadius: 0,
    padding: 16,
    maxWidth: 250,
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 6,
    marginLeft: 4,
    // // Busy visual depth
    // // borderWidth: 1,
    // borderColor: "rgba(67,17,106,0.15)",
    // shadowColor: Colors.primary,
    // shadowOffset: { width: 0, height: 3 },
    // shadowOpacity: 0.15,
    // shadowRadius: 6,
    // elevation: 3,
  },
  locationIconContainerReceiver: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: Colors.primary,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    elevation: 3,
  },
  locationIcon: {
    fontSize: 28,
    color: Colors.white,
  },
  locationContent: {
    flex: 1,
  },
  locationLabel: {
    fontFamily: Fonts.heading,
    fontSize: 16,
    fontWeight: "700",
    color: Colors.text,
    marginBottom: 4,
  },
  locationText: {
    fontFamily: Fonts.bodyAlt,
    fontSize: 14,
    color: Colors.primary,
    opacity: 0.85,
  },

  // SENDER LOCATION (RIGHT)

  locationCardSender: {
    backgroundColor: Colors.primary,
    borderRadius: 16,
    borderTopRightRadius: 0,
    padding: 16,
    maxWidth: 250,
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-end",
    marginVertical: 6,
    marginRight: 4,
  },
  locationIconContainerSender: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: Colors.white,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  locationIconSender: {
    fontSize: 28,
    color: Colors.primary,
  },
  locationContentSender: {
    flex: 1,
  },
  locationLabelSender: {
    fontFamily: Fonts.heading,
    fontSize: 16,
    fontWeight: "700",
    color: Colors.white,
    marginBottom: 4,
  },
  locationTextSender: {
    fontFamily: Fonts.bodyAlt,
    fontSize: 14,
    color: Colors.white,
    opacity: 0.85,
  },

  // POLL — RECEIVER (LEFT)

  pollCardReceiver: {
    backgroundColor: Colors.surface,
    top: 14,
    borderRadius: 16,
    padding: 14,
    maxWidth: 320,
    minWidth: 250,
    marginVertical: 6,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginTop: 14,
    borderTopLeftRadius: 0,
    alignSelf: "flex-start",
  },
  pollQuestionReceiver: {
    fontSize: 16,
    fontWeight: "700",
    color: Colors.text,
    marginBottom: 4,
    fontFamily: Fonts.subheading,
  },
  pollSubtitleReceiver: {
    fontSize: 12,
    color: Colors.textMuted,
    marginBottom: 12,
    fontFamily: Fonts.bodyAlt,
  },
  pollOptionRowReceiver: {
    marginBottom: 12,
  },
  pollOptionContent: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
  },
  pollProgressRow: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
  },
  pollCheckboxReceiver: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Colors.primary,
    marginRight: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  pollCheckboxSelectedReceiver: {
    backgroundColor: Colors.primary,
  },
  pollCheckmarkReceiver: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.white,
  },
  pollOptionTextReceiver: {
    fontSize: 14,
    color: Colors.text,
    fontWeight: "500",
    fontFamily: Fonts.bodyAlt,
    flex: 1,
  },
  pollProgressBackgroundReceiver: {
    height: 2,
    backgroundColor: Colors.bubbleAlt,
    borderRadius: 1,
    overflow: "hidden",
    flex: 1,
    marginRight: 8,
  },
  pollProgressFillReceiver: {
    height: "100%",
    backgroundColor: Colors.primary,
    borderRadius: 1,
  },
  pollVoteCount: {
    fontSize: 14,
    color: Colors.primary,
    fontWeight: "500",
    fontFamily: Fonts.bodyAlt,
    minWidth: 20,
    textAlign: "right",
  },
  pollLoadingContainer: {
    padding: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  pollViewVotesContainer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(67,17,106,0.1)",
    alignItems: "center",
  },
  pollViewVotesText: {
    fontSize: 12,
    color: Colors.primary,
    fontWeight: "500",
    fontFamily: Fonts.bodyAlt,
  },

  // ======================================
  // POLL — SENDER (RIGHT)
  // ======================================
  pollCardSender: {
    backgroundColor: Colors.primary,
    borderRadius: 16,
    padding: 14,
    maxWidth: 320,
    minWidth: 250,
    alignSelf: "flex-end",
    marginVertical: 6,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  pollQuestionSender: {
    fontSize: 16,
    fontWeight: "700",
    color: Colors.white,
    marginBottom: 4,
    fontFamily: Fonts.heading,
  },
  pollSubtitleSender: {
    fontSize: 12,
    color: "rgba(255,255,255,0.7)",
    marginBottom: 12,
    fontFamily: Fonts.bodyAlt,
  },
  pollOptionRowSender: {
    marginBottom: 12,
  },
  pollCheckboxSender: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Colors.white,
    marginRight: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  pollCheckboxSelectedSender: {
    backgroundColor: Colors.white,
  },
  pollCheckmarkSender: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
  },
  pollOptionTextSender: {
    fontSize: 14,
    color: Colors.white,
    fontWeight: "500",
    fontFamily: Fonts.bodyAlt,
    flex: 1,
  },
  pollProgressBackgroundSender: {
    height: 2,
    backgroundColor: "rgba(255,255,255,0.3)",
    borderRadius: 1,
    overflow: "hidden",
    flex: 1,
    marginRight: 8,
  },
  pollProgressFillSender: {
    height: "100%",
    backgroundColor: Colors.white,
    borderRadius: 1,
  },
  pollVoteCountSender: {
    fontSize: 14,
    color: Colors.white,
    fontWeight: "500",
    fontFamily: Fonts.bodyAlt,
    minWidth: 20,
    textAlign: "right",
  },
  pollViewVotesContainerSender: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
  },
  pollViewVotesTextSender: {
    fontSize: 12,
    color: Colors.white,
    fontWeight: "500",
    fontFamily: Fonts.bodyAlt,
  },
});
