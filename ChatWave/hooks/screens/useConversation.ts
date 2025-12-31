import { auth, db } from "@/firebase/firebase";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { useChatMedia } from "@/hooks/useChatMedia";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import {
  clearMessages,
  listenToMessages,
  listenToTypingStatus,
  sendMessage,
  setActiveConversation,
  stopTyping,
  updateTypingStatus,
} from "@/store/slices/messagesSlice";
import { Message, OtherUserProfileData } from "@/types";
import { uploadToCloudinary } from "@/utils/cloudinary";
import * as Clipboard from "expo-clipboard";
import * as FileSystem from "expo-file-system/legacy";
import { useLocalSearchParams } from "expo-router";
import { doc, getDoc, onSnapshot } from "firebase/firestore";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Keyboard, Linking } from "react-native";

export const useConversation = () => {
  const params = useLocalSearchParams();
  const conversationId = params.conversationId as string;
  const type = (params.type as string) || "direct";

  const otherUserId = params.otherUserId as string;
  const otherUserPhoto = (params.otherUserPhoto as string) || "";
  const otherUserName = params.otherUserName as string;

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
  const otherUserOnline = useOnlineStatus(
    type === "direct" ? otherUserId : undefined
  );
  const { takePhoto } = useChatMedia();

  useEffect(() => {
    if (!conversationId) {
      return;
    }

    if (type === "direct" && !otherUserId) {
      return;
    }

    dispatch(setActiveConversation(conversationId));
    dispatch(listenToMessages({ conversationId }));
    dispatch(listenToTypingStatus({ conversationId }));

    return () => {
      dispatch(clearMessages());
      dispatch(stopTyping({ conversationId }));
    };
  }, [conversationId, type, otherUserId, dispatch]);

  useEffect(() => {
    const showSubscription = Keyboard.addListener("keyboardDidShow", () => {
      setIsKeyboardVisible(true);
    });
    const hideSubscription = Keyboard.addListener("keyboardDidHide", () => {
      setIsKeyboardVisible(false);
      if (isTyping) {
        dispatch(stopTyping({ conversationId }));
        setIsTyping(false);
      }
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
        } catch (error) {}
      };

      fetchCurrentUserProfile();
    }
  }, [type, currentUserId]);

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
          } catch (error) {}
        }

        setUserProfiles(profiles);
      };

      fetchMemberProfiles();
    }
  }, [type, memberIds]);

  useEffect(() => {
    if (!conversationId) return;

    const pollIds = messages
      .filter((msg: Message) => msg.type === "poll" && msg.pollId)
      .map((msg: Message) => msg.pollId)
      .filter((id): id is string => Boolean(id))
      .filter(
        (id: string, index: number, self: string[]) =>
          self.indexOf(id) === index
      );

    const unsubscribes: (() => void)[] = [];

    pollIds.forEach((pollId: string) => {
      const pollRef = doc(db, "conversations", conversationId, "polls", pollId);
      const unsubscribe = onSnapshot(
        pollRef,
        (snapshot) => {
          if (snapshot.exists()) {
            const data = snapshot.data();
            setPollDataMap((prev) => ({
              ...prev,
              [pollId]: {
                options: data.options || {},
                optionOrder: data.optionOrder || [],
                totalVotes: data.totalVotes || 0,
                maxSelections: data.maxSelections,
              },
            }));
          }
        },
        (error) => {}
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
    setUploadedAttachment(null);

    try {
      const result = await uploadToCloudinary(attachment.uri, attachment.type);

      setUploadedAttachment({
        url: result.url,
        type: attachment.type,
        name: attachment.name,
      });
    } catch (error) {
      Alert.alert("Error", "Failed to upload attachment. Please try again.");
      setPendingAttachment(null);
    } finally {
      setIsUploading(false);
    }
  };

  const handleCameraPress = async () => {
    try {
      const result = await takePhoto();
      if (result) {
        await handleAttachmentSelect({
          uri: result.uri,
          type: "image",
          name: result.name,
        });
      }
    } catch (error) {
      Alert.alert("Error", "Failed to take photo. Please try again.");
    }
  };

  const handleDocumentDownload = async (
    attachmentUrl: string,
    attachmentName: string | undefined,
    messageId: string
  ) => {
    if (downloadingDocId) return;

    if (!attachmentUrl || !attachmentUrl.trim()) {
      Alert.alert("Error", "Invalid document URL");
      return;
    }

    setDownloadingDocId(messageId);

    try {
      const fileName = attachmentName || `document_${Date.now()}`;
      const fileExtension = attachmentName?.split(".").pop() || "pdf";
      const fullFileName = fileName.includes(".")
        ? fileName
        : `${fileName}.${fileExtension}`;

      const directory =
        ("documentDirectory" in FileSystem
          ? FileSystem.documentDirectory
          : null) ||
        ("cacheDirectory" in FileSystem ? FileSystem.cacheDirectory : null);

      if (!directory) {
        throw new Error("No file system directory available");
      }

      const cleanFileName = fullFileName.replace(/[^a-zA-Z0-9._-]/g, "_");
      const fileUri = `${directory}${cleanFileName}`;

      const downloadResult = await FileSystem.downloadAsync(
        attachmentUrl,
        fileUri
      );

      if (downloadResult.status >= 200 && downloadResult.status < 300) {
        Alert.alert(
          "Downloaded",
          `Document downloaded successfully!\nSaved as: ${cleanFileName}`
        );
      } else if (
        downloadResult.status === 401 ||
        downloadResult.status === 403
      ) {
        Alert.alert(
          "Download Restricted",
          "This document cannot be downloaded directly. Would you like to open it in your browser instead?",
          [
            { text: "Cancel", style: "cancel" },
            {
              text: "Open in Browser",
              onPress: () => {
                Linking.openURL(attachmentUrl).catch(() => {
                  Alert.alert("Error", "Failed to open document in browser");
                });
              },
            },
          ]
        );
      } else {
        throw new Error(
          `Download failed with status: ${downloadResult.status}`
        );
      }
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : typeof error === "string"
          ? error
          : "Unknown error occurred";

      if (
        errorMessage.includes("401") ||
        errorMessage.includes("403") ||
        errorMessage.includes("Unauthorized") ||
        errorMessage.includes("Forbidden") ||
        errorMessage.includes("deny") ||
        errorMessage.includes("ACL") ||
        errorMessage.includes("untrusted") ||
        errorMessage.includes("Customer is marked")
      ) {
        Alert.alert(
          "Download Restricted",
          "This document cannot be downloaded directly. Would you like to open it in your browser instead?",
          [
            { text: "Cancel", style: "cancel" },
            {
              text: "Open in Browser",
              onPress: () => {
                Linking.openURL(attachmentUrl).catch(() => {
                  Alert.alert("Error", "Failed to open document in browser");
                });
              },
            },
          ]
        );
      } else {
        Alert.alert(
          "Download Failed",
          `Unable to download document.\n\n${errorMessage}`
        );
      }
    } finally {
      setDownloadingDocId(null);
    }
  };

  const handleSend = async () => {
    if (!text.trim() && !pendingAttachment) return;

    if (pendingAttachment && isUploading) {
      return;
    }

    if (type === "direct" && !otherUserId) {
      return;
    }

    if (isTyping) {
      dispatch(stopTyping({ conversationId }));
      setIsTyping(false);
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }

    const messageText = text.trim();
    const messageAttachment = uploadedAttachment || null;
    const messageAttachmentUrl = messageAttachment?.url || null;
    const messageAttachmentType = messageAttachment?.type || null;
    const messageAttachmentName = messageAttachment?.name || null;

    const storedPendingAttachment = pendingAttachment;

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
            setText(messageText);
            Alert.alert(
              "Error",
              "Failed to upload attachment. Please try again."
            );
            return;
          } finally {
            setIsUploading(false);
          }
        }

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
        setText(messageText);
        if (messageAttachmentUrl) {
          setUploadedAttachment(messageAttachment);
        }
        Alert.alert("Error", "Failed to send message. Please try again.");
      }
    })();
  };

  const handleRemoveAttachment = () => {
    setPendingAttachment(null);
    setUploadedAttachment(null);
    setIsUploading(false);
  };

  const handleInputBlur = () => {
    setIsInputFocused(false);
    if (isTyping) {
      dispatch(stopTyping({ conversationId }));
      setIsTyping(false);
    }
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
  };

  const handleCopyText = async () => {
    if (text) {
      await Clipboard.setStringAsync(text);
    }
  };

  const getMessageData = useCallback(
    (message: Message) => {
      const isMine = message.senderId === currentUserId;
      const conversationType = (type === "group" ? "group" : "direct") as
        | "direct"
        | "group";

      const senderProfile =
        conversationType === "group" && !isMine && message.senderId
          ? userProfiles[message.senderId]
          : null;

      const otherUserData: OtherUserProfileData | null = isMine
        ? null
        : conversationType === "group" && senderProfile
        ? {
            userId: message.senderId,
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

      return {
        isMine,
        conversationType,
        senderProfile,
        otherUserData,
        displayName,
      };
    },
    [
      currentUserId,
      type,
      otherUserId,
      otherUserName,
      otherUserPhoto,
      userProfiles,
    ]
  );

  return {
    conversationId,
    type,
    otherUserId,
    otherUserPhoto,
    otherUserName,
    groupName,
    groupPhoto,
    memberIds,
    otherUserOnline,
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
    handleCameraPress,
    getMessageData,
    handleCopyText,
  };
};
