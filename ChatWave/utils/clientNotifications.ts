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
    console.log("Client-side notification sent:", result);
    return result;
  } catch (error) {
    console.error("Error sending client-side notification:", error);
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
    console.warn(`[Client Notifications] No current user, cannot setup listener for ${conversationId}`);
    return;
  }

  // Don't setup listener if user has changed
  if (currentUserId && currentUserId !== currentUser) {
    console.warn(`[Client Notifications] User changed, skipping listener setup for ${conversationId}`);
    return;
  }

  // If listener already exists for this conversation, don't create another
  if (messageListeners.has(conversationId)) {
    console.log(`[Client Notifications] Listener already exists for conversation: ${conversationId}`);
    return;
  }

  // Get conversation details
  getDoc(doc(db, "conversations", conversationId))
    .then((conversationDoc) => {
      if (!conversationDoc.exists()) {
        console.warn(`[Client Notifications] Conversation ${conversationId} does not exist`);
        return;
      }

      const conversationData = conversationDoc.data();
      const members = conversationData.members || [];
      const conversationType = conversationData.type || "direct";
      const groupName = conversationData.name || "Group";

      // Verify current user is a member
      if (!members.includes(currentUser)) {
        console.warn(`[Client Notifications] Current user ${currentUser} is not a member of conversation ${conversationId}`);
        return;
      }

      // Listen to new messages
      const messagesRef = collection(db, "conversations", conversationId, "messages");
      const processedMessageIds = new Set<string>(); // Track processed messages to prevent duplicates
      const MAX_PROCESSED_IDS = 1000; // Limit to prevent memory leak
      
      console.log(`[Client Notifications] Setting up listener for conversation: ${conversationId} (user: ${currentUser})`);
      
      const unsubscribe = onSnapshot(
        messagesRef,
        async (snapshot) => {
          // Verify user hasn't changed
          const currentUserCheck = auth.currentUser?.uid;
          if (!currentUserCheck || currentUserCheck !== currentUser) {
            console.log(`[Client Notifications] User changed during snapshot, ignoring`);
            return;
          }

          console.log(`[Client Notifications] Message snapshot received for ${conversationId}, changes: ${snapshot.docChanges().length}`);
          
          // Process each new message
          const processPromises = snapshot.docChanges().map(async (change) => {
            if (change.type === "added") {
              const messageId = change.doc.id;
              const messageData = change.doc.data();
              const senderId = messageData.senderId;
              
              // Verify user hasn't changed
              const userCheck = auth.currentUser?.uid;
              if (!userCheck || userCheck !== currentUser) {
                console.log(`[Client Notifications] User changed during message processing, ignoring`);
                return;
              }
              
              console.log(`[Client Notifications] New message detected: ${messageId} from ${senderId} (current user: ${currentUser})`);
              
              // Skip if we've already processed this message (prevent duplicates)
              if (processedMessageIds.has(messageId)) {
                console.log(`[Client Notifications] Skipping - already processed message ${messageId}`);
                return;
              }

              // Clean up old processed IDs if set gets too large
              if (processedMessageIds.size >= MAX_PROCESSED_IDS) {
                const firstId = processedMessageIds.values().next().value;
                processedMessageIds.delete(firstId);
              }
              processedMessageIds.add(messageId);
              
              // CRITICAL FIX: Only send notifications if current user is the sender
              // The sender's device sends notifications to all other members
              // This prevents users from getting notifications for their own messages
              if (senderId !== currentUser) {
                console.log(`[Client Notifications] Skipping - message not from current user (sender: ${senderId}, current: ${currentUser})`);
                return;
              }
              
              console.log(`[Client Notifications] Current user is sender, sending notifications to recipients`);

              // Get sender's name
              let senderName = "Someone";
              try {
                const senderDoc = await getDoc(doc(db, "users", senderId));
                if (senderDoc.exists()) {
                  senderName = senderDoc.data()?.userName || "Someone";
                }
              } catch (error) {
                console.error(`[Client Notifications] Error fetching sender name:`, error);
              }

              // Get notification title
              const notificationTitle =
                conversationType === "group"
                  ? `${senderName} in ${groupName}`
                  : senderName;

              // Get notification body
              const notificationBody = getNotificationBody(messageData);

              // Get all recipients (all members except the sender/current user)
              const recipients = members.filter((id: string) => id !== currentUser);
              
              console.log(`[Client Notifications] Debug - currentUser: ${currentUser}, senderId: ${senderId}, members:`, members, `recipients:`, recipients);

              // Check if we have recipients
              if (recipients.length === 0) {
                console.warn(`[Client Notifications] No recipients found for conversation ${conversationId}`);
                return;
              }

              // Send notification to each recipient
              console.log(`[Client Notifications] Sending notifications for message from ${senderId} in conversation ${conversationId}`);
              console.log(`[Client Notifications] Recipients to notify:`, recipients);
              
              const notificationPromises = recipients.map(async (userId: string) => {
                try {
                  // Verify user hasn't changed
                  const userCheck = auth.currentUser?.uid;
                  if (!userCheck || userCheck !== currentUser) {
                    console.log(`[Client Notifications] User changed, stopping notification sending`);
                    return;
                  }

                  const userDoc = await getDoc(doc(db, "users", userId));
                  if (!userDoc.exists()) {
                    console.warn(`[Client Notifications] User ${userId} not found`);
                    return;
                  }

                  const expoPushToken = userDoc.data()?.expoPushToken;
                  if (!expoPushToken) {
                    console.warn(`[Client Notifications] User ${userId} has no push token`);
                    return;
                  }

                  console.log(`[Client Notifications] Sending notification to ${userId} with token: ${expoPushToken.substring(0, 20)}...`);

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
                  
                  console.log(`[Client Notifications] ✅ Notification sent to ${userId}`);
                } catch (error) {
                  console.error(`[Client Notifications] ❌ Error sending notification to ${userId}:`, error);
                }
              });

              await Promise.all(notificationPromises);
            }
          });

          await Promise.all(processPromises);
        },
        (error) => {
          console.error(`[Client Notifications] Error in snapshot listener for ${conversationId}:`, error);
        }
      );

      // Store the unsubscribe function
      messageListeners.set(conversationId, unsubscribe);
      console.log(`[Client Notifications] ✅ Listener setup complete for conversation: ${conversationId}`);
    })
    .catch((error) => {
      console.error(`[Client Notifications] Error setting up conversation listener for ${conversationId}:`, error);
    });
}

