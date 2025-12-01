import { auth, db } from "@/firebase/firebase";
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
    writeBatch,
} from "firebase/firestore";

import { v4 as uuidv4 } from "uuid";

// ====================  TYPES ====================

export type ContactData = {
  name: string;
  phoneNumbers: string[];
  emails: string[];
  imageUri: string | null;
};

export type LocationData = {
  latitude: number;
  longitude: number;
  address?: string;
};

export type Message = {
  id: string;
  senderId: string;
  text: string;
  attachmentUrl: string | null;
  attachmentType?: string | null;
  attachmentName?: string | null;
  createdAt: string | null;
  readBy: string[];
  type: "text" | "image" | "file" | "poll" | "contact" | "location";
  pollId?: string;
  contactData?: ContactData | null;
  locationData?: LocationData | null;
};

export type TypingUser = {
  userId: string;
  userName: string;
  lastUpdated: number;
};

export interface MessageState {
  messages: Message[];
  loading: boolean;
  error: string | null;
  activeConversationId: string | null;
  typingUsers: TypingUser[];
}

const initialState: MessageState = {
  messages: [],
  loading: false,
  error: null,
  activeConversationId: null,
  typingUsers: [],
};

let messagesUnsubscribe: (() => void) | null = null;
let typingUnsubscribe: (() => void) | null = null;

const safeToISOString = (ts: any): string | null => {
  try {
    return ts?.toDate?.()?.toISOString?.() ?? null;
  } catch {
    return null;
  }
};

//  SEND POLL THUNK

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
      options: string[]; // ["Yes", "No", "Maybe"]
    },
    { rejectWithValue }
  ) => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) throw new Error("Login required");

      const userId = currentUser.uid;

      // 1. Generate poll ID
      const pollRef = doc(
        collection(db, "conversations", conversationId, "polls")
      );
      const pollId = pollRef.id;

      // 2. Batch for atomic operation
      const batch = writeBatch(db);

      // A. Create poll document
      batch.set(pollRef, {
        question,
        options: options.reduce((acc, text) => {
          const optionId = uuidv4(); // unique ID for each option
          acc[optionId] = { id: optionId, text, votes: [] as string[] };
          return acc;
        }, {} as Record<string, { id: string; text: string; votes: string[] }>),
        creatorId: userId,
        createdAt: serverTimestamp(),
        totalVotes: 0,
        isActive: true,
      });

      // B. Create message with type: "poll"
      const messageRef = doc(
        collection(db, "conversations", conversationId, "messages")
      );
      batch.set(messageRef, {
        type: "poll" as const,
        pollId,
        text: question,
        senderId: userId,
        createdAt: serverTimestamp(),
        readBy: [userId],
      });

      // C. Update chat previews (same as sendMessage)
      const convoSnap = await getDoc(doc(db, "conversations", conversationId));
      if (!convoSnap.exists()) throw new Error("Conversation not found");
      const convoData = convoSnap.data();
      const conversationType = convoData.type || "direct";
      const members = convoData.members || [];

      // Update chat previews based on conversation type
      if (conversationType === "direct") {
        // DIRECT CHAT: Update 2 previews (sender + receiver)

        // Sender's preview (unreadCount = 0)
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

        // Receiver's preview (unreadCount += 1)
        // Get otherUserId from members array (for direct chats, members should have 2 users)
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
              lastMessageText: question,
              lastMessageBy: userId,
              lastMessageTime: serverTimestamp(),
              unreadCount: increment(1),
            },
            { merge: true }
          );
        }
      } else {
        // GROUP CHAT: Update N previews (all members)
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
              // Sender gets 0, everyone else gets +1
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
    } catch (err: any) {
      console.error("sendPoll error:", err);
      return rejectWithValue(err.message);
    }
  }
);

