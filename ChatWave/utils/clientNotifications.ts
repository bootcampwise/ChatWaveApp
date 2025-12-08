/**
 * CLIENT-SIDE NOTIFICATION SENDER
 * 
 * This module handles client-side push notifications when server-side (Firebase Cloud Functions)
 * is not available. Each device listens for new messages and sends notifications to recipients.
 */

import { auth, db } from "@/firebase/firebase";
import { collection, doc, getDoc, onSnapshot, query, where } from "firebase/firestore";

let conversationListeners: (() => void)[] = [];
let messageListeners: Map<string, () => void> = new Map(); // Track individual message listeners per conversation
let isInitialized = false;
let currentUserId: string | null = null; // Track current user to prevent cross-user notifications

/**
 * Send push notification via Expo Push API
 */
async function sendPushNotificationToUser(
  expoPushToken: string,
  title: string,
  body: string,
  data: { conversationId: string; senderId: string }
) {
  try {
    const response = await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Accept-Encoding": "gzip, deflate",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        to: expoPushToken,
        sound: "default",
        title,
        body,
        data,
        badge: 1,
      }),
    });

    const result = await response.json();
    return result;
  } catch (error) {
    // Silent error handling
  }
}

/**
 * Get notification body based on message type
 */
function getNotificationBody(message: any): string {
  const messageType = message.type || "text";
  const text = message.text || "";

  switch (messageType) {
    case "poll":
      return `📊 Poll: ${text}`;
    case "location":
      return "📍 Location shared";
    case "contact":
      const contactName = message.contactData?.name || "Contact";
      return `👤 Contact: ${contactName}`;
    case "image":
      return text || "📷 Image";
    case "video":
      return text || "🎥 Video";
    case "document":
      const docName = message.attachmentName || "Document";
      return `📄 ${docName}`;
    default:
      return text || "You have a new message";
  }
}

/**
 * Setup listener for a single conversation
 */
