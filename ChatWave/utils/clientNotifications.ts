/**
 * CLIENT-SIDE NOTIFICATION SENDER
 
 */

import { auth, db } from "@/firebase/firebase";
import { collection, doc, getDoc, onSnapshot, query, where } from "firebase/firestore";

let conversationListeners: (() => void)[] = [];
let isInitialized = false;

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
  const currentUserId = auth.currentUser?.uid;
  if (!currentUserId) return;

  // Get conversation details
  getDoc(doc(db, "conversations", conversationId))
    .then((conversationDoc) => {
      if (!conversationDoc.exists()) return;

      const conversationData = conversationDoc.data();
      const members = conversationData.members || [];
      const conversationType = conversationData.type || "direct";
      const groupName = conversationData.name || "Group";

      // Listen to new messages
      // Note: We listen to all messages and filter out current user's messages
      const messagesRef = collection(db, "conversations", conversationId, "messages");
      const processedMessageIds = new Set<string>(); // Track processed messages to prevent duplicates
      
      console.log(`[Client Notifications] Setting up listener for conversation: ${conversationId}`);
      
      const unsubscribe = onSnapshot(messagesRef, async (snapshot) => {
        console.log(`[Client Notifications] Message snapshot received for ${conversationId}, changes: ${snapshot.docChanges().length}`);
        
        snapshot.docChanges().forEach(async (change) => {
          if (change.type === "added") {
            const messageId = change.doc.id;
            const messageData = change.doc.data();
            const senderId = messageData.senderId;
            
            console.log(`[Client Notifications] New message detected: ${messageId} from ${senderId} (current user: ${currentUserId})`);
            
            // Skip if we've already processed this message (prevent duplicates)
            if (processedMessageIds.has(messageId)) {
              console.log(`[Client Notifications] Skipping - already processed message ${messageId}`);
              return;
            }
            processedMessageIds.add(messageId);
            
            // Only send notifications if current user is the sender
            // The sender's device sends notifications to all other members
            if (senderId !== currentUserId) {
              console.log(`[Client Notifications] Skipping - message not from current user, recipient will handle notification`);
              return;
            }
            
            console.log(`[Client Notifications] Current user is sender, sending notifications to recipients`);

            // Get sender's name
            const senderDoc = await getDoc(doc(db, "users", senderId));
            const senderName = senderDoc.exists()
              ? senderDoc.data()?.userName || "Someone"
              : "Someone";

            // Get notification title
            const notificationTitle =
              conversationType === "group"
                ? `${senderName} in ${groupName}`
                : senderName;

            // Get notification body
            const notificationBody = getNotificationBody(messageData);

            // Get all recipients (all members except the sender/current user)
            // Since we only run this when currentUserId === senderId, we exclude the current user
            const recipients = members.filter((id: string) => id !== currentUserId);
            
            console.log(`[Client Notifications] Debug - currentUserId: ${currentUserId}, senderId: ${senderId}, members:`, members, `recipients:`, recipients);

            // Check if we have recipients
            if (recipients.length === 0) {
              console.warn(`[Client Notifications] No recipients found for conversation ${conversationId}`);
              return;
            }

            // Send notification to each recipient
            console.log(`[Client Notifications] New message from ${senderId} in conversation ${conversationId}`);
            console.log(`[Client Notifications] Recipients to notify:`, recipients);
            
            for (const userId of recipients) {
              try {
                const userDoc = await getDoc(doc(db, "users", userId));
                if (!userDoc.exists()) {
                  console.warn(`[Client Notifications] User ${userId} not found`);
                  continue;
                }

                const expoPushToken = userDoc.data()?.expoPushToken;
                if (!expoPushToken) {
                  console.warn(`[Client Notifications] User ${userId} has no push token`);
                  continue;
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
            }
          }
        });
      });

      conversationListeners.push(unsubscribe);
    })
    .catch((error) => {
      console.error("Error setting up conversation listener:", error);
    });
}

/**
 * Initialize client-side notification listeners
 * Call this when user logs in
 */
export function initializeClientNotifications() {
  if (isInitialized) {
    console.log("Client notifications already initialized");
    return;
  }

  const currentUserId = auth.currentUser?.uid;
  if (!currentUserId) {
    console.warn("User not authenticated, cannot initialize client notifications");
    return;
  }

  console.log("Initializing client-side notifications...");

  // Get all conversations where user is a member
  const conversationsRef = collection(db, "conversations");
  const userConversationsQuery = query(
    conversationsRef,
    where("members", "array-contains", currentUserId)
  );

  const unsubscribe = onSnapshot(userConversationsQuery, (snapshot) => {
    // Setup listeners for each conversation
    snapshot.docs.forEach((doc) => {
      const conversationId = doc.id;
      setupConversationListener(conversationId);
    });
  });

  conversationListeners.push(unsubscribe);
  isInitialized = true;
  console.log("Client-side notifications initialized");
}

/**
 * Cleanup all listeners
 * Call this when user logs out
 */
export function cleanupClientNotifications() {
  console.log("Cleaning up client-side notifications...");
  conversationListeners.forEach((unsubscribe) => unsubscribe());
  conversationListeners = [];
  isInitialized = false;
}

