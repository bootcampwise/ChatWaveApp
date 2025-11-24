import { auth, db } from "@/firebase/firebase";
import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import {
  collection,
  doc,
  DocumentData,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  writeBatch
} from "firebase/firestore";


/**
 * Type for a single typing user.
 */
export type TypingUser = {
  userId: string;
  userName: string;
  lastUpdated: number;
};

/**
 * Type for a single item in the user's chat list (the inbox).
 * Supports both direct (1-on-1) and group conversations.
 */
export type ChatPreview = {
  conversationId: string;
  lastMessageText: string;
  lastMessageBy: string;
  lastMessageTime: string | null;
  unreadCount: number;
  type: 'direct' | 'group';  // Conversation type
  
  // For DIRECT chats (1-on-1):
  otherUserId?: string;
  otherUserName?: string;      // Fetched from users collection
  otherUserPhoto?: string;     // Fetched from users collection
  
  // For GROUP chats:
  groupName?: string;          // Group display name
  groupPhoto?: string;         // Group avatar URL
  memberIds?: string[];        // Array of all member user IDs
  
  // Typing status (for both direct and group):
  typingUsers?: TypingUser[];  // Users currently typing in this conversation
};

export interface ChatsState {
  previews: ChatPreview[];
  loading: boolean;
  error: string | null;
}

const initialState: ChatsState = {
  previews: [],
  loading: false,
  error: null,
};

// Global reference for the inbox listener
let inboxUnsubscribe: (() => void) | null = null;

// Map to track typing listeners for each conversation
const typingListeners = new Map<string, () => void>();

// -----------------------------
// THUNKS
// -----------------------------

/**
 * Helper to generate a unique, deterministic ID for a 1-on-1 conversation.
 * Ensures that [A, B] generates the same ID as [B, A], crucial for idempotency.
 */
const getConversationId = (uid1: string, uid2: string): string => {
  return [uid1, uid2].sort().join('_');
};


export const createConversation = createAsyncThunk<
  string, // Returns the conversation ID
  { targetUserId: string },
  { rejectValue: string }
>("chats/createConversation", async ({ targetUserId }, { rejectWithValue }) => {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error("Authentication required.");
    const currentUserId = currentUser.uid;

    const conversationId = getConversationId(currentUserId, targetUserId);
    const convoRef = doc(db, "conversations", conversationId);

    // 1. Check if the conversation already exists (Idempotency Check)
    const convoSnap = await getDoc(convoRef);
    if (convoSnap.exists()) {
      console.log(`[createConversation] Exists: ${conversationId}`);
      return conversationId;
    }

    // 2. If it doesn't exist, create it atomically using a batch
    const batch = writeBatch(db);
    
    // a. Create the main conversation document
    batch.set(convoRef, {
      type: 'direct',  // Mark as direct conversation
      members: [currentUserId, targetUserId],
      createdAt: serverTimestamp(),
      createdBy: currentUserId,
    });

    // b. Chat preview for the current user
    const myPreviewRef = doc(db, "users", currentUserId, "chat_previews", conversationId);
    batch.set(myPreviewRef, {
      conversationId,
      type: 'direct',  // Mark as direct chat
      lastMessageText: "Conversation created.",
      lastMessageBy: currentUserId,
      lastMessageTime: serverTimestamp(),
      unreadCount: 0,
      otherUserId: targetUserId,
    }, { merge: true });

    // c. Chat preview for the target user
    const theirPreviewRef = doc(db, "users", targetUserId, "chat_previews", conversationId);
    batch.set(theirPreviewRef, {
      conversationId,
      type: 'direct',  // Mark as direct chat
      lastMessageText: "Conversation created.",
      lastMessageBy: currentUserId, // They see who started the chat
      lastMessageTime: serverTimestamp(),
      unreadCount: 1, // They have 1 'unread' item (the creation message)
      otherUserId: currentUserId,
    }, { merge: true });

    await batch.commit();

    console.log(`[createConversation] Created new: ${conversationId}`);
    return conversationId;

  } catch (err: any) {
    console.error("[createConversation] ERROR", err);
    return rejectWithValue(err.message ?? "Failed to create conversation.");
  }
});


/**
 * Creates a new group conversation with multiple members.
 * Each member gets their own chat preview with unread count.
 */
export const createGroupConversation = createAsyncThunk<
  string, // Returns the conversation ID
  { 
    groupName: string;
    memberIds: string[];  // Array of user IDs to include
    groupPhoto?: string;  // Optional group avatar URL
  },
  { rejectValue: string }
