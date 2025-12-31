import { auth, db } from "@/firebase/firebase";
import { ChatPreview, ChatsState, TypingUser } from "@/types";
import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import {
  collection,
  deleteDoc,
  doc,
  DocumentData,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from "firebase/firestore";

const initialState: ChatsState = {
  previews: [],
  loading: false,
  error: null,
};

let inboxUnsubscribe: (() => void) | null = null;

const typingListeners = new Map<string, () => void>();

const getConversationId = (uid1: string, uid2: string): string => {
  return [uid1, uid2].sort().join("_");
};

export const createConversation = createAsyncThunk<
  string,
  { targetUserId: string },
  { rejectValue: string }
>("chats/createConversation", async ({ targetUserId }, { rejectWithValue }) => {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error("Authentication required.");
    const currentUserId = currentUser.uid;

    const conversationId = getConversationId(currentUserId, targetUserId);
    const convoRef = doc(db, "conversations", conversationId);

    const convoSnap = await getDoc(convoRef);
    if (convoSnap.exists()) {
      return conversationId;
    }

    const batch = writeBatch(db);

    batch.set(convoRef, {
      type: "direct",
      members: [currentUserId, targetUserId],
      createdAt: serverTimestamp(),
      createdBy: currentUserId,
    });

    const myPreviewRef = doc(
      db,
      "users",
      currentUserId,
      "chat_previews",
      conversationId
    );
    batch.set(
      myPreviewRef,
      {
        conversationId,
        type: "direct",
        lastMessageText: "Conversation created.",
        lastMessageBy: currentUserId,
        lastMessageTime: serverTimestamp(),
        unreadCount: 0,
        otherUserId: targetUserId,
      },
      { merge: true }
    );

    const theirPreviewRef = doc(
      db,
      "users",
      targetUserId,
      "chat_previews",
      conversationId
    );
    batch.set(
      theirPreviewRef,
      {
        conversationId,
        type: "direct",
        lastMessageText: "Conversation created.",
        lastMessageBy: currentUserId,
        lastMessageTime: serverTimestamp(),
        unreadCount: 0,
        otherUserId: currentUserId,
      },
      { merge: true }
    );

    await batch.commit();

    return conversationId;
  } catch (err: unknown) {
    const errorMessage =
      err instanceof Error ? err.message : "Failed to create conversation.";
    return rejectWithValue(errorMessage);
  }
});

export const createGroupConversation = createAsyncThunk<
  string,
  {
    groupName: string;
    memberIds: string[];
    groupPhoto?: string;
  },
  { rejectValue: string }
>(
  "chats/createGroup",
  async ({ groupName, memberIds, groupPhoto }, { rejectWithValue }) => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) throw new Error("Authentication required.");
      const currentUserId = currentUser.uid;

      const allMembers = memberIds.includes(currentUserId)
        ? memberIds
        : [currentUserId, ...memberIds];

      const conversationId = doc(collection(db, "conversations")).id;
      const convoRef = doc(db, "conversations", conversationId);

      const batch = writeBatch(db);

      batch.set(convoRef, {
        type: "group",
        members: allMembers,
        groupName,
        groupPhoto: groupPhoto || null,
        createdAt: serverTimestamp(),
        createdBy: currentUserId,
        admins: [currentUserId],
      });

      allMembers.forEach((memberId) => {
        const previewRef = doc(
          db,
          "users",
          memberId,
          "chat_previews",
          conversationId
        );
        batch.set(previewRef, {
          conversationId,
          type: "group",
          groupName,
          groupPhoto: groupPhoto || null,
          memberIds: allMembers,
          lastMessageText: ``,
          lastMessageBy: currentUserId,
          lastMessageTime: serverTimestamp(),
          unreadCount: memberId === currentUserId ? 0 : 0,
        });
      });

      await batch.commit();

      return conversationId;
    } catch (err: unknown) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : "Failed to create group conversation.";
      return rejectWithValue(errorMessage);
    }
  }
);

export const listenToInbox = createAsyncThunk<
  void,
  void,
  { rejectValue: string }
>("chats/listenInbox", async (_, { dispatch, rejectWithValue }) => {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error("Authentication required.");

    if (inboxUnsubscribe) {
      inboxUnsubscribe();
      inboxUnsubscribe = null;
    }

    const inboxRef = collection(db, "users", currentUser.uid, "chat_previews");

    const q = query(inboxRef, orderBy("lastMessageTime", "desc"));

    let isFirstSnapshot = true;
    inboxUnsubscribe = onSnapshot(q, async (snapshot) => {
      const fetchPromises = snapshot.docs.map(async (docSnap) => {
        const data = docSnap.data();
        const type = data.type || "direct";

        const basePreview = {
          conversationId: docSnap.id,
          type: type as "direct" | "group",
          lastMessageText: data.lastMessageText || "",
          lastMessageBy: data.lastMessageBy || "",
          lastMessageTime: data.lastMessageTime?.toDate().toISOString() || null,
          unreadCount: data.unreadCount || 0,
          isMuted: data.isMuted || false,
        };

        if (type === "direct") {
          const otherUserId = data.otherUserId;
          let otherUserName = "Unknown User";
          let otherUserPhoto: string | undefined = undefined;
          let otherUserOnline = false;

          if (otherUserId) {
            try {
              const [userDocSnap, presenceDocSnap] = await Promise.all([
                getDoc(doc(db, "users", otherUserId)),
                getDoc(doc(db, "presence", otherUserId)).catch(() => null),
              ]);

              if (userDocSnap.exists()) {
                const userData = userDocSnap.data();
                otherUserName =
                  userData.userName || userData.displayName || "Unknown User";
                const photoURL = userData.photoURL;
                otherUserPhoto =
                  photoURL && photoURL.trim() !== "" ? photoURL : undefined;
              }

              if (presenceDocSnap?.exists()) {
                const presenceData = presenceDocSnap.data();
                otherUserOnline = presenceData.isOnline === true;
              }
            } catch (error) {}
          }

          return {
            ...basePreview,
            otherUserId,
            otherUserName,
            otherUserPhoto,
            otherUserOnline,
          } as ChatPreview;
        } else {
          const groupName = data.groupName || "Unnamed Group";
          const groupPhoto = data.groupPhoto;
          const memberIds = data.memberIds || [];

          return {
            ...basePreview,
            groupName,
            groupPhoto:
              groupPhoto && groupPhoto.trim() !== "" ? groupPhoto : undefined,
            memberIds,
          } as ChatPreview;
        }
      });

      const previews = await Promise.all(fetchPromises);
      dispatch(setPreviews(previews));

      if (isFirstSnapshot) {
        isFirstSnapshot = false;
        dispatch(setLoading(false));
      }
    });
  } catch (error: unknown) {
    const err = error as Error;
    return rejectWithValue(err.message ?? "Failed to listen to inbox.");
  }
});

