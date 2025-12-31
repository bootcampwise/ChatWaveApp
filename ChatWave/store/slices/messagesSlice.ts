import { auth, db } from "@/firebase/firebase";
import {
  ContactData,
  LocationData,
  Message,
  MessageState,
  TypingUser,
} from "@/types";
import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  DocumentData,
  getDoc,
  increment,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { v4 as uuidv4 } from "uuid";

const initialState: MessageState = {
  messages: [],
  loading: false,
  error: null,
  activeConversationId: null,
  typingUsers: [],
};

let messagesUnsubscribe: (() => void) | null = null;
let typingUnsubscribe: (() => void) | null = null;
const unreadCountResetConversations = new Set<string>();

const safeToISOString = (ts: unknown): string | null => {
  try {
    if (
      ts &&
      typeof ts === "object" &&
      "toDate" in ts &&
      typeof (ts as { toDate: () => Date }).toDate === "function"
    ) {
      return (ts as { toDate: () => Date }).toDate().toISOString();
    }
    return null;
  } catch {
    return null;
  }
};

export const sendPoll = createAsyncThunk(
  "messages/sendPoll",
  async (
    {
      conversationId,
      question,
      options,
    }: {
      conversationId: string;
      question: string;
      options: string[];
    },
    { rejectWithValue }
  ) => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) throw new Error("Login required");

      const userId = currentUser.uid;

      const pollRef = doc(
        collection(db, "conversations", conversationId, "polls")
      );
      const pollId = pollRef.id;

      const batch = writeBatch(db);

      const optionEntries: Record<
        string,
        { id: string; text: string; votes: string[] }
      > = {};

      const optionOrder: string[] = [];

      options.forEach((text) => {
        const optionId = uuidv4();

        optionEntries[optionId] = {
          id: optionId,
          text,
          votes: [],
        };

        optionOrder.push(optionId);
      });

      batch.set(pollRef, {
        question,
        options: optionEntries,
        optionOrder,
        creatorId: userId,
        createdAt: serverTimestamp(),
        totalVotes: 0,
        isActive: true,
      });

      const messageRef = doc(
        collection(db, "conversations", conversationId, "messages")
      );

      batch.set(messageRef, {
        type: "poll",
        pollId,
        text: question,
        senderId: userId,
        createdAt: serverTimestamp(),
        readBy: [userId],
      });

      const convoSnap = await getDoc(doc(db, "conversations", conversationId));
      if (!convoSnap.exists()) throw new Error("Conversation not found");

      const convoData = convoSnap.data();
      const conversationType = convoData.type || "direct";
      const members = convoData.members || [];

      if (conversationType === "direct") {
        const myPreviewRef = doc(
          db,
          "users",
          userId,
          "chat_previews",
          conversationId
        );
        batch.set(
          myPreviewRef,
          {
            lastMessageText: question,
            lastMessageBy: userId,
            lastMessageTime: serverTimestamp(),
            unreadCount: 0,
          },
          { merge: true }
        );

        const otherUserId = members.find((id: string) => id !== userId);

        if (otherUserId) {
          const theirPreviewRef = doc(
            db,
            "users",
            otherUserId,
            "chat_previews",
            conversationId
          );
          batch.set(
            theirPreviewRef,
            {
              lastMessageText: question,
              lastMessageBy: userId,
              lastMessageTime: serverTimestamp(),
              unreadCount: increment(1),
            },
            { merge: true }
          );
        }
      } else {
        members.forEach((memberId: string) => {
          const previewRef = doc(
            db,
            "users",
            memberId,
            "chat_previews",
            conversationId
          );

          batch.set(
            previewRef,
            {
              lastMessageText: question,
              lastMessageBy: userId,
              lastMessageTime: serverTimestamp(),
              unreadCount: memberId === userId ? 0 : increment(1),
            },
            { merge: true }
          );
        });
      }
      await batch.commit();

      return {
        id: messageRef.id,
        type: "poll",
        pollId,
        text: question,
        senderId: userId,
        createdAt: new Date().toISOString(),
        readBy: [userId],
      };
    } catch (err: unknown) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to create poll";
      return rejectWithValue(errorMessage);
    }
  }
);

