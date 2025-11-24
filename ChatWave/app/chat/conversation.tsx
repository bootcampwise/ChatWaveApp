import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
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
} from "@/store/slices/messagesSlice";
import { doc, getDoc } from "firebase/firestore";

export default function Conversation() {
  const params = useLocalSearchParams(); // to get the params from the messages (openChat)
  const router = useRouter();
  const conversationId = params.conversationId as string;
  const type = (params.type as string) || "direct"; // 'direct' or 'group'
  
  // Direct chat params
  const otherUserId = params.otherUserId as string;
  const otherUserPhoto = (params.otherUserPhoto as string) || "";
  const otherUserName = (params.otherUserName as string) ;
  
  // Group chat params
  const groupName = (params.groupName as string) ;
  const groupPhoto = (params.groupPhoto as string) || "";
  const memberIds = params.memberIds ? (params.memberIds as string).split(",") : [];

  const dispatch = useAppDispatch();
  const { messages, typingUsers } = useAppSelector((state) => state.messages);

  const [text, setText] = useState("");
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [userProfiles, setUserProfiles] = useState<Record<string, { userName: string; photoURL: string | null }>>({});
  const [isTyping, setIsTyping] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);

  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTypingUpdateRef = useRef<number>(0);

  const currentUserId = auth.currentUser?.uid;
  
  // Debug log to check conversation type and data
  console.log('[Conversation] Info:', {
    type,
    conversationId,
    isGroup: type === 'group',
    groupName: type === 'group' ? groupName : 'N/A',
    otherUserName: type === 'direct' ? otherUserName : 'N/A',
    memberCount: type === 'group' ? memberIds.length : 'N/A'
  });

  useEffect(() => {
    if (!conversationId) {
      console.log("No conversationId provided");
      return;
    }

    // For direct chats, validate otherUserId
    if (type === "direct" && !otherUserId) {
      console.log("No otherUserId provided for direct chat - cannot setup conversation");
      return;
    }

    console.log("Conversation Screen Mounted for:", conversationId, `(${type})`);
    
    // CRITICAL: Set this conversation as active to trigger read receipts
    dispatch(setActiveConversation(conversationId));
    
    // Start listening to messages
    dispatch(listenToMessages({ conversationId }));
    
    // Start listening to typing status
    dispatch(listenToTypingStatus({ conversationId }));

    return () => {
      console.log("Conversation Screen Unmounted - Cleaning up");
      
      // Stop typing if user was typing
      if (isTyping) {
        dispatch(stopTyping({ conversationId }));
      }
      
      // clearMessages also resets activeConversationId to null and cleans up listeners
      dispatch(clearMessages());
    };
  }, [conversationId, type, otherUserId, dispatch, isTyping]);

  // Fetch user profiles for group members
  useEffect(() => {
    if (type === "group" && memberIds.length > 0) {
      const fetchMemberProfiles = async () => {
        const profiles: Record<string, { userName: string; photoURL: string | null }> = {};
        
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
            console.error(`Failed to fetch user profile for ${memberId}:`, error);
          }
        }
        
        setUserProfiles(profiles);
      };

      fetchMemberProfiles();
    }
  }, [type, memberIds]);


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