>("chats/createGroup", async ({ groupName, memberIds, groupPhoto }, { rejectWithValue }) => {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error("Authentication required.");
    const currentUserId = currentUser.uid;

    // Ensure current user is included in members
    const allMembers = memberIds.includes(currentUserId) 
      ? memberIds 
      : [currentUserId, ...memberIds];

    // Generate unique conversation ID for group
    const conversationId = doc(collection(db, "conversations")).id;
    const convoRef = doc(db, "conversations", conversationId);

    const batch = writeBatch(db);
    
    // 1. Create the main conversation document
    batch.set(convoRef, {
      type: 'group',
      members: allMembers,
      groupName,
      groupPhoto: groupPhoto || null,
      createdAt: serverTimestamp(),
      createdBy: currentUserId,
      admins: [currentUserId],  // Creator is admin
    });

    // 2. Create chat preview for EACH member
    allMembers.forEach(memberId => {
      const previewRef = doc(db, "users", memberId, "chat_previews", conversationId);
      batch.set(previewRef, {
        conversationId,
        type: 'group',
        groupName,
        groupPhoto: groupPhoto || null,
        memberIds: allMembers,
        lastMessageText: ``,
        lastMessageBy: currentUserId,
        lastMessageTime: serverTimestamp(),
        unreadCount: memberId === currentUserId ? 0 : 0,  // 0 for creator, 1 for others
      });
    });

    await batch.commit();

    console.log(`[createGroupConversation] Created: ${conversationId} with ${allMembers.length} members`);
    return conversationId;

  } catch (err: any) {
    console.error("[createGroupConversation] ERROR", err);
    return rejectWithValue(err.message ?? "Failed to create group conversation.");
  }
});


/**
 * Establishes a real-time listener to fetch the user's list of chat previews (inbox).
 * Supports both direct (1-on-1) and group conversations.
 * This list is automatically updated by the 'sendMessage' thunk.
 */
export const listenToInbox = createAsyncThunk<
  void, 
  void, 
  { rejectValue: string }
>("chats/listenInbox", async (_, { dispatch, rejectWithValue }) => {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error("Authentication required.");

    // Clean up any existing listener . as if user close listenr stop (avoid memory leak)
    if (inboxUnsubscribe) {
      inboxUnsubscribe();
      inboxUnsubscribe = null;
    }

    const inboxRef = collection(db, "users", currentUser.uid, "chat_previews");
    
    // Sort by last message time descending to show the most recent chat at the top
    const q = query(inboxRef, orderBy("lastMessageTime", "desc"));

    // listening 
    inboxUnsubscribe = onSnapshot(q, async (snapshot) => {
      // Fetch user data for each preview (supports both direct and group)
      const fetchPromises = snapshot.docs.map(async (docSnap) => {
        const data = docSnap.data();
        const type = data.type || 'direct';  // Default to 'direct'
        
        // Common fields for all conversation types
        const basePreview = {
          conversationId: docSnap.id,
          type: type as 'direct' | 'group',
          lastMessageText: data.lastMessageText || "",
          lastMessageBy: data.lastMessageBy || "",
          lastMessageTime: data.lastMessageTime?.toDate().toISOString() || null,
          unreadCount: data.unreadCount || 0,
        };
        
        // DIRECT CHAT: Fetch other user's profile
        if (type === 'direct') {
          const otherUserId = data.otherUserId;
          let otherUserName = "Unknown User";
          let otherUserPhoto: string | undefined = undefined;
          
          if (otherUserId) {
            try {
              const userDocRef = doc(db, "users", otherUserId);
              const userDocSnap = await getDoc(userDocRef);
              
              if (userDocSnap.exists()) {
                const userData = userDocSnap.data();
                otherUserName = userData.userName || userData.displayName;
                const photoURL = userData.photoURL;
                otherUserPhoto = (photoURL && photoURL.trim() !== '') ? photoURL : undefined;
                
                console.log(`[listenToInbox] Direct chat ${otherUserId}: name=${otherUserName}, photo=${otherUserPhoto ? 'exists' : 'missing'}`);
              } else {
                console.log(`[listenToInbox] User not found: ${otherUserId}`);
              }
            } catch (error) {
              console.error(`[listenToInbox] Failed to fetch user ${otherUserId}:`, error);
            }
          }
          
          return {
            ...basePreview,
            otherUserId,
            otherUserName,
            otherUserPhoto,
          } as ChatPreview;
        } 
        // GROUP CHAT: Use group data from preview
        else {
          const groupName = data.groupName || "Unnamed Group";
          const groupPhoto = data.groupPhoto;
          const memberIds = data.memberIds || [];
          
          console.log(`[listenToInbox] Group chat: ${groupName} with ${memberIds.length} members`);
          
          return {
            ...basePreview,
            groupName,
            groupPhoto: (groupPhoto && groupPhoto.trim() !== '') ? groupPhoto : undefined,
            memberIds,
          } as ChatPreview;
        }
      });
      
      // Wait for all previews to be processed (parallel execution)
      const previews = await Promise.all(fetchPromises);

      // Update Redux state with the complete inbox list
      dispatch(setPreviews(previews));
    });

  } catch (error: unknown) {
    const err = error as Error;
    console.error("[listenToInbox] ERROR:", err);
    return rejectWithValue(err.message ?? "Failed to listen to inbox.");
  }
});