export const voteOnPoll = createAsyncThunk(
  "messages/voteOnPoll",
  async (
    {
      conversationId,
      pollId,
      optionKey,
    }: {
      conversationId: string;
      pollId: string;
      optionKey: string;
    },
    { rejectWithValue }
  ) => {
    try {
      const userId = auth.currentUser?.uid;
      if (!userId) throw new Error("Login required");

      const pollRef = doc(db, "conversations", conversationId, "polls", pollId);

      await runTransaction(db, async (transaction) => {
        const pollDoc = await transaction.get(pollRef);
        if (!pollDoc.exists()) {
          throw new Error("Poll not found");
        }

        const pollData = pollDoc.data();

        if (pollData.isActive === false) {
          throw new Error("This poll is closed and no longer accepting votes");
        }

        const options = pollData.options;
        if (!options || typeof options !== "object") {
          throw new Error("Poll options not found");
        }
        if (!options[optionKey] || !options[optionKey].text) {
          throw new Error("Invalid poll option selected");
        }

        let previousOptionKey: string | null = null;
        for (const key of Object.keys(options)) {
          const option = options[key];
          if (
            option &&
            Array.isArray(option.votes) &&
            option.votes.includes(userId)
          ) {
            previousOptionKey = key;
            break;
          }
        }

        const updates: {
          [key: string]:
            | ReturnType<typeof arrayRemove>
            | ReturnType<typeof arrayUnion>
            | ReturnType<typeof increment>;
        } = {};

        if (previousOptionKey === optionKey) {
          updates[`options.${optionKey}.votes`] = arrayRemove(userId);
          updates.totalVotes = increment(-1);
        } else if (previousOptionKey) {
          updates[`options.${previousOptionKey}.votes`] = arrayRemove(userId);
          updates[`options.${optionKey}.votes`] = arrayUnion(userId);
        } else {
          updates[`options.${optionKey}.votes`] = arrayUnion(userId);
          updates.totalVotes = increment(1);
        }

        transaction.update(pollRef, updates);
      });
    } catch (err: unknown) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to vote on poll";
      return rejectWithValue(errorMessage);
    }
  }
);

export const sendContact = createAsyncThunk(
  "messages/sendContact",
  async (
    {
      conversationId,
      contactData,
      receiverId,
    }: {
      conversationId: string;
      contactData: ContactData;
      receiverId?: string;
    },
    { rejectWithValue }
  ) => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) throw new Error("Login required");
      const userId = currentUser.uid;

      const convoRef = doc(db, "conversations", conversationId);
      const convoSnap = await getDoc(convoRef);
      if (!convoSnap.exists()) throw new Error("Conversation not found");

      const convoData = convoSnap.data();
      const conversationType = convoData.type || "direct";
      const members = convoData.members || [userId, receiverId];

      const batch = writeBatch(db);

      const messageRef = doc(
        collection(db, "conversations", conversationId, "messages")
      );
      batch.set(messageRef, {
        type: "contact" as const,
        contactData,
        text: `Contact: ${contactData.name}`,
        senderId: userId,
        createdAt: serverTimestamp(),
        readBy: [userId],
        attachmentUrl: null,
        attachmentType: null,
        attachmentName: null,
      });

      const previewText = `Contact: ${contactData.name}`;
      if (conversationType === "direct") {
        const myPreviewRef = doc(
          db,
          "users",
          userId,
          "chat_previews",
          conversationId
        );
        batch.set(
          myPreviewRef,
          {
            lastMessageText: previewText,
            lastMessageBy: userId,
            lastMessageTime: serverTimestamp(),
            unreadCount: 0,
          },
          { merge: true }
        );

        const otherUserId = members.find(
          (memberId: string) => memberId !== userId
        );
        if (otherUserId) {
          const theirPreviewRef = doc(
            db,
            "users",
            otherUserId,
            "chat_previews",
            conversationId
          );
          batch.set(
            theirPreviewRef,
            {
              lastMessageText: previewText,
              lastMessageBy: userId,
              lastMessageTime: serverTimestamp(),
              unreadCount: increment(1),
            },
            { merge: true }
          );
        }
      } else {
        members.forEach((memberId: string) => {
          const previewRef = doc(
            db,
            "users",
            memberId,
            "chat_previews",
            conversationId
          );
          batch.set(
            previewRef,
            {
              lastMessageText: previewText,
              lastMessageBy: userId,
              lastMessageTime: serverTimestamp(),
              unreadCount: memberId === userId ? 0 : increment(1),
            },
            { merge: true }
          );
        });
      }

      await batch.commit();

      return {
        id: messageRef.id,
        type: "contact",
        contactData,
        text: previewText,
        senderId: userId,
        createdAt: new Date().toISOString(),
        readBy: [userId],
      };
    } catch (err: unknown) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to send contact";
      return rejectWithValue(errorMessage);
    }
  }
);