function setupConversationListener(conversationId: string) {
  const currentUser = auth.currentUser?.uid;
  if (!currentUser) {
    return;
  }

  // Don't setup listener if user has changed
  if (currentUserId && currentUserId !== currentUser) {
    return;
  }

  // If listener already exists for this conversation, don't create another
  if (messageListeners.has(conversationId)) {
    return;
  }

  // Get conversation details
  getDoc(doc(db, "conversations", conversationId))
    .then((conversationDoc) => {
      if (!conversationDoc.exists()) {
        return;
      }

      const conversationData = conversationDoc.data();
      const members = conversationData.members || [];
      const conversationType = conversationData.type || "direct";
      const groupName = conversationData.name || "Group";

      // Verify current user is a member
      if (!members.includes(currentUser)) {
        return;
      }

      // Listen to new messages
      const messagesRef = collection(db, "conversations", conversationId, "messages");
      const processedMessageIds = new Set<string>(); // Track processed messages to prevent duplicates
      const MAX_PROCESSED_IDS = 1000; // Limit to prevent memory leak
      
      const unsubscribe = onSnapshot(
        messagesRef,
        async (snapshot) => {
          // Verify user hasn't changed
          const currentUserCheck = auth.currentUser?.uid;
          if (!currentUserCheck || currentUserCheck !== currentUser) {
            return;
          }

          // Process each new message
          const processPromises = snapshot.docChanges().map(async (change) => {
            if (change.type === "added") {
              const messageId = change.doc.id;
              const messageData = change.doc.data();
              const senderId = messageData.senderId;
              
              // Verify user hasn't changed
              const userCheck = auth.currentUser?.uid;
              if (!userCheck || userCheck !== currentUser) {
                return;
              }
              
              // Skip if we've already processed this message (prevent duplicates)
              if (processedMessageIds.has(messageId)) {
                return;
              }

              // Clean up old processed IDs if set gets too large
              if (processedMessageIds.size >= MAX_PROCESSED_IDS) {
                const firstId = processedMessageIds.values().next().value;
                if (firstId) {
                  processedMessageIds.delete(firstId);
                }
              }
              processedMessageIds.add(messageId);
              
              // CRITICAL FIX: Only send notifications if current user is the sender
              // The sender's device sends notifications to all other members
              // This prevents users from getting notifications for their own messages
              if (senderId !== currentUser) {
                return;
              }

              // Get sender's name
              let senderName = "Someone";
              try {
                const senderDoc = await getDoc(doc(db, "users", senderId));
                if (senderDoc.exists()) {
                  senderName = senderDoc.data()?.userName || "Someone";
                }
              } catch (error) {
                // Silent error handling
              }

              // Get notification title
              const notificationTitle =
                conversationType === "group"
                  ? `${senderName} in ${groupName}`
                  : senderName;

              // Get notification body
              const notificationBody = getNotificationBody(messageData);

              // Get all recipients (all members except the sender/current user)
              const recipients = members.filter((id: string) => id !== currentUser && id);

              // Check if we have recipients
              if (recipients.length === 0) {
                return;
              }

              // Send notification to each recipient
              const notificationPromises = recipients.map(async (userId: string) => {
                if (!userId) return;
                try {
                  // Verify user hasn't changed
                  const userCheck = auth.currentUser?.uid;
                  if (!userCheck || userCheck !== currentUser) {
                    return;
                  }

                  const userDoc = await getDoc(doc(db, "users", userId));
                  if (!userDoc.exists()) {
                    return;
                  }

                  const expoPushToken = userDoc.data()?.expoPushToken;
                  if (!expoPushToken) {
                    // Silent - user hasn't registered for push notifications
                    return;
                  }

                  // Send notification
                  await sendPushNotificationToUser(
                    expoPushToken,
                    notificationTitle,
                    notificationBody,
                    {
                      conversationId,
                      senderId,
                    }
                  );
                } catch (error) {
                  // Silent error handling
                }
              });

              await Promise.all(notificationPromises);
            }
          });

          await Promise.all(processPromises);
        },
        (error) => {
          // Silent error handling
        }
      );

      // Store the unsubscribe function
      messageListeners.set(conversationId, unsubscribe);
    })
    .catch((error) => {
      // Silent error handling
    });
}

/**
 * Initialize client-side notification listeners
 * Call this when user logs in
 */
export function initializeClientNotifications() {
  const currentUser = auth.currentUser?.uid;
  if (!currentUser) {
    return;
  }

  // If already initialized for the same user, skip
  if (isInitialized && currentUserId === currentUser) {
    return;
  }

  // If initialized for a different user, cleanup first
  if (isInitialized && currentUserId !== currentUser) {
    cleanupClientNotifications();
  }

  currentUserId = currentUser;

  // Get all conversations where user is a member
  const conversationsRef = collection(db, "conversations");
  const userConversationsQuery = query(
    conversationsRef,
    where("members", "array-contains", currentUser)
  );

  const unsubscribe = onSnapshot(
    userConversationsQuery,
    (snapshot) => {
      // Verify user hasn't changed
      const userCheck = auth.currentUser?.uid;
      if (!userCheck || userCheck !== currentUser) {
        return;
      }
      
      // Setup listeners for each conversation
      snapshot.docs.forEach((doc) => {
        const conversationId = doc.id;
        setupConversationListener(conversationId);
      });
    },
    (error) => {
      // Silent error handling
    }
  );

  conversationListeners.push(unsubscribe);
  isInitialized = true;
}

/**
 * Cleanup all listeners
 * Call this when user logs out
 */
export function cleanupClientNotifications() {
  // Cleanup conversation listeners
  conversationListeners.forEach((unsubscribe) => {
    try {
      unsubscribe();
    } catch (error) {
      // Silent error handling
    }
  });
  conversationListeners = [];
  
  // Cleanup message listeners
  messageListeners.forEach((unsubscribe) => {
    try {
      unsubscribe();
    } catch (error) {
      // Silent error handling
    }
  });
  messageListeners.clear();
  
  isInitialized = false;
  currentUserId = null;
}

