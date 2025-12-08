import CurrentUserProfile from "@/components/CurrentUserProfile";
import OtherUserProfile, {
  OtherUserProfileData,
} from "@/components/OtherUserProfile";
import ShareContentModal from "@/components/ShareContentModal";
import TypingDots from "@/components/ui/TypingDots";
import { Colors, Fonts } from "@/constants/Color";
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
import { uploadToCloudinary } from "@/utils/cloudinary";
import { Cairo_500Medium, useFonts } from "@expo-google-fonts/cairo";
import { MaterialIcons } from "@expo/vector-icons";
import { ResizeMode, Video } from "expo-av"; // for video integration
import * as FileSystem from "expo-file-system/legacy";
import { useLocalSearchParams, useRouter } from "expo-router";
import { doc, getDoc, onSnapshot } from "firebase/firestore";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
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
  const params = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const conversationId = params.conversationId as string;
  const type = (params.type as string) || "direct"; // 'direct' or 'group'

  const fontLoaded = useFonts({
    Cairo_500Medium,
  });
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
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const [userProfiles, setUserProfiles] = useState<
    Record<string, { userName: string; photoURL: string | null }>
  >({});
  const [currentUserProfile, setCurrentUserProfile] = useState<{
    userName: string;
    photoURL: string | null;
  } | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [pollDataMap, setPollDataMap] = useState<
    Record<
      string,
      {
        options: Record<string, { text: string; votes: string[] }>;
        optionOrder?: string[];
        totalVotes: number;
        maxSelections?: number;
      }
    >
  >({});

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
  const [downloadingDocId, setDownloadingDocId] = useState<string | null>(null);

  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTypingUpdateRef = useRef<number>(0);

  const currentUserId = auth.currentUser?.uid;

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
      dispatch(stopTyping({ conversationId }));
      dispatch(clearMessages());
    };
  }, [conversationId, type, otherUserId]);

  // Track keyboard visibility
  useEffect(() => {
    const showSubscription = Keyboard.addListener("keyboardDidShow", () => {
      setIsKeyboardVisible(true);
    });
    const hideSubscription = Keyboard.addListener("keyboardDidHide", () => {
      setIsKeyboardVisible(false);
      // Stop typing when keyboard closes
      if (isTyping) {
        dispatch(stopTyping({ conversationId }));
        setIsTyping(false);
      }
      // Clear any pending typing timeout
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, [isTyping, conversationId, dispatch]);

  // Fetch current user profile for group chats
  useEffect(() => {
    if (type === "group" && currentUserId) {
      const fetchCurrentUserProfile = async () => {
        try {
          const userDocRef = doc(db, "users", currentUserId);
          const userDocSnap = await getDoc(userDocRef);

          if (userDocSnap.exists()) {
            const userData = userDocSnap.data();
            setCurrentUserProfile({
              userName: userData.userName || "You",
              photoURL: userData.photoURL || null,
            });
          }
        } catch (error) {
          console.error("Failed to fetch current user profile:", error);
        }
      };

      fetchCurrentUserProfile();
    }
  }, [type, currentUserId]);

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

  // Fetch poll data for all poll messages
  useEffect(() => {
    if (!conversationId) return;

    const pollIds = messages
      .filter((msg: any) => msg.type === "poll" && msg.pollId)
      .map((msg: any) => msg.pollId)
      .filter(
        (id: string, index: number, self: string[]) =>
          self.indexOf(id) === index
      ); // Remove duplicates

    // Only log if there are poll IDs to fetch
    if (pollIds.length > 0) {
      console.log("[Conversation] Poll IDs to fetch:", pollIds);
    }

    const unsubscribes: (() => void)[] = [];

    pollIds.forEach((pollId: string) => {
      if (!pollId) return;

      const pollRef = doc(db, "conversations", conversationId, "polls", pollId);
      const unsubscribe = onSnapshot(
        pollRef,
        (snapshot) => {
          if (snapshot.exists()) {
            const data = snapshot.data();
            console.log(`[Conversation] Poll data received for ${pollId}:`, {
              hasOptions: !!data.options,
              optionsCount: data.options ? Object.keys(data.options).length : 0,
              optionOrder: data.optionOrder,
              totalVotes: data.totalVotes,
            });
            setPollDataMap((prev) => ({
              ...prev,
              [pollId]: {
                options: data.options || {},
                optionOrder: data.optionOrder || [],
                totalVotes: data.totalVotes || 0,
                maxSelections: data.maxSelections,
              },
            }));
          } else {
            console.log(
              `[Conversation] Poll ${pollId} does not exist in database`
            );
          }
        },
        (error) => {
          console.error(`[Conversation] Error fetching poll ${pollId}:`, error);
        }
      );
      unsubscribes.push(unsubscribe);
    });

    return () => {
      unsubscribes.forEach((unsub) => unsub());
    };
  }, [messages, conversationId]);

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

  const handleDocumentDownload = async (attachmentUrl: string, attachmentName: string | undefined, messageId: string) => {
    if (downloadingDocId) return; // Prevent multiple downloads

    if (!attachmentUrl || !attachmentUrl.trim()) {
      alert("Invalid document URL");
      return;
    }

    setDownloadingDocId(messageId);

    try {
      // Generate filename
      const fileName = attachmentName || `document_${Date.now()}`;
      const fileExtension = attachmentName?.split('.').pop() || 'pdf';
      const fullFileName = fileName.includes('.') ? fileName : `${fileName}.${fileExtension}`;

      // Get directory - use documentDirectory if available, otherwise cacheDirectory
      const directory = (FileSystem as any).documentDirectory || (FileSystem as any).cacheDirectory;
      
      if (!directory) {
        throw new Error("No file system directory available");
      }

      // Clean filename - remove invalid characters
      const cleanFileName = fullFileName.replace(/[^a-zA-Z0-9._-]/g, '_');
      const fileUri = `${directory}${cleanFileName}`;

      console.log("Downloading document:", {
        url: attachmentUrl,
        fileUri,
        fileName: cleanFileName,
        directory,
      });

      // Download file using legacy API
      const downloadResult = await FileSystem.downloadAsync(attachmentUrl, fileUri);

      console.log("Download result:", {
        status: downloadResult.status,
        uri: downloadResult.uri,
        headers: downloadResult.headers,
      });

      // Check if download was successful (200-299 status codes)
      if (downloadResult.status >= 200 && downloadResult.status < 300) {
        Alert.alert("Downloaded", `Document downloaded successfully!\nSaved as: ${cleanFileName}`);
      } else if (downloadResult.status === 401 || downloadResult.status === 403) {
        // 401/403 - Access denied
        Alert.alert(
          "Download Restricted",
          "This document cannot be downloaded directly. Would you like to open it in your browser instead?",
          [
            { text: "Cancel", style: "cancel" },
            {
              text: "Open in Browser",
              onPress: () => {
                Linking.openURL(attachmentUrl).catch((err) => {
                  console.error("Failed to open URL:", err);
                  Alert.alert("Error", "Failed to open document in browser");
                });
              },
            },
          ]
        );
      } else {
        throw new Error(`Download failed with status: ${downloadResult.status}`);
      }
    } catch (error: any) {
      console.error("Document download error:", error);
      const errorMessage = error?.message || error?.toString() || "Unknown error occurred";
      console.error("Error details:", {
        message: errorMessage,
        stack: error?.stack,
        url: attachmentUrl,
        name: attachmentName,
      });
      
      // If it's a 401/403 or access error, offer to open in browser
      if (errorMessage.includes("401") || errorMessage.includes("403") || 
          errorMessage.includes("Unauthorized") || errorMessage.includes("Forbidden") ||
          errorMessage.includes("deny") || errorMessage.includes("ACL") ||
          errorMessage.includes("untrusted") || errorMessage.includes("Customer is marked")) {
        Alert.alert(
          "Download Restricted",
          "This document cannot be downloaded directly. Would you like to open it in your browser instead?",
          [
            { text: "Cancel", style: "cancel" },
            {
              text: "Open in Browser",
              onPress: () => {
                Linking.openURL(attachmentUrl).catch((err) => {
                  console.error("Failed to open URL:", err);
                  Alert.alert("Error", "Failed to open document in browser");
                });
              },
            },
          ]
        );
      } else {
        Alert.alert("Download Failed", `Unable to download document.\n\n${errorMessage}`);
      }
    } finally {
      setDownloadingDocId(null);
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

  // Helper component to render video with proper loading
  const VideoPlayer = React.memo(({ videoUrl, isSender }: { videoUrl: string; isSender: boolean }) => {
    const videoRef = useRef<Video>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [hasError, setHasError] = useState(false);

    const handleLoadStart = () => {
      setIsLoading(true);
      setHasError(false);
    };

    const handleLoad = () => {
      setIsLoading(false);
    };

    const handleError = (error: any) => {
      console.error("Video error:", error);
      setIsLoading(false);
      setHasError(true);
    };

    return (
      <View style={isSender ? styles.videoContainerSender : styles.videoContainerReceiver}>
        <Video
          ref={videoRef}
          style={styles.video}
          source={{ uri: videoUrl }}
          useNativeControls
          resizeMode={ResizeMode.CONTAIN}
          isLooping={false}
          shouldPlay={false}
          onLoadStart={handleLoadStart}
          onLoad={handleLoad}
          onError={handleError}
        />
        {isLoading && !hasError && (
          <View style={styles.videoLoadingOverlay}>
            <ActivityIndicator size="large" color={isSender ? Colors.white : Colors.primary} />
          </View>
        )}
        {hasError && (
          <View style={styles.videoErrorOverlay}>
            <Text style={styles.videoErrorText}>Unable to load video</Text>
          </View>
        )}
      </View>
    );
  });

  // Helper function to render poll options
  const renderPollOptions = (
    pollData: any,
    isSender: boolean,
    pollId?: string
  ) => {
    // Debug logging
    if (pollId) {
      console.log(`[renderPollOptions] Poll ID: ${pollId}`, {
        hasPollData: !!pollData,
        hasOptions: !!pollData?.options,
        optionsKeys: pollData?.options ? Object.keys(pollData.options) : [],
        optionOrder: pollData?.optionOrder,
        isSender,
      });
    }

    if (!pollData) {
      console.log(`[renderPollOptions] No poll data for pollId: ${pollId}`);
      return (
        <View style={styles.pollLoadingContainer}>
          <ActivityIndicator
            size="small"
            color={isSender ? Colors.white : Colors.primary}
          />
        </View>
      );
    }

    if (!pollData.options || typeof pollData.options !== "object") {
      console.log(
        `[renderPollOptions] No options object for pollId: ${pollId}`,
        pollData
      );
      return (
        <View style={styles.pollLoadingContainer}>
          <ActivityIndicator
            size="small"
            color={isSender ? Colors.white : Colors.primary}
          />
        </View>
      );
    }

    // Build options array - prefer optionOrder if available, otherwise use all options
    let optionsArray: any[] = [];

    if (
      pollData.optionOrder &&
      Array.isArray(pollData.optionOrder) &&
      pollData.optionOrder.length > 0
    ) {
      // Use optionOrder if available
      optionsArray = pollData.optionOrder
        .filter(
          (key: string) => pollData.options[key] && pollData.options[key].text
        ) // Filter out missing or invalid options
        .map((key: string) => {
          const opt = pollData.options[key];
          return {
            key,
            text: opt.text || "",
            votes: Array.isArray(opt.votes) ? opt.votes : [],
            ...opt,
          };
        });
    } else {
      // Fallback to all options in the object
      optionsArray = Object.entries(pollData.options)
        .filter(
          ([key, opt]: [string, any]) =>
            opt && typeof opt === "object" && opt.text
        ) // Filter out invalid options
        .map(([key, opt]: [string, any]) => ({
          key,
          text: opt.text || "",
          votes: Array.isArray(opt.votes) ? opt.votes : [],
          ...opt,
        }));
    }

    if (optionsArray.length === 0) {
      console.log(
        `[renderPollOptions] Empty options array for pollId: ${pollId}`,
        {
          optionOrder: pollData.optionOrder,
          optionsKeys: Object.keys(pollData.options),
        }
      );
      return (
        <View style={styles.pollLoadingContainer}>
          <ActivityIndicator
            size="small"
            color={isSender ? Colors.white : Colors.primary}
          />
        </View>
      );
    }

    return (
      <>
        {optionsArray.map((opt: any, index: number) => {
          const voteCount = Array.isArray(opt.votes)
            ? opt.votes.length
            : opt.votes || 0;
          const percent =
            pollData.totalVotes > 0
              ? Math.round((voteCount / pollData.totalVotes) * 100)
              : 0;
          const voterIds = Array.isArray(opt.votes) ? opt.votes : [];
          const isSelected = voterIds.includes(currentUserId || "");

          const checkboxStyle = isSender
            ? styles.pollCheckboxSender
            : styles.pollCheckboxReceiver;
          const checkboxSelectedStyle = isSender
            ? styles.pollCheckboxSelectedSender
            : styles.pollCheckboxSelectedReceiver;
          const checkmarkStyle = isSender
            ? styles.pollCheckmarkSender
            : styles.pollCheckmarkReceiver;
          const optionTextStyle = isSender
            ? styles.pollOptionTextSender
            : styles.pollOptionTextReceiver;
          const optionRowStyle = isSender
            ? styles.pollOptionRowSender
            : styles.pollOptionRowReceiver;
          const progressBackgroundStyle = isSender
            ? styles.pollProgressBackgroundSender
            : styles.pollProgressBackgroundReceiver;
          const progressFillStyle = isSender
            ? styles.pollProgressFillSender
            : styles.pollProgressFillReceiver;
          const voteCountStyle = isSender
            ? styles.pollVoteCountSender
            : styles.pollVoteCount;

          return (
            <View key={opt.key || index} style={optionRowStyle}>
              <View style={styles.pollOptionContent}>
                <View
                  style={[checkboxStyle, isSelected && checkboxSelectedStyle]}
                >
                  {isSelected && <View style={checkmarkStyle} />}
                </View>
                <Text style={optionTextStyle}>{opt.text}</Text>
              </View>
              <View style={styles.pollProgressRow}>
                <View style={progressBackgroundStyle}>
                  <View style={[progressFillStyle, { width: `${percent}%` }]} />
                </View>
                <Text style={voteCountStyle}>{voteCount}</Text>
              </View>
            </View>
          );
        })}
      </>
    );
  };

  const renderMessage = useCallback(({ item }: any) => {
    const isMine = item.senderId === currentUserId;

    // For group chats, get sender info from userProfiles
    const senderProfile =
      type === "group" && !isMine && item.senderId
        ? userProfiles[item.senderId]
        : null;

    // Prepare user profile data for components
    const otherUserData: OtherUserProfileData | null = isMine
      ? null
      : type === "group" && senderProfile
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
      type === "group" && senderProfile
        ? senderProfile.userName
        : otherUserName;

    return (
      <View style={styles.messageContainer}>
        {!isMine && (
          <View style={styles.otherUserInfo}>
            <OtherUserProfile
              user={otherUserData}
              size="small"
              showName={false}
              avatarSize={40}
            />
            <View style={styles.otherUserMessageContainer}>
              <Text style={styles.otherUserName}>{displayName}</Text>

              {/* Poll Message - Receiver */}
              {item.type === "poll" && item.pollId && !isMine ? (
                <View style={styles.pollCardReceiver}>
                  <Text style={styles.pollQuestionReceiver}>{item.text}</Text>
                  {(() => {
                    const pollData = pollDataMap[item.pollId];
                    const maxSelections = pollData?.maxSelections;
                    return (
                      <Text style={styles.pollSubtitleReceiver}>
                        {maxSelections
                          ? `Select up to ${maxSelections}`
                          : "Select one or more"}
                      </Text>
                    );
                  })()}
                  {renderPollOptions(
                    pollDataMap[item.pollId],
                    false,
                    item.pollId
                  )}
                  <TouchableOpacity
                    onPress={() => {
                      router.push({
                        pathname: "/chat/poll-details",
                        params: {
                          conversationId,
                          pollId: item.pollId,
                          question: item.text,
                        },
                      });
                    }}
                    style={styles.pollViewVotesContainer}
                  >
                    <Text style={styles.pollViewVotesText}>View votes</Text>
                  </TouchableOpacity>
                </View>
              ) : item.type === "location" && !isMine && item.locationData ? (
                <TouchableOpacity
                  style={styles.locationCardReceiver}
                  activeOpacity={0.85}
                  onPress={() => {
                    const { latitude, longitude } = item.locationData || {};
                    if (latitude && longitude) {
                      const url = `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
                      Linking.openURL(url).catch((err) => {
                        console.error(
                          "[Conversation] Failed to open maps:",
                          err
                        );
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
                      <Text style={styles.contactName}>
                        {item.contactData.name}
                      </Text>
                    </View>
                  </View>

                  {/* Phone Number Below */}
                  {item.contactData.phoneNumbers &&
                    item.contactData.phoneNumbers.length > 0 && (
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
                  {item.contactData.emails &&
                    item.contactData.emails.length > 0 && (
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
                    <VideoPlayer videoUrl={item.attachmentUrl} isSender={false} />
                  )}

                  {item.attachmentUrl && item.attachmentType === "document" && (
                    <TouchableOpacity
                      style={styles.documentPreview}
                      onPress={() => handleDocumentDownload(item.attachmentUrl, item.attachmentName, item.id)}
                      disabled={downloadingDocId === item.id}
                      activeOpacity={0.7}
                    >
                      <Image
                        source={require("../../assets/images/document.png")}
                        style={styles.documentIcon}
                      />
                      <View style={styles.documentTextContainer}>
                        <Text style={styles.documentName} numberOfLines={1}>
                          {item.attachmentName || "Document"}
                        </Text>
                        <Text style={styles.documentDownloadText}>Tap to download</Text>
                      </View>
                      {downloadingDocId === item.id ? (
                        <ActivityIndicator
                          size="small"
                          color={Colors.primary}
                          style={styles.documentLoadingIndicator}
                        />
                      ) : (
                        <MaterialIcons name="download" size={20} color={Colors.primary} />
                      )}
                    </TouchableOpacity>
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
            {/* Show profile picture for current user in group chats */}
            {type === "group" && (
              <View style={styles.myUserInfo}>
                <Text style={styles.myUserLabel}>You</Text>
                <CurrentUserProfile
                  size="small"
                  showName={false}
                  avatarSize={40}
                />
              </View>
            )}
            <View style={styles.myMessageContent}>
              {/* Poll Message - Sender */}
              {item.type === "poll" && item.pollId && isMine ? (
                <View style={styles.pollCardSender}>
                  <Text style={styles.pollQuestionSender}>{item.text}</Text>
                  {(() => {
                    const pollData = pollDataMap[item.pollId];
                    const maxSelections = pollData?.maxSelections;
                    return (
                      <Text style={styles.pollSubtitleSender}>
                        {maxSelections
                          ? `Select up to ${maxSelections}`
                          : "Select one or more"}
                      </Text>
                    );
                  })()}
                  {renderPollOptions(
                    pollDataMap[item.pollId],
                    true,
                    item.pollId
                  )}
                  <TouchableOpacity
                    onPress={() => {
                      router.push({
                        pathname: "/chat/poll-details",
                        params: {
                          conversationId,
                          pollId: item.pollId,
                          question: item.text,
                        },
                      });
                    }}
                    style={styles.pollViewVotesContainerSender}
                  >
                    <Text style={styles.pollViewVotesTextSender}>
                      View votes
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : item.type === "location" && isMine && item.locationData ? (
                <TouchableOpacity
                  style={styles.locationCardSender}
                  activeOpacity={0.85}
                  onPress={() => {
                    const { latitude, longitude } = item.locationData || {};
                    if (latitude && longitude) {
                      const url = `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
                      Linking.openURL(url).catch((err) => {
                        console.error(
                          "[Conversation] Failed to open maps:",
                          err
                        );
                      });
                    }
                  }}
                >
                  <View style={styles.locationIconContainerSender}>
                    <Text style={styles.locationIconSender}>📍</Text>
                  </View>
                  <View style={styles.locationContentSender}>
                    <Text style={styles.locationLabelSender}>Location</Text>
                    <Text style={styles.locationTextSender}>
                      Tap to open in Maps
                    </Text>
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
                      <Text style={styles.contactName}>
                        {item.contactData.name}
                      </Text>
                    </View>
                  </View>

                  {/* Phone Number Below */}
                  {item.contactData.phoneNumbers &&
                    item.contactData.phoneNumbers.length > 0 && (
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
                  {item.contactData.emails &&
                    item.contactData.emails.length > 0 && (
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
                  <VideoPlayer videoUrl={item.attachmentUrl} isSender={true} />
                )}

                {item.attachmentUrl && item.attachmentType === "document" && (
                  <TouchableOpacity
                    style={[styles.documentPreview, styles.documentPreviewSender]}
                    onPress={() => handleDocumentDownload(item.attachmentUrl, item.attachmentName, item.id)}
                    disabled={downloadingDocId === item.id}
                    activeOpacity={0.7}
                  >
                    <Image
                      source={require("../../assets/images/document.png")}
                      style={styles.documentIcon}
                    />
                    <View style={styles.documentTextContainer}>
                      <Text style={[styles.documentName, styles.documentNameSender]} numberOfLines={1}>
                        {item.attachmentName || "Document"}
                      </Text>
                      <Text style={styles.documentDownloadTextSender}>Tap to download</Text>
                    </View>
                    {downloadingDocId === item.id ? (
                      <ActivityIndicator
                        size="small"
                        color={Colors.white}
                        style={styles.documentLoadingIndicator}
                      />
                    ) : (
                      <MaterialIcons name="download" size={20} color={Colors.white} />
                    )}
                  </TouchableOpacity>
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
  }, [currentUserId, type, otherUserId, otherUserName, otherUserPhoto, userProfiles, pollDataMap, conversationId, router]);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: Colors.white }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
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
                    pendingAttachment
                      ? "Add a caption..."
                      : "Write your message"
                  }
                  placeholderTextColor={Colors.textMuted}
                  style={styles.input}
                  value={text}
                  onChangeText={handleTextChange}
                  onFocus={() => setIsInputFocused(true)}
                  onBlur={() => {
                    setIsInputFocused(false);
                    // Stop typing when input loses focus
                    if (isTyping) {
                      dispatch(stopTyping({ conversationId }));
                      setIsTyping(false);
                    }
                    // Clear any pending typing timeout
                    if (typingTimeoutRef.current) {
                      clearTimeout(typingTimeoutRef.current);
                      typingTimeoutRef.current = null;
                    }
                  }}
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

  // video styling
  videoContainerReceiver: {
    width: 250,
    height: 200,
    backgroundColor: Colors.black,
    borderRadius: 12,
    overflow: "hidden",
    marginVertical: 8,
    alignSelf: "flex-start",
  },
  videoContainerSender: {
    width: 250,
    height: 200,
    backgroundColor: Colors.black,
    borderRadius: 12,
    overflow: "hidden",
    marginVertical: 8,
    alignSelf: "flex-end",
  },
  video: {
    width: "100%",
    height: "100%",
  },
  videoLoadingOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.7)",
  },
  videoErrorOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.8)",
  },
  videoErrorText: {
    color: Colors.white,
    fontSize: 14,
    fontFamily: Fonts.bodyAlt,
    textAlign: "center",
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
    fontFamily: "Circular Std",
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
    fontFamily: "Circular Std",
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
    fontFamily: "Circular Std",
  },
});