// ==================== VOTE ON POLL ====================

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
      optionKey: string; // "opt1", "opt2" etc.
    },
    { rejectWithValue }
  ) => {
    try {
      const userId = auth.currentUser?.uid;
      if (!userId) throw new Error("Login required");

      const pollRef = doc(db, "conversations", conversationId, "polls", pollId);

      await runTransaction(db, async (transaction) => {
        // Step 1: Get the poll document
        const pollDoc = await transaction.get(pollRef);
        if (!pollDoc.exists()) {
          throw new Error("Poll not found");
        }

        const pollData = pollDoc.data();


        if (pollData.isActive === false) {
          throw new Error("This poll is closed and no longer accepting votes");
        }

        const options = pollData.options;
        if (!options || !options[optionKey]) {
          throw new Error("Invalid poll option selected");
        }


        let previousOptionKey: string | null = null;
        Object.keys(options).forEach((key) => {
          if (options[key].votes && options[key].votes.includes(userId)) {
            previousOptionKey = key;
          }
        });


        const updates: {
          [key: string]: any;
        } = {};

        if (previousOptionKey === optionKey) {

          updates[`options.${optionKey}.votes`] = arrayRemove(userId);
          updates.totalVotes = increment(-1);
        } else if (previousOptionKey) {

          updates[`options.${previousOptionKey}.votes`] = arrayRemove(userId);
          // Add vote to the new option
          updates[`options.${optionKey}.votes`] = arrayUnion(userId);
          // Note: totalVotes stays the same because we're just moving the vote
        } else {
          // Scenario 3: User is voting for the first time
          updates[`options.${optionKey}.votes`] = arrayUnion(userId);
          updates.totalVotes = increment(1);
        }

        // Step 6: Apply all updates atomically (all or nothing)
        transaction.update(pollRef, updates);
      });
    } catch (err: any) {
      return rejectWithValue(err.message);
    }
  }
);

// ==================== SEND CONTACT THUNK ====================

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

      // Read conversation to determine type and members
      const convoRef = doc(db, "conversations", conversationId);
      const convoSnap = await getDoc(convoRef);
      if (!convoSnap.exists()) throw new Error("Conversation not found");

      const convoData = convoSnap.data();
      const conversationType = convoData.type || "direct";
      const members = convoData.members || [userId, receiverId];

      const batch = writeBatch(db);

      // Create message with type: "contact"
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

      // Update chat previews
      const previewText = `Contact: ${contactData.name}`;
      if (conversationType === "direct") {
        // Sender's preview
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

        // Receiver's preview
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
        // GROUP CHAT: Update all members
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
    } catch (err: any) {
      console.error("sendContact error:", err);
      return rejectWithValue(err.message);
    }
  }
);

// ==================== SEND LOCATION THUNK ====================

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

      // Read conversation to determine type and members
      const convoRef = doc(db, "conversations", conversationId);
      const convoSnap = await getDoc(convoRef);
      if (!convoSnap.exists()) throw new Error("Conversation not found");

      const convoData = convoSnap.data();
      const conversationType = convoData.type || "direct";
      const members = convoData.members || [userId, receiverId];

      const batch = writeBatch(db);

      // Create message with type: "location"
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
      console.log("[sendLocation] Saving location message:", messageData);
      batch.set(messageRef, messageData);

      // Update chat previews
      if (conversationType === "direct") {
        // Sender's preview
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

        // Receiver's preview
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
        // GROUP CHAT: Update all members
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
    } catch (err: any) {
      console.error("sendLocation error:", err);
      return rejectWithValue(err.message);
    }
  }
);

// -----------------------------
// THUNKS
// -----------------------------

/**
 * Sends a new message using a Firestore Write Batch for atomicity.
 * Supports both direct (1-on-1) and group conversations.
 * Updates all relevant chat previews and increments unread counts appropriately.
 */