export const listenToTypingForPreview = createAsyncThunk<
  void,
  { conversationId: string },
  { rejectValue: string }
>(
  "chats/listenTypingForPreview",
  async ({ conversationId }, { dispatch, rejectWithValue }) => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) throw new Error("Authentication required.");
      const currentUserId = currentUser.uid;

      if (typingListeners.has(conversationId)) {
        return;
      }

      const typingRef = collection(
        db,
        "conversations",
        conversationId,
        "typing_status"
      );

      const unsubscribe = onSnapshot(typingRef, (snapshot) => {
        const now = Date.now();
        const typingUsers: TypingUser[] = [];

        snapshot.forEach((docSnap) => {
          const data = docSnap.data() as DocumentData;
          const userId = docSnap.id;

          if (
            userId !== currentUserId &&
            data.isTyping === true &&
            data.userName
          ) {
            const lastUpdatedRaw = data.lastUpdated?.toMillis?.() ?? 0;
            const lastUpdated = Number.isFinite(lastUpdatedRaw)
              ? Number(lastUpdatedRaw)
              : 0;
            if (now - lastUpdated < 5000) {
              typingUsers.push({
                userId,
                userName: data.userName,
                lastUpdated,
              });
            }
          }
        });

        dispatch(updateChatTypingUsers({ conversationId, typingUsers }));
      });

      typingListeners.set(conversationId, unsubscribe);
    } catch (err: unknown) {
      const error = err as Error;
      return rejectWithValue(
        error.message ?? "Failed to listen to typing for preview."
      );
    }
  }
);

export const stopListeningToTypingForPreview = createAsyncThunk<
  void,
  { conversationId: string },
  { rejectValue: string }
>(
  "chats/stopTypingForPreview",
  async ({ conversationId }, { rejectWithValue }) => {
    try {
      const unsubscribe = typingListeners.get(conversationId);
      if (unsubscribe) {
        unsubscribe();
        typingListeners.delete(conversationId);
      }
    } catch (err: unknown) {
      const error = err as Error;
      return rejectWithValue(
        error.message ?? "Failed to stop listening to typing."
      );
    }
  }
);

export const deleteChatPreview = createAsyncThunk<
  void,
  { conversationId: string },
  { rejectValue: string }
>(
  "chats/deleteChatPreview",
  async ({ conversationId }, { rejectWithValue }) => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) throw new Error("Authentication required.");

      const previewRef = doc(
        db,
        "users",
        currentUser.uid,
        "chat_previews",
        conversationId
      );
      await deleteDoc(previewRef);
    } catch (err: unknown) {
      const error = err as Error;
      return rejectWithValue(error.message ?? "Failed to delete chat.");
    }
  }
);

export const toggleChatMute = createAsyncThunk<
  void,
  { conversationId: string; isMuted: boolean },
  { rejectValue: string }
>(
  "chats/toggleMute",
  async ({ conversationId, isMuted }, { rejectWithValue }) => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) throw new Error("Authentication required.");

      const previewRef = doc(
        db,
        "users",
        currentUser.uid,
        "chat_previews",
        conversationId
      );
      await updateDoc(previewRef, {
        isMuted: isMuted,
      });
    } catch (err: unknown) {
      const error = err as Error;
      return rejectWithValue(error.message ?? "Failed to toggle mute.");
    }
  }
);

const chatsSlice = createSlice({
  name: "chats",
  initialState,
  reducers: {
    setPreviews: (state, action: PayloadAction<ChatPreview[]>) => {
      state.previews = action.payload;
      state.error = null;
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },
    updateChatTypingUsers: (
      state,
      action: PayloadAction<{
        conversationId: string;
        typingUsers: TypingUser[];
      }>
    ) => {
      const chat = state.previews.find(
        (c) => c.conversationId === action.payload.conversationId
      );
      if (chat) {
        chat.typingUsers = action.payload.typingUsers;
      }
    },
    clearInbox: (state) => {
      state.previews = [];
      if (inboxUnsubscribe) {
        inboxUnsubscribe();
        inboxUnsubscribe = null;
      }
      typingListeners.forEach((unsubscribe) => unsubscribe());
      typingListeners.clear();
    },
  },
  extraReducers: (builder) => {
    builder

      .addCase(createConversation.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createConversation.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(createConversation.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      .addCase(createGroupConversation.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createGroupConversation.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(createGroupConversation.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      .addCase(listenToInbox.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(listenToInbox.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(listenToInbox.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { setPreviews, clearInbox, updateChatTypingUsers, setLoading } =
  chatsSlice.actions;
export default chatsSlice.reducer;