export const sendLocation = createAsyncThunk(
  "messages/sendLocation",
  async (
    {
      conversationId,
      locationData,
      receiverId,
    }: {
      conversationId: string;
      locationData: LocationData;
      receiverId?: string;
    },
    { rejectWithValue }
  ) => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) throw new Error("Login required");
      const userId = currentUser.uid;

      const convoRef = doc(db, "conversations", conversationId);
      const convoSnap = await getDoc(convoRef);
      if (!convoSnap.exists()) throw new Error("Conversation not found");

      const convoData = convoSnap.data();
      const conversationType = convoData.type || "direct";
      const members = convoData.members || [userId, receiverId];

      const batch = writeBatch(db);

      const messageRef = doc(
        collection(db, "conversations", conversationId, "messages")
      );
      const previewText = locationData.address || "📍 Location shared";
      const messageData = {
        type: "location" as const,
        locationData,
        text: previewText,
        senderId: userId,
        createdAt: serverTimestamp(),
        readBy: [userId],
        attachmentUrl: null,
        attachmentType: null,
        attachmentName: null,
      };
      batch.set(messageRef, messageData);

      if (conversationType === "direct") {
        const myPreviewRef = doc(
          db,
          "users",
          userId,
          "chat_previews",
          conversationId
        );
        batch.set(
          myPreviewRef,
          {
            lastMessageText: previewText,
            lastMessageBy: userId,
            lastMessageTime: serverTimestamp(),
            unreadCount: 0,
          },
          { merge: true }
        );

        const otherUserId = members.find(
          (memberId: string) => memberId !== userId
        );
        if (otherUserId) {
          const theirPreviewRef = doc(
            db,
            "users",
            otherUserId,
            "chat_previews",
            conversationId
          );
          batch.set(
            theirPreviewRef,
            {
              lastMessageText: previewText,
              lastMessageBy: userId,
              lastMessageTime: serverTimestamp(),
              unreadCount: increment(1),
            },
            { merge: true }
          );
        }
      } else {
        members.forEach((memberId: string) => {
          const previewRef = doc(
            db,
            "users",
            memberId,
            "chat_previews",
            conversationId
          );
          batch.set(
            previewRef,
            {
              lastMessageText: previewText,
              lastMessageBy: userId,
              lastMessageTime: serverTimestamp(),
              unreadCount: memberId === userId ? 0 : increment(1),
            },
            { merge: true }
          );
        });
      }

      await batch.commit();

      return {
        id: messageRef.id,
        type: "location",
        locationData,
        text: previewText,
        senderId: userId,
        createdAt: new Date().toISOString(),
        readBy: [userId],
      };
    } catch (err: unknown) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to send location";
      return rejectWithValue(errorMessage);
    }
  }
);