/**
 * Initialize client-side notification listeners
 * Call this when user logs in
 */
export function initializeClientNotifications() {
  const currentUser = auth.currentUser?.uid;
  if (!currentUser) {
    console.warn("[Client Notifications] User not authenticated, cannot initialize client notifications");
    return;
  }

  // If already initialized for the same user, skip
  if (isInitialized && currentUserId === currentUser) {
    console.log("[Client Notifications] Already initialized for user:", currentUser);
    return;
  }

  // If initialized for a different user, cleanup first
  if (isInitialized && currentUserId !== currentUser) {
    console.log("[Client Notifications] User changed, cleaning up old listeners");
    cleanupClientNotifications();
  }

  console.log("[Client Notifications] Initializing client-side notifications for user:", currentUser);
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
        console.log("[Client Notifications] User changed, ignoring conversation updates");
        return;
      }

      console.log(`[Client Notifications] Found ${snapshot.docs.length} conversations for user ${currentUser}`);
      
      // Setup listeners for each conversation
      snapshot.docs.forEach((doc) => {
        const conversationId = doc.id;
        setupConversationListener(conversationId);
      });
    },
    (error) => {
      console.error("[Client Notifications] Error in conversations query:", error);
    }
  );

  conversationListeners.push(unsubscribe);
  isInitialized = true;
  console.log("[Client Notifications] ✅ Client-side notifications initialized for user:", currentUser);
}

/**
 * Cleanup all listeners
 * Call this when user logs out
 */
export function cleanupClientNotifications() {
  console.log("[Client Notifications] Cleaning up client-side notifications...");
  
  // Cleanup conversation listeners
  conversationListeners.forEach((unsubscribe) => {
    try {
      unsubscribe();
    } catch (error) {
      console.error("[Client Notifications] Error cleaning up conversation listener:", error);
    }
  });
  conversationListeners = [];
  
  // Cleanup message listeners
  messageListeners.forEach((unsubscribe, conversationId) => {
    try {
      unsubscribe();
      console.log(`[Client Notifications] Cleaned up listener for conversation: ${conversationId}`);
    } catch (error) {
      console.error(`[Client Notifications] Error cleaning up message listener for ${conversationId}:`, error);
    }
  });
  messageListeners.clear();
  
  isInitialized = false;
  currentUserId = null;
  console.log("[Client Notifications] ✅ All listeners cleaned up");
}