export const sendMessage = createAsyncThunk(
  "messages/send",
  async (
    {
      conversationId,
      text,
      receiverId, // Optional: For direct chats (backwards compatibility)
      attachment = null,
      attachmentUrl = null,
      attachmentType = null,
      attachmentName = null,
    }: {
      conversationId: string;
      text: string;
      receiverId?: string;
      attachment?: any | null;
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

      // 1. Read conversation to determine type and members
      const convoRef = doc(db, "conversations", conversationId);
      const convoSnap = await getDoc(convoRef);

      if (!convoSnap.exists()) {
        throw new Error("Conversation not found.");
      }

      const convoData = convoSnap.data();
      const conversationType = convoData.type || "direct";
      const members = convoData.members || [currentUserId, receiverId];

      const batch = writeBatch(db);

      // 2. Create Message Document (same for both direct and group)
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
        readBy: [currentUserId], // Sender implicitly reads their own message
      };
      batch.set(messageRef, messageData);

      // 3. Update Chat Previews based on conversation type
      if (conversationType === "direct") {
        // DIRECT CHAT: Update 2 previews (sender + receiver)

        // Sender's preview (unreadCount = 0)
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

        // Receiver's preview (unreadCount += 1)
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
        // GROUP CHAT: Update N previews (all members)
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
              // Sender gets 0, everyone else gets +1
              unreadCount: memberId === currentUserId ? 0 : increment(1),
            },
            { merge: true }
          );
        });
      }

      // 4. Commit the atomic batch operation
      await batch.commit();

      return {
        id: messageRef.id,
        senderId: currentUser.uid,
        text,
        attachmentUrl: null,
        createdAt: new Date().toISOString(),
        readBy: [currentUser.uid],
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

      const messagesRef = collection(
        db,
        "conversations",
        conversationId,
        "messages"
      );
      // Query ordered by creation time to ensure messages appear chronologically
      const q = query(messagesRef, orderBy("createdAt", "desc"));

      messagesUnsubscribe = onSnapshot(q, (snapshot) => {
        const currentUserId = currentUser.uid;
        const list: Message[] = [];

        // 1. Map Firestore documents to Redux Message type
        snapshot.forEach((docSnap) => {
          const d = docSnap.data() as DocumentData;

          // Debug log for location messages
          if (d.type === "location") {
            console.log("[listenToMessages] Location message found:", {
              id: docSnap.id,
              type: d.type,
              locationData: d.locationData,
              text: d.text,
            });
          }

          const message: Message = {
            id: docSnap.id,
            senderId: d.senderId,
            text: d.text ?? "",
            attachmentUrl: d.attachmentUrl ?? null,
            attachmentType: d.attachmentType ?? null,
            attachmentName: d.attachmentName ?? null,
            createdAt: safeToISOString(d.createdAt),
            readBy: (d.readBy as string[]) ?? [],
            type: (d.type as "text" | "image" | "file" | "poll" | "contact" | "location") || "text",
            pollId: d.pollId ?? undefined,
            contactData: d.contactData || null,
            locationData: d.locationData || null,
          };
          list.push(message);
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
          const myPreviewRef = doc(
            db,
            "users",
            currentUserId,
            "chat_previews",
            conversationId
          );
          batch.set(myPreviewRef, { unreadCount: 0 }, { merge: true });

          // C. Commit the batch
          if (updatesNeeded || list.length > 0) {
            batch
              .commit()
              .catch((err) => console.error("Read receipt batch failed:", err));
          }
        }
      });
    } catch (err: any) {
      console.error("[listenToMessages] ERROR:", err);
      return rejectWithValue(err.message ?? "listen failed");
    }
  }
);

/**
 * Listens to typing status updates for the current conversation.
 * Filters out current user and removes stale entries (> 5 seconds old).
 */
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

      // Clean up any existing listener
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

          // Skip current user and inactive/stale entries
          if (
            userId !== currentUserId &&
            data.isTyping === true &&
            data.userName
          ) {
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

        dispatch(setTypingUsers(typingUsers));
      });
    } catch (err: unknown) {
      const error = err as Error;
      console.error("[listenToTypingStatus] ERROR:", error);
      return rejectWithValue(
        error.message ?? "Failed to listen to typing status"
      );
    }
  }
);

/**
 * Updates the current user's typing status (throttled).
 * Call this when user starts/continues typing.
 */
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
      console.error("[updateTypingStatus] ERROR:", error);
      return rejectWithValue(error.message ?? "Failed to update typing status");
    }
  }
);

/**
 * Stops typing status (sets isTyping to false).
 * Call this when user stops typing, sends message, or leaves screen.
 */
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

      // Delete the document to clean up
      await deleteDoc(typingDocRef);
    } catch (err: unknown) {
      const error = err as Error;
      console.error("[stopTyping] ERROR:", error);
      return rejectWithValue(error.message ?? "Failed to stop typing");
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

    /**
     * Updates the list of users currently typing in the active conversation.
     */
    setTypingUsers: (state, action: PayloadAction<TypingUser[]>) => {
      state.typingUsers = action.payload;
    },

    /** * Cleanup function run when leaving a conversation view.
     * Prevents memory leaks and UI glitches.
     */
    clearMessages: (state) => {
      state.messages = [];
      state.activeConversationId = null;
      state.typingUsers = [];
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
      // Handle loading/error states for sendMessage
      .addCase(sendMessage.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(sendMessage.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(sendMessage.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Handle loading/error states for listenToMessages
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

// Exports
export const {
  setMessages,
  clearMessages,
  setActiveConversation,
  setTypingUsers,
} = messagesSlice.actions;
export default messagesSlice.reducer;