//   send messages
  const handleSend = () => {
    if (!text.trim()) return;
    
    // For direct chats, validate otherUserId exists
    if (type === "direct" && !otherUserId) {
      console.error("Cannot send message: otherUserId is undefined for direct chat");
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

    // Send message (receiverId is optional for group chats)
    dispatch(
      sendMessage({
        conversationId,
        text,
        receiverId: type === "direct" ? otherUserId : undefined,
      })
    );

    setText("");
  };

  const renderMessage = ({ item }: any) => {
    const isMine = item.senderId === currentUserId;

    // For group chats, get sender info from userProfiles
    const senderProfile = type === "group" && !isMine && item.senderId 
      ? userProfiles[item.senderId] 
      : null;
    
    const displayName = type === "group" && senderProfile
      ? senderProfile.userName
      : otherUserName;
    
    const displayPhoto = type === "group" && senderProfile
      ? (senderProfile.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&size=120&background=8B4EFF&color=fff`)
      : ((otherUserPhoto && otherUserPhoto.trim() !== '') 
          ? otherUserPhoto 
          : `https://ui-avatars.com/api/?name=${encodeURIComponent(otherUserName)}&size=120&background=8B4EFF&color=fff`);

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
              <View style={styles.theirBubble}>
                <Text style={styles.theirText}>{item.text}</Text>
              </View>
            </View>
          </View>
        )}

        {isMine && (
          <View style={styles.myMessageWrapper}>
             <View style={styles.myBubble}>
               <Text style={styles.myText}>{item.text}</Text>
             </View>
          </View>
        )}

        <Text style={[ isMine ? styles.myTimeText : styles.theirTimeText]}>
          {item.createdAt ? new Date(item.createdAt).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }) : ""}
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
                  uri: type === "group"
                    ? (groupPhoto && groupPhoto.trim() !== '' 
                        ? groupPhoto 
                        : `https://ui-avatars.com/api/?name=${encodeURIComponent(groupName)}&size=120&background=8B4EFF&color=fff`)
                    : (otherUserPhoto && otherUserPhoto.trim() !== '' 
                        ? otherUserPhoto 
                        : `https://ui-avatars.com/api/?name=${encodeURIComponent(otherUserName)}&size=120&background=8B4EFF&color=fff`)
                }}
                style={styles.headerAvatarImage}
              />
            </View>

            <View style={styles.headerInfo}>
              <Text style={styles.headerName}>
                {type === "group" ? groupName : otherUserName}
              </Text>
              <Text style={styles.activeText}>
                {type === "group" ? `${memberIds.length} members` : "Active now"}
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
                      : `${typingUsers[0].userName}, ${typingUsers[1].userName} and ${typingUsers.length - 2} others are typing`}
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
          ]}
        >
          {/* Attachment icon */}
          <TouchableOpacity 
            style={styles.iconButton}
            onPress={() => setShowShareModal(true)}
          >
            <Image
              source={require("../../assets/images/document.png")}
              style={styles.inputIcon}
            />
          </TouchableOpacity>

          {/* Input + copy icon inside */}
          <View style={styles.inputWrapper}>
            <TextInput
              placeholder="Write your message"
              placeholderTextColor="#999"
              style={styles.input}
              value={text}
              onChangeText={handleTextChange}
              onFocus={() => setIsInputFocused(true)}
              onBlur={() => setIsInputFocused(false)}
            />
            <TouchableOpacity style={styles.copyButton}>
              <Image
                source={require("../../assets/images/copy.png")}
                style={styles.copyIcon}
              />
            </TouchableOpacity>
          </View>

          {/* Camera / Send */}
          {text.trim().length === 0 ? (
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
      </KeyboardAvoidingView>

      {/* Share Content Modal */}
      <ShareContentModal
        visible={showShareModal}
        onClose={() => setShowShareModal(false)}
      />
    </SafeAreaView>
  );
};


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF", // Main bg mostly white in screenshot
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
    justifyContent: 'center',
    alignItems: 'center',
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
    borderColor: 'none'
  },
  headerInfo: {
    flex: 1,
    justifyContent: 'center',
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
    flexDirection: 'row',
    alignItems: 'flex-start',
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
    textAlign: 'left',
  },

  // Sent Message Styles
  myMessageWrapper: {
    alignSelf: 'flex-end',
    alignItems: 'flex-end',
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
    textAlign: 'left',
  },
  myTimeText: {
    fontFamily: "Circular Std",
    fontSize: 10,
    color: "#797C7B",
    marginTop: 4,
    textAlign: 'right',
    alignSelf: 'flex-end',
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
    height:80,
    paddingTop: 20,
    paddingBottom:20,
  },
  iconButton: {
    padding: 8,
  },
  inputIcon: {
    width: 24,
    height: 24,
    resizeMode: 'contain',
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
    resizeMode: 'contain',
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
});