export const sendMessage = createAsyncThunk(
  "messages/send",
  async (
    {
      conversationId,
      text,
      receiverId,
      attachment = null,
      attachmentUrl = null,
      attachmentType = null,
      attachmentName = null,
    }: {
      conversationId: string;
      text: string;
      receiverId?: string;
      attachment?: {
        uri: string;
        type: "image" | "video" | "document";
        name?: string;
      } | null;
      attachmentUrl?: string | null;
      attachmentType?: string | null;
      attachmentName?: string | null;
    },
    { rejectWithValue }
  ) => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) throw new Error("Authentication required.");
      const currentUserId = currentUser.uid;

      const convoRef = doc(db, "conversations", conversationId);
      const convoSnap = await getDoc(convoRef);

      if (!convoSnap.exists()) {
        throw new Error("Conversation not found.");
      }

      const convoData = convoSnap.data();
      const conversationType = convoData.type || "direct";
      const members = convoData.members || [currentUserId, receiverId];

      const batch = writeBatch(db);

      const messageRef = doc(
        collection(db, "conversations", conversationId, "messages")
      );
      const messageData = {
        senderId: currentUserId,
        text,
        attachmentUrl: attachmentUrl || null,
        attachmentType: attachmentType || null,
        attachmentName: attachmentName || null,
        createdAt: serverTimestamp(),
        readBy: [currentUserId],
      };
      batch.set(messageRef, messageData);

      if (conversationType === "direct") {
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
            lastMessageText: text,
            lastMessageBy: currentUserId,
            lastMessageTime: serverTimestamp(),
            unreadCount: 0,
            otherUserId: receiverId,
          },
          { merge: true }
        );

        if (receiverId) {
          const theirPreviewRef = doc(
            db,
            "users",
            receiverId,
            "chat_previews",
            conversationId
          );
          batch.set(
            theirPreviewRef,
            {
              conversationId,
              lastMessageText: text,
              lastMessageBy: currentUserId,
              lastMessageTime: serverTimestamp(),
              unreadCount: increment(1),
              otherUserId: currentUserId,
            },
            { merge: true }
          );
        }
      } else {
        members.forEach((memberId: string) => {
          const previewRef = doc(
            db,
            "users",
            memberId,
            "chat_previews",
            conversationId
          );
          batch.set(
            previewRef,
            {
              lastMessageText: text,
              lastMessageBy: currentUserId,
              lastMessageTime: serverTimestamp(),

              unreadCount: memberId === currentUserId ? 0 : increment(1),
            },
            { merge: true }
          );
        });
      }

      await batch.commit();

      return {
        id: messageRef.id,
        senderId: currentUser.uid,
        text,
        attachmentUrl: null,
        createdAt: new Date().toISOString(),
        readBy: [currentUser.uid],
      };
    } catch (err: unknown) {
      const errorMessage =
        err instanceof Error ? err.message : "sendMessage failed";
      return rejectWithValue(errorMessage);
    }
  }
);

export const listenToMessages = createAsyncThunk(
  "messages/listen",
  async (
    { conversationId }: { conversationId: string },
    { dispatch, getState, rejectWithValue }
  ) => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) throw new Error("Authentication required.");

      if (messagesUnsubscribe) {
        messagesUnsubscribe();
        messagesUnsubscribe = null;
      }

      dispatch(setMessages([]));

      const messagesRef = collection(
        db,
        "conversations",
        conversationId,
        "messages"
      );

      const q = query(messagesRef, orderBy("createdAt", "desc"));
      messagesUnsubscribe = onSnapshot(q, (snapshot) => {
        const state = getState() as { messages: MessageState };
        const activeConversationId = state.messages.activeConversationId;

        if (activeConversationId !== conversationId) {
          return;
        }

        const currentUserId = currentUser.uid;
        const list: Message[] = [];

        snapshot.forEach((docSnap) => {
          const d = docSnap.data() as DocumentData;

          const message: Message = {
            id: docSnap.id,
            senderId: d.senderId,
            text: d.text ?? "",
            attachmentUrl: d.attachmentUrl ?? null,
            attachmentType: d.attachmentType ?? null,
            attachmentName: d.attachmentName ?? null,
            createdAt: safeToISOString(d.createdAt),
            readBy: (d.readBy as string[]) ?? [],
            type:
              (d.type as
                | "text"
                | "image"
                | "file"
                | "poll"
                | "contact"
                | "location") || "text",
            pollId: d.pollId ?? undefined,
            contactData: d.contactData || null,
            locationData: d.locationData || null,
          };
          list.push(message);
        });

        dispatch(setMessages(list));

        if (activeConversationId === conversationId) {
          const batch = writeBatch(db);
          let updatesNeeded = false;

          snapshot.docs.forEach((docSnap) => {
            const data = docSnap.data();
            const readBy = (data.readBy as string[]) || [];

            if (!readBy.includes(currentUserId)) {
              batch.update(docSnap.ref, { readBy: arrayUnion(currentUserId) });
              updatesNeeded = true;
            }
          });

          if (!unreadCountResetConversations.has(conversationId)) {
            unreadCountResetConversations.add(conversationId);
            const myPreviewRef = doc(
              db,
              "users",
              currentUserId,
              "chat_previews",
              conversationId
            );
            updateDoc(myPreviewRef, { unreadCount: 0 }).catch(() => {});
          }

          if (updatesNeeded) {
            batch.commit().catch(() => {});
          }
        }
      });
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : "listen failed";
      return rejectWithValue(errorMessage);
    }
  }
);

