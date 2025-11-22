import { auth, db } from "@/firebase/firebase";
import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import {
  collection,
  doc,
  serverTimestamp,
  query,
  orderBy,
  onSnapshot,
  writeBatch,
  arrayUnion,
  increment,
  DocumentData,
} from "firebase/firestore";

// TYPES & INITIAL STATE

export type Message = {
  id: string;
  senderId: string;
  text: string;
  attachmentUrl: string | null;
  createdAt: string | null;
  readBy: string[];
};

export interface MessageState {
  messages: Message[];
  loading: boolean;
  error: string | null;
  // Tracks the conversation ID currently open in the UI to enable read receipts.
  activeConversationId: string | null; 
}

const initialState: MessageState = {
  messages: [],
  loading: false,
  error: null,
  activeConversationId: null,
};

// Global reference to the live Firestore listener unsubscribe function.
let messagesUnsubscribe: (() => void) | null = null;

// Utility to safely convert Firestore Timestamp to ISO string for Redux state.
const safeToISOString = (ts: any): string | null => {
  try {
    return ts?.toDate?.()?.toISOString?.() ?? null;
  } catch {
    return null;
  }
};

// -----------------------------
// THUNKS
// -----------------------------

/**
 * Sends a new message using a Firestore Write Batch for atomicity.
 * This ensures the message, sender's preview, and receiver's preview are updated simultaneously.
 * The receiver's unread count is updated using 'increment' for safety (offline support).
 */
export const sendMessage = createAsyncThunk(
  "messages/send",
  async (
    {
      conversationId,
      text,
      receiverId, // Critical: ID of the other participant for preview update
      attachment = null,
    }: { conversationId: string; text: string; receiverId: string; attachment?: File | null },
    { rejectWithValue }
  ) => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) throw new Error("Authentication required.");

      const batch = writeBatch(db);

      // 1. Create Message Document
      const messageRef = doc(collection(db, "conversations", conversationId, "messages"));
      const messageData = {
        senderId: currentUser.uid,
        text,
        attachmentUrl: null, 
        createdAt: serverTimestamp(),
        readBy: [currentUser.uid], // Sender implicitly reads their own message
      };
      batch.set(messageRef, messageData);

      // 2. Update Sender's Chat Preview 
      // unreadCount is reset to 0 for the sender.
      const myPreviewRef = doc(db, "users", currentUser.uid, "chat_previews", conversationId);
      batch.set(myPreviewRef, {
        conversationId,
        lastMessageText: text,
        lastMessageBy: currentUser.uid,
        lastMessageTime: serverTimestamp(),
        unreadCount: 0,
        otherUserId: receiverId
      }, { merge: true });

      // 3. Update Receiver's Chat Preview (Their Inbox)
      // unreadCount is atomically incremented by 1. This prevents race conditions.
      const theirPreviewRef = doc(db, "users", receiverId, "chat_previews", conversationId);
      batch.set(theirPreviewRef, {
        conversationId,
        lastMessageText: text,
        lastMessageBy: currentUser.uid,
        lastMessageTime: serverTimestamp(),
        unreadCount: increment(1), 
        otherUserId: currentUser.uid
      }, { merge: true });

      // Commit the atomic batch operation
      await batch.commit();

      return {
        id: messageRef.id,
        senderId: currentUser.uid,
        text,
        attachmentUrl: null,
        createdAt: new Date().toISOString(),
        readBy: [currentUser.uid]
      };
    } catch (err: any) {
      console.error("[sendMessage] ERROR", err);
      return rejectWithValue(err.message ?? "sendMessage failed");
    }
  }
);

/**
 * Establishes a real-time listener for messages in a given conversation.
 * If the conversation is active (open in the UI), it triggers the read receipt logic.
 */
