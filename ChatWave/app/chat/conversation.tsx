import { uploadToCloudinary } from "@/utils/cloudinary";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";

import {
  ActivityIndicator,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Linking,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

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
} from "@/store/slices/messagesSlice";
import { doc, getDoc } from "firebase/firestore";

export default function Conversation() {
  const params = useLocalSearchParams();
  const insets = useSafeAreaInsets();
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

  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTypingUpdateRef = useRef<number>(0);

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

    //Set this conversation as active to trigger read receipts
    dispatch(setActiveConversation(conversationId));

    // Start listening to messages
    dispatch(listenToMessages({ conversationId }));

    // Start listening to typing status
    dispatch(listenToTypingStatus({ conversationId }));

    return () => {
      console.log("Conversation Screen Unmounted - Cleaning up");
      dispatch(stopTyping({ conversationId }));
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

  const handleTextChange = (newText: string) => {
    setText(newText);
    if (!newText.trim()) {

      if (isTyping) {
        dispatch(stopTyping({ conversationId }));
        setIsTyping(false);
      }
      return;
    }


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

    // OPTIMISTIC UPDATE: Clear input immediately for better UX
    const messageText = text.trim();
    const messageAttachment = uploadedAttachment || null;
    const messageAttachmentUrl = messageAttachment?.url || null;
    const messageAttachmentType = messageAttachment?.type || null;
    const messageAttachmentName = messageAttachment?.name || null;

    // Store pending attachment for potential retry
    const storedPendingAttachment = pendingAttachment;

    // Clear input and attachments IMMEDIATELY (before sending)
    setText("");
    setPendingAttachment(null);
    setUploadedAttachment(null);
    (async () => {
      try {
        let attachmentUrl = messageAttachmentUrl;
        let attachmentType = messageAttachmentType;
        let attachmentName = messageAttachmentName;

        if (storedPendingAttachment && !messageAttachmentUrl) {
          setIsUploading(true);
          try {
            const result = await uploadToCloudinary(
              storedPendingAttachment.uri,
              storedPendingAttachment.type
            );
            attachmentUrl = result.url || null;
            attachmentType = storedPendingAttachment.type || null;
            attachmentName = storedPendingAttachment.name || null;
          } catch (uploadError) {
            console.error("Upload failed:", uploadError);
            setText(messageText);
            alert("Failed to upload attachment. Please try again.");
            return;
          } finally {
            setIsUploading(false);
          }
        }

        // Send message (non-blocking)
        await dispatch(
          sendMessage({
            conversationId,
            text: messageText,
            receiverId: type === "direct" ? otherUserId : undefined,
            attachmentUrl: attachmentUrl || null,
            attachmentType: attachmentType || null,
            attachmentName: attachmentName || null,
          })
        ).unwrap();
      } catch (error) {
        console.error("Failed to send message:", error);
        // Restore input if send fails
        setText(messageText);
        if (messageAttachmentUrl) {
          setUploadedAttachment(messageAttachment);
        }
        alert("Failed to send message. Please try again.");
      }
    })();
  };

  const renderMessage = ({ item }: any) => {
    const isMine = item.senderId === currentUserId;

    // Debug log for location messages
    if (item.type === "location") {
      console.log("[Conversation] Location message:", {
        type: item.type,
        locationData: item.locationData,
        text: item.text,
        id: item.id,
      });
    }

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

              {/* Poll Message - Receiver */}
              {item.type === "poll" && item.pollId && !isMine ? (
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => {
                    router.push({
                      pathname: "/chat/poll-details",
                      params: { conversationId, pollId: item.pollId, question: item.text }
                    });
                  }}
                >
                  <View style={styles.pollCardReceiver}>
                    <Text style={styles.pollQuestionReceiver}>{item.text}</Text>
                    {item.options?.map((opt: any, index: number) => {
                      const percent = opt.votes ? Math.round((opt.votes / item.totalVotes) * 100) : 0;
                      return (
                        <TouchableOpacity
                          key={index}
                          activeOpacity={0.8}
                          style={styles.pollOptionRow}
                        >
                          <View style={styles.pollOptionTextWrapper}>
                            <Text style={styles.pollOptionTextReceiver}>{opt.text}</Text>
                            {item.totalVotes > 0 && (
                              <Text style={styles.pollPercentReceiver}>{percent}%</Text>
                            )}
                          </View>
                          <View style={styles.pollProgressBackground}>
                            <View
                              style={[
                                styles.pollProgressFillReceiver,
                                { width: `${percent}%` },
                              ]}
                            />
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                    <Text style={styles.pollTotalVotesReceiver}>
                      {item.totalVotes} votes
                    </Text>
                  </View>
                </TouchableOpacity>
              ) : item.type === "location" && !isMine && item.locationData ? (
                <TouchableOpacity
                  style={styles.locationCardReceiver}
                  activeOpacity={0.85}
                  onPress={() => {
                    const { latitude, longitude } = item.locationData || {};
                    if (latitude && longitude) {
                      const url = `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
                      Linking.openURL(url).catch((err) => {
                        console.error("[Conversation] Failed to open maps:", err);
                      });
                    }
                  }}
                >
                  <View style={styles.locationIconContainerReceiver}>
                    <Text style={styles.locationIcon}>📍</Text>
                  </View>
                  <View style={styles.locationContent}>
                    <Text style={styles.locationLabel}>Shared Location</Text>
                    <Text style={styles.locationText}>Tap to open in Maps</Text>
                  </View>
                </TouchableOpacity>
              ) : item.type === "contact" && item.contactData ? (
                <View style={styles.contactCard}>
                  {/* Photo and Name in Row */}
                  <View style={styles.contactCardHeader}>
                    {item.contactData.imageUri ? (
                      <Image
                        source={{ uri: item.contactData.imageUri }}
                        style={styles.contactAvatar}
                      />
                    ) : (
                      <View style={styles.contactAvatarPlaceholder}>
                        <Text style={styles.contactAvatarText}>
                          {item.contactData.name.charAt(0).toUpperCase()}
                        </Text>
                      </View>
                    )}
                    <View style={styles.contactNameContainer}>
                      <Text style={styles.contactName}>{item.contactData.name}</Text>
                    </View>
                  </View>

                  {/* Phone Number Below */}
                  {item.contactData.phoneNumbers && item.contactData.phoneNumbers.length > 0 && (
                    <TouchableOpacity
                      style={styles.contactPhoneRow}
                      activeOpacity={0.7}
                      onPress={() => {
                        const phone = item.contactData.phoneNumbers[0];
                        Linking.openURL(`tel:${phone}`).catch((err) =>
                          console.error("Failed to open phone:", err)
                        );
                      }}
                    >
                      <Text style={styles.contactPhoneText}>
                        {item.contactData.phoneNumbers[0]}
                      </Text>
                    </TouchableOpacity>
                  )}

                  {/* Email Below (if exists) */}
                  {item.contactData.emails && item.contactData.emails.length > 0 && (
                    <TouchableOpacity
                      style={styles.contactEmailRow}
                      activeOpacity={0.7}
                      onPress={() => {
                        const email = item.contactData.emails[0];
                        Linking.openURL(`mailto:${email}`).catch((err) =>
                          console.error("Failed to open email:", err)
                        );
                      }}
                    >
                      <Text style={styles.contactEmailText}>
                        {item.contactData.emails[0]}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              ) : (
                <>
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

                  {/* Text Message */}
                  {item.text && (
                    <View style={styles.theirBubble}>
                      <Text style={styles.theirText}>{item.text}</Text>
                    </View>
                  )}
                </>
              )}
            </View>
          </View>
        )}

        {isMine && (
          <View style={styles.myMessageWrapper}>
            {/* Poll Message - Sender */}
            {item.type === "poll" && item.pollId && isMine ? (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => {
                  router.push({
                    pathname: "/chat/poll-details",
                    params: { conversationId, pollId: item.pollId, question: item.text }
                  });
                }}
              >
                <View style={styles.pollCardSender}>
                  <Text style={styles.pollQuestionSender}>{item.text}</Text>
                  {item.options?.map((opt: any, index: number) => {
                    const percent = opt.votes ? Math.round((opt.votes / item.totalVotes) * 100) : 0;
                    return (
                      <TouchableOpacity
                        key={index}
                        activeOpacity={0.8}
                        style={styles.pollOptionRow}
                      >
                        <View style={styles.pollOptionTextWrapper}>
                          <Text style={styles.pollOptionTextSender}>{opt.text}</Text>
                          {item.totalVotes > 0 && (
                            <Text style={styles.pollPercentSender}>{percent}%</Text>
                          )}
                        </View>
                        <View style={styles.pollProgressBackgroundSender}>
                          <View
                            style={[
                              styles.pollProgressFillSender,
                              { width: `${percent}%` },
                            ]}
                          />
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                  <Text style={styles.pollTotalVotesSender}>
                    {item.totalVotes} votes
                  </Text>
                </View>
              </TouchableOpacity>
            ) : item.type === "location" && isMine && item.locationData ? (
              <TouchableOpacity
                style={styles.locationCardSender}
                activeOpacity={0.85}
                onPress={() => {
                  const { latitude, longitude } = item.locationData || {};
                  if (latitude && longitude) {
                    const url = `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
                    Linking.openURL(url).catch((err) => {
                      console.error("[Conversation] Failed to open maps:", err);
                    });
                  }
                }}
              >
                <View style={styles.locationIconContainerSender}>
                  <Text style={styles.locationIconSender}>📍</Text>
                </View>
                <View style={styles.locationContentSender}>
                  <Text style={styles.locationLabelSender}>Location</Text>
                  <Text style={styles.locationTextSender}>Tap to open in Maps</Text>
                </View>
              </TouchableOpacity>
            ) : item.type === "contact" && item.contactData ? (
              <View style={styles.contactCard}>
                {/* Photo and Name in Row */}
                <View style={styles.contactCardHeader}>
                  {item.contactData.imageUri ? (
                    <Image
                      source={{ uri: item.contactData.imageUri }}
                      style={styles.contactAvatar}
                    />
                  ) : (
                    <View style={styles.contactAvatarPlaceholder}>
                      <Text style={styles.contactAvatarText}>
                        {item.contactData.name.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                  )}
                  <View style={styles.contactNameContainer}>
                    <Text style={styles.contactName}>{item.contactData.name}</Text>
                  </View>
                </View>

                {/* Phone Number Below */}
                {item.contactData.phoneNumbers && item.contactData.phoneNumbers.length > 0 && (
                  <TouchableOpacity
                    style={styles.contactPhoneRow}
                    activeOpacity={0.7}
                    onPress={() => {
                      const phone = item.contactData.phoneNumbers[0];
                      Linking.openURL(`tel:${phone}`).catch((err) =>
                        console.error("Failed to open phone:", err)
                      );
                    }}
                  >
                    <Text style={styles.contactPhoneText}>
                      {item.contactData.phoneNumbers[0]}
                    </Text>
                  </TouchableOpacity>
                )}

                {/* Email Below (if exists) */}
                {item.contactData.emails && item.contactData.emails.length > 0 && (
                  <TouchableOpacity
                    style={styles.contactEmailRow}
                    activeOpacity={0.7}
                    onPress={() => {
                      const email = item.contactData.emails[0];
                      Linking.openURL(`mailto:${email}`).catch((err) =>
                        console.error("Failed to open email:", err)
                      );
                    }}
                  >
                    <Text style={styles.contactEmailText}>
                      {item.contactData.emails[0]}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            ) : (
              <>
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

                {/* Text Message */}
                {item.text && (
                  <View style={styles.myBubble}>
                    <Text style={styles.myText}>{item.text}</Text>
                  </View>
                )}
              </>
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
                <View style={styles.headerAvatar}>
                  <Image
                    source={{
                      uri:
                        otherUserPhoto && otherUserPhoto.trim() !== ""
                          ? otherUserPhoto
                          : `https://ui-avatars.com/api/?name=${encodeURIComponent(
                            otherUserName
                          )}&size=120&background=8B4EFF&color=fff`,
                    }}
                    style={styles.headerAvatarImage}
                  />
                </View>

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
                  <Text style={styles.activeText}>{`${memberIds.length} members`}</Text>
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
                          : `${typingUsers[0].userName}, ${typingUsers[1].userName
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
            { paddingBottom: isInputFocused ? 20 : Math.max(insets.bottom, 20) }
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
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#EEFAF8",
    paddingTop: 10,
  },
  inputContainerFocused: {
    paddingTop: 20,
    paddingBottom: 20,
  },
  iconButton: {
    padding: 8,
    paddingTop: 20
  },
  inputIcon: {
    width: 24,
    height: 24,
    resizeMode: "contain",

    paddingTop: 20
  },
  inputWrapper: {
    width: 216,
    height: 40,
    backgroundColor: "#F5F5F5",
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",

    marginTop: 20,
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

    marginTop: 20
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

  // Contact Card Styles
  contactCard: {
    backgroundColor: "#F2F7FB",
    borderRadius: 12,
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
    backgroundColor: "#43116A",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  contactAvatarText: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "600",
  },
  contactNameContainer: {
    flex: 1,
    justifyContent: "center",
  },
  contactName: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 14,
    fontWeight: "600",
    color: "#000E08",
    lineHeight: 18,
  },
  contactPhoneRow: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    paddingTop: 4,
  },
  contactPhoneText: {
    fontFamily: "Circular Std",
    fontSize: 14,
    color: "#43116A",
    fontWeight: "400",
  },
  contactEmailRow: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    paddingTop: 4,
  },
  contactEmailText: {
    fontFamily: "Circular Std",
    fontSize: 14,
    color: "#43116A",
    fontWeight: "400",
  },


  // RECEIVER LOCATION (LEFT)

  locationCardReceiver: {
    backgroundColor: "#F2F7FB",
    borderRadius: 18,
    padding: 16,
    maxWidth: 250,
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 6,
    marginLeft: 4,
    // Busy visual depth
    borderWidth: 1,
    borderColor: "rgba(67,17,106,0.15)",
    shadowColor: "#43116A",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  locationIconContainerReceiver: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: "#43116A",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
    shadowColor: "#43116A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    elevation: 3,
  },
  locationIcon: {
    fontSize: 28,
    color: "#FFFFFF",
  },
  locationContent: {
    flex: 1,
  },
  locationLabel: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 16,
    fontWeight: "700",
    color: "#000E08",
    marginBottom: 4,
  },
  locationText: {
    fontFamily: "Circular Std",
    fontSize: 14,
    color: "#43116A",
    opacity: 0.85,
  },


  // SENDER LOCATION (RIGHT)

  locationCardSender: {
    backgroundColor: "#43116A",
    borderRadius: 18,
    padding: 16,
    maxWidth: 250,
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-end",
    marginVertical: 6,
    marginRight: 4,
    // Busy luxury effect
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  locationIconContainerSender: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  locationIconSender: {
    fontSize: 28,
    color: "#43116A",
  },
  locationContentSender: {
    flex: 1,
  },
  locationLabelSender: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
    marginBottom: 4,
  },
  locationTextSender: {
    fontFamily: "Circular Std",
    fontSize: 14,
    color: "#FFFFFF",
    opacity: 0.85,
  },

  // ======================================
  // POLL — RECEIVER (LEFT)
  // ======================================
  pollCardReceiver: {
    backgroundColor: "#F2F7FB",
    borderRadius: 16,
    padding: 14,
    maxWidth: "85%",
    marginVertical: 6,
    borderWidth: 1,
    borderColor: "rgba(67,17,106,0.12)",
    shadowColor: "#43116A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 2,
  },
  pollQuestionReceiver: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000E08",
    marginBottom: 10,
    fontFamily: "Cairo_600SemiBold",
  },
  pollOptionRow: {
    marginBottom: 10,
  },
  pollOptionTextWrapper: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  pollOptionTextReceiver: {
    fontSize: 14,
    color: "#000E08",
    fontWeight: "500",
    fontFamily: "Circular Std",
    flex: 1,
  },
  pollPercentReceiver: {
    fontSize: 13,
    color: "#43116A",
    fontFamily: "Circular Std",
    fontWeight: "600",
    marginLeft: 8,
  },
  pollProgressBackground: {
    height: 8,
    backgroundColor: "#E0D5EC",
    borderRadius: 10,
    overflow: "hidden",
  },
  pollProgressFillReceiver: {
    height: "100%",
    backgroundColor: "#43116A",
    borderRadius: 10,
  },
  pollTotalVotesReceiver: {
    fontSize: 12,
    color: "#6A5D7B",
    marginTop: 4,
    textAlign: "right",
    fontFamily: "Circular Std",
  },

  // ======================================
  // POLL — SENDER (RIGHT)
  // ======================================
  pollCardSender: {
    backgroundColor: "#43116A",
    borderRadius: 16,
    padding: 14,
    maxWidth: "85%",
    alignSelf: "flex-end",
    marginVertical: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  pollQuestionSender: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
    marginBottom: 10,
    fontFamily: "Cairo_600SemiBold",
  },
  pollOptionTextSender: {
    fontSize: 14,
    color: "#FFFFFF",
    fontWeight: "500",
    fontFamily: "Circular Std",
    flex: 1,
  },
  pollPercentSender: {
    fontSize: 13,
    color: "#FFFFFF",
    opacity: 0.9,
    fontFamily: "Circular Std",
    fontWeight: "600",
    marginLeft: 8,
  },
  pollProgressBackgroundSender: {
    height: 8,
    backgroundColor: "rgba(255,255,255,0.3)",
    borderRadius: 10,
    overflow: "hidden",
  },
  pollProgressFillSender: {
    height: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
  },
  pollTotalVotesSender: {
    fontSize: 12,
    color: "rgba(255,255,255,0.8)",
    marginTop: 4,
    textAlign: "right",
    fontFamily: "Circular Std",
  },
});