/**
 * Listens to typing status for a specific conversation (for chat preview display).
 * Sets up a listener for visible chat previews to show typing indicators.
 */
export const listenToTypingForPreview = createAsyncThunk<
  void,
  { conversationId: string },
  { rejectValue: string }
>("chats/listenTypingForPreview", async ({ conversationId }, { dispatch, rejectWithValue }) => {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error("Authentication required.");
    const currentUserId = currentUser.uid;

    // If already listening to this conversation, skip prevent duplicate
    if (typingListeners.has(conversationId)) {
      return;
    }

    const typingRef = collection(db, "conversations", conversationId, "typing_status");

    const unsubscribe = onSnapshot(typingRef, (snapshot) => {
      const now = Date.now();
      const typingUsers: TypingUser[] = [];

      // will add this user chat in typing if met condition
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as DocumentData;
        const userId = docSnap.id;

        // Skip current user and inactive entries
        if (
          userId !== currentUserId && // not need to show the current user typing 
          data.isTyping === true && // check if user is typing 
          data.userName // for track who is typing 
        ) {
          // when last time type
          const lastUpdated = data.lastUpdated?.toMillis?.() || 0;
          // Only include entries updated within last 5 seconds
          if (now - lastUpdated < 5000) {
            typingUsers.push({
              userId,
              userName: data.userName,
              lastUpdated,
            });
          }
        }
      });

      // Update Redux with typing users for this conversation
      dispatch(updateChatTypingUsers({ conversationId, typingUsers }));
    });

    // Store the unsubscribe function . map.set(chat1,unsubscribe()). this make sure that chat 1 is in map now even stop typing in this chat will only stop this and on clean up will only remove this 
    typingListeners.set(conversationId, unsubscribe);

  } catch (err: unknown) {
    const error = err as Error;
    console.error("[listenToTypingForPreview] ERROR:", error);
    return rejectWithValue(error.message ?? "Failed to listen to typing for preview.");
  }
});

/**
 * Stops listening to typing status for a specific conversation.
 * Call this when a chat preview is no longer visible.
 */
export const stopListeningToTypingForPreview = createAsyncThunk<
  void,
  { conversationId: string },
  { rejectValue: string }
>("chats/stopTypingForPreview", async ({ conversationId }, { rejectWithValue }) => {
  try {
    const unsubscribe = typingListeners.get(conversationId); // get the unsubscribe function from the map to stop typing for this chat only
    if (unsubscribe) {
      unsubscribe(); // stop typing for this chat only 
      typingListeners.delete(conversationId); // remove fro map
    }
  } catch (err: unknown) {
    const error = err as Error;
    console.error("[stopListeningToTypingForPreview] ERROR:", error);
    return rejectWithValue(error.message ?? "Failed to stop listening to typing.");
  }
});

// -----------------------------
// SLICE DEFINITION
// -----------------------------
const chatsSlice = createSlice({
  name: "chats",
  initialState,
  reducers: {
    // Reducer used by the onSnapshot listener to update the inbox list
    setPreviews: (state, action: PayloadAction<ChatPreview[]>) => {
      state.previews = action.payload;
      state.error = null;
    },
    // Updates typing users for a specific chat preview
    updateChatTypingUsers: (
      state,
      action: PayloadAction<{ conversationId: string; typingUsers: TypingUser[] }>
    ) => {
      const chat = state.previews.find((c) => c.conversationId === action.payload.conversationId);
      if (chat) {
        chat.typingUsers = action.payload.typingUsers;
      }
    },
    // Cleanup function when leaving the inbox screen
    clearInbox: (state) => {
      state.previews = [];
      if (inboxUnsubscribe) {
        inboxUnsubscribe();
        inboxUnsubscribe = null;
      }
      // Clean up all typing listeners
      typingListeners.forEach((unsubscribe) => unsubscribe());
      typingListeners.clear();
    }
  },
  extraReducers: (builder) => {
    builder
      // Handle loading state for creating a direct conversation
      .addCase(createConversation.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(createConversation.fulfilled, (state) => { state.loading = false; })
      .addCase(createConversation.rejected, (state, action) => { state.loading = false; state.error = action.payload as string; })

      // Handle loading state for creating a group conversation
      .addCase(createGroupConversation.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(createGroupConversation.fulfilled, (state) => { state.loading = false; })
      .addCase(createGroupConversation.rejected, (state, action) => { state.loading = false; state.error = action.payload as string; })

      // Handle loading state for listening to the inbox
      .addCase(listenToInbox.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(listenToInbox.fulfilled, (state) => { state.loading = false; })
      .addCase(listenToInbox.rejected, (state, action) => { state.loading = false; state.error = action.payload as string; });
  },
});

export const { setPreviews, clearInbox, updateChatTypingUsers } = chatsSlice.actions;
export default chatsSlice.reducer;