export const listenToMessages = createAsyncThunk(
  "messages/listen",
  async (
    { conversationId }: { conversationId: string },
    { dispatch, getState, rejectWithValue }
  ) => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) throw new Error("Authentication required.");

      // Clean up any existing listener before starting a new one
      if (messagesUnsubscribe) {
        messagesUnsubscribe();
        messagesUnsubscribe = null;
      }

      const messagesRef = collection(db, "conversations", conversationId, "messages");
      // Query ordered by creation time to ensure messages appear chronologically
      const q = query(messagesRef, orderBy("createdAt", "asc"));

      messagesUnsubscribe = onSnapshot(q, (snapshot) => {
        const currentUserId = currentUser.uid;
        const list: Message[] = [];
        
        // 1. Map Firestore documents to Redux Message type
        snapshot.forEach((docSnap) => {
          const d = docSnap.data() as DocumentData;
          list.push({
            id: docSnap.id,
            senderId: d.senderId,
            text: d.text ?? "",
            attachmentUrl: d.attachmentUrl ?? null,
            createdAt: safeToISOString(d.createdAt),
            readBy: (d.readBy as string[]) ?? [],
          });
        });

        // Update local Redux state with latest messages
        dispatch(setMessages(list));

        // 2. Read Receipt and Badge Reset Logic
        // Check if the current user is actively viewing this conversation
        const state = getState() as { messages: MessageState };
        const activeConversationId = state.messages.activeConversationId;

        if (activeConversationId === conversationId) {
          const batch = writeBatch(db);
          let updatesNeeded = false;

          // A. Mark individual messages as read (add current user to readBy array)
          snapshot.docs.forEach((docSnap) => {
            const data = docSnap.data();
            const readBy = (data.readBy as string[]) || [];

            if (!readBy.includes(currentUserId)) {
              batch.update(docSnap.ref, { readBy: arrayUnion(currentUserId) });
              updatesNeeded = true;
            }
          });

          // B. Reset my chat_preview unreadCount to 0
          const myPreviewRef = doc(db, "users", currentUserId, "chat_previews", conversationId);
          batch.set(myPreviewRef, { unreadCount: 0 }, { merge: true });

          // C. Commit the batch
          if (updatesNeeded || list.length > 0) {
             batch.commit().catch(err => console.error("Read receipt batch failed:", err));
          }
        }
      });

    } catch (err: any) {
      console.error("[listenToMessages] ERROR:", err);
      return rejectWithValue(err.message ?? "listen failed");
    }
  }
);

// -----------------------------
// SLICE DEFINITION
// -----------------------------
const messagesSlice = createSlice({
  name: "messages",
  initialState,
  reducers: {
    // Synchronous update of the messages array (used by the onSnapshot listener)
    setMessages: (state, action: PayloadAction<Message[]>) => {
      state.messages = action.payload;
    },

    /** * UI sets this when navigating into a conversation.
     * Crucial for triggering the 'Mark as Read' logic inside onSnapshot.
     */
    setActiveConversation: (state, action: PayloadAction<string | null>) => {
      state.activeConversationId = action.payload;
    },
    
    /** * Cleanup function run when leaving a conversation view.
     * Prevents memory leaks and UI glitches.
     */
    clearMessages: (state) => {
      state.messages = [];
      state.activeConversationId = null;
      if (messagesUnsubscribe) {
        messagesUnsubscribe();
        messagesUnsubscribe = null;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Handle loading/error states for sendMessage
      .addCase(sendMessage.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(sendMessage.fulfilled, (state) => { state.loading = false; })
      .addCase(sendMessage.rejected, (state, action) => { state.loading = false; state.error = action.payload as string; })

      // Handle loading/error states for listenToMessages
      .addCase(listenToMessages.pending, (state) => { state.loading = true; })
      .addCase(listenToMessages.fulfilled, (state) => { state.loading = false; })
      .addCase(listenToMessages.rejected, (state, action) => { state.loading = false; state.error = action.payload as string; });
  },
});

// Exports
export const { setMessages, clearMessages, setActiveConversation } = messagesSlice.actions;
export default messagesSlice.reducer;