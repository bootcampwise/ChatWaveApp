import { uploadToCloudinary } from "@/utils/cloudinary";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";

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
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import ShareContentModal from "@/components/ShareContentModal";
import TypingDots from "@/components/ui/TypingDots";
import { auth, db } from "@/firebase/firebase";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import {
  clearMessages,
  listenToMessages,
  listenToTypingStatus,
  sendMessage,
  setActiveConversation,
  stopTyping,
  updateTypingStatus,
  voteOnPoll,
} from "@/store/slices/messagesSlice";
import { doc, getDoc, onSnapshot } from "firebase/firestore";
import CreatePollModal from "./pollCreation";

export default function Conversation() {
  const params = useLocalSearchParams(); // to get the params from the messages (openChat)
  const router = useRouter();
  const conversationId = params.conversationId as string;
  const type = (params.type as string) || "direct"; // 'direct' or 'group'

  // Direct chat params
  const otherUserId = params.otherUserId as string;
  const otherUserPhoto = (params.otherUserPhoto as string) || "";
  const otherUserName = params.otherUserName as string;

  // Group chat params
  const groupName = params.groupName as string;
  const groupPhoto = (params.groupPhoto as string) || "";
  const memberIds = params.memberIds
    ? (params.memberIds as string).split(",")
    : [];

  const dispatch = useAppDispatch();
  const { messages, typingUsers } = useAppSelector((state) => state.messages);

  const [text, setText] = useState("");
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [userProfiles, setUserProfiles] = useState<
    Record<string, { userName: string; photoURL: string | null }>
  >({});
  const [isTyping, setIsTyping] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showPollModal, setShowPollModal] = useState(false);

  // Attachment State
  const [pendingAttachment, setPendingAttachment] = useState<{
    uri: string;
    type: "image" | "video" | "document";
    name?: string;
  } | null>(null);
  const [uploadedAttachment, setUploadedAttachment] = useState<{
    url: string;
    type: string;
    name?: string;
  } | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // Poll State - Store poll data for each pollId
  const [pollsData, setPollsData] = useState<
    Record<
      string,
      {
        question: string;
        options: Record<string, { text: string; votes: string[] }>;
        totalVotes: number;
      }
    >
  >({});

  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTypingUpdateRef = useRef<number>(0);
  const pollUnsubscribes = useRef<Record<string, () => void>>({});

  const currentUserId = auth.currentUser?.uid;

  // Debug log to check conversation type and data
  console.log("[Conversation] Info:", {
    type,
    conversationId,
    isGroup: type === "group",
    groupName: type === "group" ? groupName : "N/A",
    otherUserName: type === "direct" ? otherUserName : "N/A",
    memberCount: type === "group" ? memberIds.length : "N/A",
  });

  useEffect(() => {
    if (!conversationId) {
      console.log("No conversationId provided");
      return;
    }

    // For direct chats, validate otherUserId
    if (type === "direct" && !otherUserId) {
      console.log(
        "No otherUserId provided for direct chat - cannot setup conversation"
      );
      return;
    }

    console.log(
      "Conversation Screen Mounted for:",
      conversationId,
      `(${type})`
    );

    // CRITICAL: Set this conversation as active to trigger read receipts
    dispatch(setActiveConversation(conversationId));

    // Start listening to messages
    dispatch(listenToMessages({ conversationId }));

    // Start listening to typing status
    dispatch(listenToTypingStatus({ conversationId }));

    return () => {
      console.log("Conversation Screen Unmounted - Cleaning up");

      // Stop typing if user was typing (using ref to access latest value without re-running effect)
      // Note: We can't access the latest 'isTyping' state here if we remove it from deps,
      // so we should ideally use a ref to track typing state for cleanup.
      // However, simply dispatching stopTyping is safe even if not typing.
      dispatch(stopTyping({ conversationId }));

      // Clean up poll listeners
      Object.values(pollUnsubscribes.current).forEach((unsubscribe) => {
        unsubscribe();
      });
      pollUnsubscribes.current = {};

      // clearMessages also resets activeConversationId to null and cleans up listeners
      dispatch(clearMessages());
    };
  }, [conversationId, type, otherUserId, dispatch]);

  // Fetch user profiles for group members
  useEffect(() => {
    if (type === "group" && memberIds.length > 0) {
      const fetchMemberProfiles = async () => {
        const profiles: Record<
          string,
          { userName: string; photoURL: string | null }
        > = {};

        for (const memberId of memberIds) {
          try {
            const userDocRef = doc(db, "users", memberId);
            const userDocSnap = await getDoc(userDocRef);

            if (userDocSnap.exists()) {
              const userData = userDocSnap.data();
              profiles[memberId] = {
                userName: userData.userName || "Unknown User",
                photoURL: userData.photoURL || null,
              };
            }
          } catch (error) {
            console.error(
              `Failed to fetch user profile for ${memberId}:`,
              error
            );
          }
        }

        setUserProfiles(profiles);
      };

      fetchMemberProfiles();
    }
  }, [type, memberIds]);

  // Listen to poll data for poll messages
  useEffect(() => {
    // Find all poll messages
    const pollMessages = messages.filter((msg) => msg.type === "poll" && msg.pollId);

    // Set up listeners for each poll
    pollMessages.forEach((msg) => {
      if (!msg.pollId) return;

      // Skip if already listening
      if (pollUnsubscribes.current[msg.pollId]) return;

      const pollRef = doc(db, "conversations", conversationId, "polls", msg.pollId);
      const unsubscribe = onSnapshot(pollRef, (snapshot) => {
        if (snapshot.exists()) {
          const pollData = snapshot.data();
          setPollsData((prev) => ({
            ...prev,
            [msg.pollId!]: {
              question: pollData.question,
              options: pollData.options || {},
              totalVotes: pollData.totalVotes || 0,
            },
          }));
        }
      });

      pollUnsubscribes.current[msg.pollId] = unsubscribe;
    });

    // Clean up listeners for polls that no longer exist
    const currentPollIds = new Set(pollMessages.map((m) => m.pollId).filter(Boolean));
    Object.keys(pollUnsubscribes.current).forEach((pollId) => {
      if (!currentPollIds.has(pollId)) {
        pollUnsubscribes.current[pollId]();
        delete pollUnsubscribes.current[pollId];
      }
    });
  }, [messages, conversationId]);

  // Handle text change with typing indicator logic
  const handleTextChange = (newText: string) => {
    setText(newText);

    // Don't send typing updates for empty text
    if (!newText.trim()) {
      // If user cleared the text, stop typing
      if (isTyping) {
        dispatch(stopTyping({ conversationId }));
        setIsTyping(false);
      }
      return;
    }

    // Throttle: Send typing update max once per 3 seconds
    const now = Date.now();
    if (!isTyping || now - lastTypingUpdateRef.current > 3000) {
      dispatch(updateTypingStatus({ conversationId, isTyping: true }));
      setIsTyping(true);
      lastTypingUpdateRef.current = now;
    }

    // Debounce: Stop typing after 500ms of inactivity
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      dispatch(stopTyping({ conversationId }));
      setIsTyping(false);
    }, 500);
  };

  const handleAttachmentSelect = async (attachment: {
    uri: string;
    type: "image" | "video" | "document";
    name?: string;
  }) => {
    setPendingAttachment(attachment);
    setShowShareModal(false);
    setIsUploading(true);
    setUploadedAttachment(null); // Clear previous upload

    try {
      console.log("Starting background upload for:", attachment.type);
      const result = await uploadToCloudinary(attachment.uri, attachment.type);
      console.log("Background upload success:", result.url);

      setUploadedAttachment({
        url: result.url,
        type: attachment.type,
        name: attachment.name,
      });
    } catch (error) {
      console.error("Background upload failed:", error);
      alert("Failed to upload attachment. Please try again.");
      setPendingAttachment(null); // Clear preview on failure
    } finally {
      setIsUploading(false);
    }
  };

  //   send messages
  const handleSend = async () => {
    if (!text.trim() && !pendingAttachment) return;

    // Prevent sending if upload is still in progress
    if (pendingAttachment && isUploading) {
      console.log("Wait for upload to finish...");
      return;
    }

    // For direct chats, validate otherUserId exists
    if (type === "direct" && !otherUserId) {
      console.error(
        "Cannot send message: otherUserId is undefined for direct chat"
      );
      return;
    }

    // Stop typing immediately when sending
    if (isTyping) {
      dispatch(stopTyping({ conversationId }));
      setIsTyping(false);
    }

    // Clear typing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }

    try {
      let attachmentUrl = null;
      let attachmentType = null;
      let attachmentName = null;

      // Use the pre-uploaded attachment
      if (uploadedAttachment) {
        attachmentUrl = uploadedAttachment.url;
        attachmentType = uploadedAttachment.type;
        attachmentName = uploadedAttachment.name;
      } else if (pendingAttachment && !uploadedAttachment) {
        // Fallback: If for some reason upload didn't happen or failed silently but pending exists
        // (Should be covered by isUploading check, but good for safety)
        console.warn("Attachment pending but not uploaded. Retrying upload...");
        setIsUploading(true);
        const result = await uploadToCloudinary(
          pendingAttachment.uri,
          pendingAttachment.type
        );
        attachmentUrl = result.url;
        attachmentType = pendingAttachment.type;
        attachmentName = pendingAttachment.name;
        setIsUploading(false);
      }

      // Send message (receiverId is optional for group chats)
      await dispatch(
        sendMessage({
          conversationId,
          text: text.trim(),
          receiverId: type === "direct" ? otherUserId : undefined,
          attachmentUrl,
          attachmentType,
          attachmentName,
        })
      ).unwrap();

      // Reset state
      setText("");
      setPendingAttachment(null);
      setUploadedAttachment(null);
    } catch (error) {
      console.error("Failed to send message:", error);
      // Optional: Show alert to user
    }
  };

  const renderMessage = ({ item }: any) => {
    const isMine = item.senderId === currentUserId;

    // For group chats, get sender info from userProfiles
    const senderProfile =
      type === "group" && !isMine && item.senderId
        ? userProfiles[item.senderId]
        : null;

    const displayName =
      type === "group" && senderProfile
        ? senderProfile.userName
        : otherUserName;

    const displayPhoto =
      type === "group" && senderProfile
        ? senderProfile.photoURL ||
          `https://ui-avatars.com/api/?name=${encodeURIComponent(
            displayName
          )}&size=120&background=8B4EFF&color=fff`
        : otherUserPhoto && otherUserPhoto.trim() !== ""
        ? otherUserPhoto
        : `https://ui-avatars.com/api/?name=${encodeURIComponent(
            otherUserName
          )}&size=120&background=8B4EFF&color=fff`;

    return (
      <View style={styles.messageContainer}>
        {!isMine && (
          <View style={styles.otherUserInfo}>
            <View style={styles.messageAvatar}>
              <Image
                source={{ uri: displayPhoto }}
                style={styles.messageAvatarImage}
              />
            </View>
            <View>
              <Text style={styles.otherUserName}>{displayName}</Text>

              {/* Attachment Preview */}
              {item.attachmentUrl && item.attachmentType === "image" && (
                <Image
                  source={{ uri: item.attachmentUrl }}
                  style={styles.messageImage}
                  resizeMode="cover"
                />
              )}

              {item.attachmentUrl && item.attachmentType === "video" && (
                <View style={styles.documentPreview}>
                  <Image
                    source={require("../../assets/images/media.png")}
                    style={styles.documentIcon}
                  />
                  <Text style={styles.documentName} numberOfLines={1}>
                    {item.attachmentName || "Video"}
                  </Text>
                </View>
              )}

              {item.attachmentUrl && item.attachmentType === "document" && (
                <View style={styles.documentPreview}>
                  <Image
                    source={require("../../assets/images/document.png")}
                    style={styles.documentIcon}
                  />
                  <Text style={styles.documentName} numberOfLines={1}>
                    {item.attachmentName || "Document"}
                  </Text>
                </View>
              )}

              {/* Poll Message */}
              {item.type === "poll" && item.pollId && pollsData[item.pollId] ? (
                <View style={styles.pollContainer}>
                  <Text style={styles.pollQuestion}>{pollsData[item.pollId].question}</Text>
                  {Object.entries(pollsData[item.pollId].options).map(([key, option]) => {
                    const voteCount = option.votes.length;
                    const totalVotes = pollsData[item.pollId].totalVotes || 1;
                    const percentage = totalVotes > 0 ? (voteCount / totalVotes) * 100 : 0;
                    const hasVoted = option.votes.includes(currentUserId || "");

                    return (
                      <TouchableOpacity
                        key={key}
                        style={[
                          styles.pollOption,
                          hasVoted && styles.pollOptionVoted,
                        ]}
                        onPress={() => {
                          if (!hasVoted) {
                            dispatch(
                              voteOnPoll({
                                conversationId,
                                pollId: item.pollId!,
                                optionKey: key,
                              })
                            );
                          }
                        }}
                      >
                        <View style={styles.pollOptionContent}>
                          <View style={styles.pollOptionText}>
                            <Text style={styles.pollOptionLabel}>{option.text}</Text>
                            <Text style={styles.pollOptionVotes}>
                              {voteCount} {voteCount === 1 ? "vote" : "votes"} ({percentage.toFixed(0)}%)
                            </Text>
                          </View>
                          {hasVoted && (
                            <View style={styles.pollCheckmark}>
                              <Text style={styles.pollCheckmarkText}>✓</Text>
                            </View>
                          )}
                        </View>
                        <View style={styles.pollBarContainer}>
                          <View
                            style={[
                              styles.pollBar,
                              { width: `${percentage}%` },
                            ]}
                          />
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                  <Text style={styles.pollTotalVotes}>
                    {pollsData[item.pollId].totalVotes} total votes
                  </Text>
                </View>
              ) : (
                /* Text Message */
                item.text && (
                  <View style={styles.theirBubble}>
                    <Text style={styles.theirText}>{item.text}</Text>
                  </View>
                )
              )}
            </View>
          </View>
        )}

        {isMine && (
          <View style={styles.myMessageWrapper}>
            {/* Attachment Preview */}
            {item.attachmentUrl && item.attachmentType === "image" && (
              <Image
                source={{ uri: item.attachmentUrl }}
                style={styles.messageImage}
                resizeMode="cover"
              />
            )}

            {item.attachmentUrl && item.attachmentType === "video" && (
              <View style={styles.documentPreview}>
                <Image
                  source={require("../../assets/images/media.png")}
                  style={styles.documentIcon}
                />
                <Text style={styles.documentName} numberOfLines={1}>
                  {item.attachmentName || "Video"}
                </Text>
              </View>
            )}

            {item.attachmentUrl && item.attachmentType === "document" && (
              <View style={styles.documentPreview}>
                <Image
                  source={require("../../assets/images/document.png")}
                  style={styles.documentIcon}
                />
                <Text style={styles.documentName} numberOfLines={1}>
                  {item.attachmentName || "Document"}
                </Text>
              </View>
            )}

            {/* Poll Message */}
            {item.type === "poll" && item.pollId && pollsData[item.pollId] ? (
              <View style={styles.pollContainer}>
                <Text style={styles.pollQuestion}>{pollsData[item.pollId].question}</Text>
                {Object.entries(pollsData[item.pollId].options).map(([key, option]) => {
                  const voteCount = option.votes.length;
                  const totalVotes = pollsData[item.pollId].totalVotes || 1;
                  const percentage = totalVotes > 0 ? (voteCount / totalVotes) * 100 : 0;
                  const hasVoted = option.votes.includes(currentUserId || "");

                  return (
                    <TouchableOpacity
                      key={key}
                      style={[
                        styles.pollOption,
                        hasVoted && styles.pollOptionVoted,
                      ]}
                      onPress={() => {
                        if (!hasVoted) {
                          dispatch(
                            voteOnPoll({
                              conversationId,
                              pollId: item.pollId!,
                              optionKey: key,
                            })
                          );
                        }
                      }}
                    >
                      <View style={styles.pollOptionContent}>
                        <View style={styles.pollOptionText}>
                          <Text style={styles.pollOptionLabel}>{option.text}</Text>
                          <Text style={styles.pollOptionVotes}>
                            {voteCount} {voteCount === 1 ? "vote" : "votes"} ({percentage.toFixed(0)}%)
                          </Text>
                        </View>
                        {hasVoted && (
                          <View style={styles.pollCheckmark}>
                            <Text style={styles.pollCheckmarkText}>✓</Text>
                          </View>
                        )}
                      </View>
                      <View style={styles.pollBarContainer}>
                        <View
                          style={[
                            styles.pollBar,
                            { width: `${percentage}%` },
                          ]}
                        />
                      </View>
                    </TouchableOpacity>
                  );
                })}
                <Text style={styles.pollTotalVotes}>
                  {pollsData[item.pollId].totalVotes} total votes
                </Text>
              </View>
            ) : (
              /* Text Message */
              item.text && (
                <View style={styles.myBubble}>
                  <Text style={styles.myText}>{item.text}</Text>
                </View>
              )
            )}
          </View>
        )}

        <Text style={[isMine ? styles.myTimeText : styles.theirTimeText]}>
          {item.createdAt
            ? new Date(item.createdAt).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })
            : ""}
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 80 : 0}
      >
        <View style={{ flex: 1 }}>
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

            <View style={styles.headerAvatar}>
              <Image
                source={{
                  uri:
                    type === "group"
                      ? groupPhoto && groupPhoto.trim() !== ""
                        ? groupPhoto
                        : `https://ui-avatars.com/api/?name=${encodeURIComponent(
                            groupName
                          )}&size=120&background=8B4EFF&color=fff`
                      : otherUserPhoto && otherUserPhoto.trim() !== ""
                      ? otherUserPhoto
                      : `https://ui-avatars.com/api/?name=${encodeURIComponent(
                          otherUserName
                        )}&size=120&background=8B4EFF&color=fff`,
                }}
                style={styles.headerAvatarImage}
              />
            </View>

            <View style={styles.headerInfo}>
              <Text style={styles.headerName}>
                {type === "group" ? groupName : otherUserName}
              </Text>
              <Text style={styles.activeText}>
                {type === "group"
                  ? `${memberIds.length} members`
                  : "Active now"}
              </Text>
            </View>
          </View>

          {/* Messages List */}
          <FlatList
            data={messages}
            renderItem={renderMessage}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.messagesList}
            showsVerticalScrollIndicator={false}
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
                onPress={() => {
                  setPendingAttachment(null);
                  setUploadedAttachment(null);
                  setIsUploading(false); // Cancel loading state if removed mid-upload
                }}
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
                  pendingAttachment ? "Add a caption..." : "Write your message"
                }
                placeholderTextColor="#999"
                style={styles.input}
                value={text}
                onChangeText={handleTextChange}
                onFocus={() => setIsInputFocused(true)}
                onBlur={() => setIsInputFocused(false)}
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
                <ActivityIndicator size="small" color="#FFF" />
              </View>
            ) : text.trim().length === 0 && !pendingAttachment ? (
              <TouchableOpacity style={styles.iconButton}>
                <Image
                  source={require("../../assets/images/camera.png")}
                  style={styles.inputIcon}
                />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.sendButton} onPress={handleSend}>
                <Image
                  source={require("../../assets/images/sends.png")}
                  style={styles.sendIcon}
                />
              </TouchableOpacity>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>

      {/* Share Content Modal */}
      <ShareContentModal
        visible={showShareModal}
        onClose={() => setShowShareModal(false)}
        onAttachmentSelect={handleAttachmentSelect}
        onPollPress={() => setShowPollModal(true)}
      />

      {/* Poll Creation Modal */}
      <CreatePollModal
        visible={showPollModal}
        onClose={() => setShowPollModal(false)}
        conversationId={conversationId}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },

  // Header Styles
  header: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    height: 60,
    paddingHorizontal: 20,
    marginTop: 10,
  },
  backButton: {
    marginRight: 12,
    justifyContent: "center",
    alignItems: "center",
    width: 24, // Touch target
    height: 24,
  },
  backIcon: {
    width: 20,
    height: 16,
    tintColor: "#000E08",
    resizeMode: "contain",
  },
  headerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 31,
    marginRight: 12,
    backgroundColor: "#FFC746",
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
    fontFamily: "Caros",
    fontSize: 16,
    fontWeight: "700", // Bold
    color: "#000E08",
    lineHeight: 16,
    marginBottom: 4,
  },
  activeText: {
    fontFamily: "Circular Std",
    fontSize: 12,
    fontWeight: "400", // Book ~400/450
    color: "#797C7B",
    lineHeight: 12,
  },

  // Messages List
  messagesList: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 100,
  },
  messageContainer: {
    marginBottom: 24,
  },

  // Received Message Styles
  otherUserInfo: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  messageAvatar: {
    width: 44,
    height: 44,
    borderRadius: 31,
    marginRight: 12,
    backgroundColor: "#FFC746",
    justifyContent: "center",
    alignItems: "center",
  },
  messageAvatarImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  otherUserName: {
    fontFamily: "Caros",
    fontSize: 14,
    fontWeight: "700",
    color: "#000E08",
    marginBottom: 6,
    lineHeight: 14,
  },
  theirBubble: {
    backgroundColor: "#F2F7FB",
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 12, // Standard rounding
    borderTopLeftRadius: 0, // Usually square for received
    maxWidth: 250,
  },
  theirText: {
    fontFamily: "Circular Std",
    fontSize: 12,
    fontWeight: "400",
    color: "#000E08", // Assuming black text on light blue
    lineHeight: 16, // Adjusted for readability
  },
  theirTimeText: {
    fontFamily: "Circular Std",
    fontSize: 10,
    color: "#797C7B",
    marginTop: 4,
    marginLeft: 56,
    textAlign: "left",
  },

  // Sent Message Styles
  myMessageWrapper: {
    alignSelf: "flex-end",
    alignItems: "flex-end",
  },
  myBubble: {
    backgroundColor: "#43116A",
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 12,
    borderBottomRightRadius: 0,
    maxWidth: 250,
  },
  myText: {
    fontFamily: "Circular Std",
    fontSize: 12,
    fontWeight: "400",
    color: "#FFFFFF",
    lineHeight: 16,
    textAlign: "left",
  },
  myTimeText: {
    fontFamily: "Circular Std",
    fontSize: 10,
    color: "#797C7B",
    marginTop: 4,
    textAlign: "right",
    alignSelf: "flex-end",
  },

  // Input Container
  inputContainer: {
    height: 90,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#EEFAF8",
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
  },
  inputContainerFocused: {
    height: 80,
    paddingTop: 20,
    paddingBottom: 20,
  },
  iconButton: {
    padding: 8,
  },
  inputIcon: {
    width: 24,
    height: 24,
    resizeMode: "contain",
  },
  inputWrapper: {
    width: 236,
    height: 40,
    backgroundColor: "#F5F5F5",
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
  },
  input: {
    flex: 1,
    fontSize: 12,
    fontFamily: "Circular Std",
    color: "#0F0C22",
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
    backgroundColor: "#43116A",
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
    fontFamily: "Circular Std",
    fontSize: 12,
    color: "#797C7B",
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
    backgroundColor: "#F2F7FB",
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    maxWidth: 250,
  },
  documentIcon: {
    width: 24,
    height: 24,
    marginRight: 8,
  },
  documentName: {
    fontSize: 14,
    color: "#000E08",
    flex: 1,
  },

  // Preview Styles
  inputContainerWithPreview: {
    height: "auto",
    flexDirection: "column",
    paddingTop: 12,
  },
  previewContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    marginHorizontal: 4,
    backgroundColor: "#F2F7FB",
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
    color: "#000E08",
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
    tintColor: "#000E08",
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
  },

  // Poll Styles
  pollContainer: {
    backgroundColor: "#F2F7FB",
    borderRadius: 12,
    padding: 16,
    marginTop: 8,
    maxWidth: 280,
  },
  pollQuestion: {
    fontFamily: "Caros",
    fontSize: 16,
    fontWeight: "700",
    color: "#000E08",
    marginBottom: 12,
  },
  pollOption: {
    backgroundColor: "#FFFFFF",
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#E0E0E0",
  },
  pollOptionVoted: {
    borderColor: "#43116A",
    borderWidth: 2,
  },
  pollOptionContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  pollOptionText: {
    flex: 1,
  },
  pollOptionLabel: {
    fontFamily: "Circular Std",
    fontSize: 14,
    fontWeight: "600",
    color: "#000E08",
    marginBottom: 4,
  },
  pollOptionVotes: {
    fontFamily: "Circular Std",
    fontSize: 12,
    color: "#797C7B",
  },
  pollCheckmark: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#43116A",
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 8,
  },
  pollCheckmarkText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "bold",
  },
  pollBarContainer: {
    height: 4,
    backgroundColor: "#E0E0E0",
    borderRadius: 2,
    overflow: "hidden",
  },
  pollBar: {
    height: "100%",
    backgroundColor: "#43116A",
    borderRadius: 2,
  },
  pollTotalVotes: {
    fontFamily: "Circular Std",
    fontSize: 11,
    color: "#797C7B",
    marginTop: 8,
    textAlign: "center",
  },
});
