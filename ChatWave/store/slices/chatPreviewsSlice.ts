import { auth, db } from "@/firebase/firebase";
import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";

// TYPES 

export type User = {
  photoURL: string;
  userName: string;
};

export type Preview = {
  conversationId: string;
  otherUserName: string;
  otherUserPhoto: string;
  lastMessageText: string;
  lastMessageTime: string | null;
  lastMessageBy: string;
  unreadCount: number;
};

export interface ChatPreviewState {
  previews: Preview[];
  loading: boolean;
  error: string | null;
}

const initialState: ChatPreviewState = {
  previews: [],
  loading: false,
  error: null
};

// Store unsubscribe function outside Redux to avoid serialization issues
let chatPreviewUnsubscribe: (() => void) | null = null;

// Export function to cleanup listener if needed
export const stopListeningToChatPreviews = () => {
  if (chatPreviewUnsubscribe) {
    chatPreviewUnsubscribe();
    chatPreviewUnsubscribe = null;
  }
};

// THUNK

// 1- CREATE CONVERSATION + PREVIEWS FOR BOTH USERS

export const createConversation = createAsyncThunk(
  "chatPreview/createConversation",
  async (otherUserId: string, { rejectWithValue }) => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) throw new Error("User not logged in");

      const currentUserId = currentUser.uid;

      // Generate unique conversationId 
      const conversationId = [currentUserId, otherUserId].sort().join("_");

      // Conversation Document
      const conversationRef = doc(db, "conversations", conversationId);
      const conversationSnap = await getDoc(conversationRef);

      // Create conversation only once
      if (!conversationSnap.exists()) {
        await setDoc(conversationRef, {
          conversationId,
          participants: [currentUserId, otherUserId],
          createdAt: serverTimestamp(),
        });
      }

      // Fetch other user
      const otherUserDoc = await getDoc(doc(db, "users", otherUserId));
      const otherUser = otherUserDoc.data();

      // Create preview for current user
      await setDoc(
        doc(db, "users", currentUserId, "chat_previews", conversationId),
        {
          conversationId,
          otherUserName: otherUser?.userName,
          otherUserPhoto: otherUser?.photoURL,
          lastMessageText: "",
          lastMessageTime: serverTimestamp(),
          lastMessageBy: "",
          unreadCount: 0,
        }
      );

      // Create preview for other user
      await setDoc(
        doc(db, "users", otherUserId, "chat_previews", conversationId),
        {
          conversationId,
          otherUserName: currentUser.displayName,
          otherUserPhoto: currentUser.photoURL,
          lastMessageText: "",
          lastMessageTime: serverTimestamp(),
          lastMessageBy: "",
          unreadCount: 0,
        }
      );

      return conversationId;
    } catch (err: any) {
      return rejectWithValue(err.message);
    }
  }
);

//  LISTEN TO ALL CHAT PREVIEWS (REALTIME)
export const listenToChatPreviews = createAsyncThunk(
  "chatPreview/listen",
  async (_, { dispatch, rejectWithValue }) => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return;

      const userId = currentUser.uid;

      const previewRef = collection(
        db,
        "users",
        userId,
        "chat_previews"
      );

      // REAL-TIME LISTENER
      const unsubscribe = onSnapshot(previewRef, (snapshot) => {
        const data: Preview[] = [];

        snapshot.forEach((docSnap) => {
          const d = docSnap.data();
          data.push({
            conversationId: docSnap.id,
            otherUserName: d.otherUserName,
            otherUserPhoto: d.otherUserPhoto,
            lastMessageText: d.lastMessageText,
             lastMessageTime: d.lastMessageTime?.toDate?.().toISOString() ?? null, 
            lastMessageBy: d.lastMessageBy,
            unreadCount: d.unreadCount,
          });
        });

        // Update Redux directly
        dispatch(setPreviews(data));
      });

      // Store unsubscribe function outside Redux to avoid serialization error
      // Don't return it in the action payload (functions are not serializable)
      chatPreviewUnsubscribe = unsubscribe;
      
      // Return undefined to keep Redux actions serializable
      return undefined;
    } catch (err: any) {
      return rejectWithValue(err.message);
    }
  }
);

// SLICE

const chatPreviewSlice = createSlice({
  name: "chatPreview",
  initialState,
  reducers: {
    setPreviews: (state, action : PayloadAction<Preview[]>) => {
      state.previews = action.payload;
    },
    clearChatPreviews: (state) => {
      state.previews = [];
      // Cleanup listener when clearing previews
      if (chatPreviewUnsubscribe) {
        chatPreviewUnsubscribe();
        chatPreviewUnsubscribe = null;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(createConversation.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createConversation.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(createConversation.fulfilled, (state) => {
        state.loading = false;
      })

      .addCase(listenToChatPreviews.pending, (state) => {
        state.loading = true;
      })
      .addCase(listenToChatPreviews.fulfilled, (state, action) => {
        state.loading = false;
      })
      .addCase(listenToChatPreviews.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});


export const { setPreviews, clearChatPreviews } = chatPreviewSlice.actions;
export default chatPreviewSlice.reducer;