export const listenToTypingStatus = createAsyncThunk(
  "messages/listenTyping",
  async (
    { conversationId }: { conversationId: string },
    { dispatch, rejectWithValue }
  ) => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) throw new Error("Authentication required.");
      const currentUserId = currentUser.uid;

      if (typingUnsubscribe) {
        typingUnsubscribe();
        typingUnsubscribe = null;
      }

      const typingRef = collection(
        db,
        "conversations",
        conversationId,
        "typing_status"
      );

      typingUnsubscribe = onSnapshot(typingRef, (snapshot) => {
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

        dispatch(setTypingUsers(typingUsers));
      });
    } catch (err: unknown) {
      const error = err as Error;
      return rejectWithValue(
        error.message ?? "Failed to listen to typing status"
      );
    }
  }
);

export const updateTypingStatus = createAsyncThunk(
  "messages/updateTyping",
  async (
    { conversationId, isTyping }: { conversationId: string; isTyping: boolean },
    { rejectWithValue }
  ) => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) throw new Error("Authentication required.");

      const typingDocRef = doc(
        db,
        "conversations",
        conversationId,
        "typing_status",
        currentUser.uid
      );

      await setDoc(typingDocRef, {
        isTyping,
        userName: currentUser.displayName || "User",
        lastUpdated: serverTimestamp(),
      });
    } catch (err: unknown) {
      const error = err as Error;
      return rejectWithValue(error.message ?? "Failed to update typing status");
    }
  }
);

export const stopTyping = createAsyncThunk(
  "messages/stopTyping",
  async (
    { conversationId }: { conversationId: string },
    { rejectWithValue }
  ) => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) throw new Error("Authentication required.");

      const typingDocRef = doc(
        db,
        "conversations",
        conversationId,
        "typing_status",
        currentUser.uid
      );

      await deleteDoc(typingDocRef);
    } catch (err: unknown) {
      const error = err as Error;
      return rejectWithValue(error.message ?? "Failed to stop typing");
    }
  }
);

const messagesSlice = createSlice({
  name: "messages",
  initialState,
  reducers: {
    setMessages: (state, action: PayloadAction<Message[]>) => {
      state.messages = action.payload;
    },

    setActiveConversation: (state, action: PayloadAction<string | null>) => {
      state.activeConversationId = action.payload;
    },

    setTypingUsers: (state, action: PayloadAction<TypingUser[]>) => {
      state.typingUsers = action.payload;
    },

    clearMessages: (state) => {
      state.messages = [];
      const previousConversationId = state.activeConversationId;
      state.activeConversationId = null;
      state.typingUsers = [];
      if (previousConversationId) {
        unreadCountResetConversations.delete(previousConversationId);
      }
      if (messagesUnsubscribe) {
        messagesUnsubscribe();
        messagesUnsubscribe = null;
      }
      if (typingUnsubscribe) {
        typingUnsubscribe();
        typingUnsubscribe = null;
      }
    },
  },
  extraReducers: (builder) => {
    builder

      .addCase(sendMessage.pending, (state, action) => {
        state.loading = true;
        state.error = null;
        const {
          conversationId,
          text,
          attachmentUrl,
          attachmentType,
          attachmentName,
        } = action.meta.arg;
        const currentUserId = auth.currentUser?.uid;
        if (currentUserId && state.activeConversationId === conversationId) {
          const optimisticMessage: Message = {
            id: `temp-${Date.now()}`,
            senderId: currentUserId,
            text: text || "",
            attachmentUrl: attachmentUrl || null,
            attachmentType: attachmentType || null,
            attachmentName: attachmentName || null,
            createdAt: new Date().toISOString(),
            readBy: [currentUserId],
            type: "text",
          };
          state.messages = [optimisticMessage, ...state.messages];
        }
      })
      .addCase(sendMessage.fulfilled, (state, action) => {
        state.loading = false;
        if (action.payload) {
          state.messages = state.messages.filter(
            (msg) => !msg.id.startsWith("temp-")
          );
        }
      })
      .addCase(sendMessage.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
        state.messages = state.messages.filter(
          (msg) => !msg.id.startsWith("temp-")
        );
      })

      .addCase(listenToMessages.pending, (state) => {
        state.loading = true;
      })
      .addCase(listenToMessages.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(listenToMessages.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const {
  setMessages,
  clearMessages,
  setActiveConversation,
  setTypingUsers,
} = messagesSlice.actions;
export default messagesSlice.reducer;
