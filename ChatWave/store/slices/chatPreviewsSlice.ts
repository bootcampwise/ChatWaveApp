import { auth, db } from "@/firebase/firebase";
import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  writeBatch
} from "firebase/firestore";


/**
 * Type for a single item in the user's chat list (the inbox).
 * This data comes from the 'chat_previews' subcollection.
 */
export type ChatPreview = {
  conversationId: string;
  lastMessageText: string;
  lastMessageBy: string;
  lastMessageTime: string | null;
  unreadCount: number;
  otherUserId: string;
  // Metadata for display (fetched from users collection)
  otherUserName?: string;
  otherUserPhoto?: string;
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
    
    // a Create the main conversation document
    batch.set(convoRef, {
      members: [currentUserId, targetUserId],
      createdAt: serverTimestamp(),
    });

    // chat_preview for the current  user
    const myPreviewRef = doc(db, "users", currentUserId, "chat_previews", conversationId);
    batch.set(myPreviewRef, {
      conversationId,
      lastMessageText: "Conversation created.",
      lastMessageBy: currentUserId,
      lastMessageTime: serverTimestamp(),
      unreadCount: 0,
      otherUserId: targetUserId,
    }, { merge: true });

    // C. chat_preview for the target user
    const theirPreviewRef = doc(db, "users", targetUserId, "chat_previews", conversationId);
    batch.set(theirPreviewRef, {
      conversationId,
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
 * Establishes a real-time listener to fetch the user's list of chat previews (inbox).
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

    // Clean up any existing listener
    if (inboxUnsubscribe) {
      inboxUnsubscribe();
      inboxUnsubscribe = null;
    }

    const inboxRef = collection(db, "users", currentUser.uid, "chat_previews");
    
    // Sort by last message time descending to show the most recent chat at the top
    const q = query(inboxRef, orderBy("lastMessageTime", "desc"));

    inboxUnsubscribe = onSnapshot(q, async (snapshot) => {
      const list: ChatPreview[] = [];
      
      // Fetch user data for each preview
      const fetchPromises = snapshot.docs.map(async (docSnap) => {
        const data = docSnap.data();
        const otherUserId = data.otherUserId;
        
        // Fetch the other user's profile data from users collection
        let otherUserName = "Unknown User";
        let otherUserPhoto: string | undefined = undefined;
        
        if (otherUserId) {
          try {
            const userDocRef = doc(db, "users", otherUserId);
            const userDocSnap = await getDoc(userDocRef);
            
            if (userDocSnap.exists()) {
              const userData = userDocSnap.data();
              otherUserName = userData.userName || userData.displayName || "Unknown User";
              // Handle empty strings as undefined
              const photoURL = userData.photoURL;
              otherUserPhoto = (photoURL && photoURL.trim() !== '') ? photoURL : undefined;
              
              console.log(`[listenToInbox] User ${otherUserId}: name=${otherUserName}, photo=${otherUserPhoto ? 'exists' : 'missing'}`);
            } else {
              console.log(`[listenToInbox] User document not found for ${otherUserId}`);
            }
          } catch (error) {
            console.error(`[listenToInbox] Failed to fetch user ${otherUserId}:`, error);
          }
        }
        
        return {
          conversationId: docSnap.id,
          lastMessageText: data.lastMessageText,
          lastMessageBy: data.lastMessageBy,
          unreadCount: data.unreadCount || 0,
          otherUserId: data.otherUserId,
          lastMessageTime: data.lastMessageTime?.toDate().toISOString() || null,
          otherUserName,
          otherUserPhoto,
        };
      });
      
      // Wait for all user data to be fetched
      const previews = await Promise.all(fetchPromises);

      // Update Redux state with the latest inbox list including user data
      dispatch(setPreviews(previews));
    });

  } catch (error: any) {
    console.error("[listenToInbox] ERROR:", error);
    return rejectWithValue(error.message ?? "Failed to listen to inbox.");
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
    // Cleanup function when leaving the inbox screen
    clearInbox: (state) => {
      state.previews = [];
      if (inboxUnsubscribe) {
        inboxUnsubscribe();
        inboxUnsubscribe = null;
      }
    }
  },
  extraReducers: (builder) => {
    builder
      // Handle loading state for creating a conversation
      .addCase(createConversation.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(createConversation.fulfilled, (state) => { state.loading = false; })
      .addCase(createConversation.rejected, (state, action) => { state.loading = false; state.error = action.payload as string; })

      // Handle loading state for listening to the inbox
      .addCase(listenToInbox.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(listenToInbox.fulfilled, (state) => { state.loading = false; })
      .addCase(listenToInbox.rejected, (state, action) => { state.loading = false; state.error = action.payload as string; });
  },
});

export const { setPreviews, clearInbox } = chatsSlice.actions;
export default chatsSlice.reducer;