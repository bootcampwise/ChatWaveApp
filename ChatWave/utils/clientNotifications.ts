import { auth, db } from "@/firebase/firebase";
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  where,
} from "firebase/firestore";

interface ContactData {
  name?: string;
}

interface MessageData {
  type?: string;
  text?: string;
  contactData?: ContactData;
  attachmentName?: string;
  senderId?: string;
  [key: string]: unknown;
}

let conversationListeners: (() => void)[] = [];
let messageListeners: Map<string, () => void> = new Map();
let isInitialized = false;
let currentUserId: string | null = null;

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
  } catch (error) {}
}

function getNotificationBody(message: MessageData): string {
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

function setupConversationListener(conversationId: string) {
  const currentUser = auth.currentUser?.uid;
  if (!currentUser) {
    return;
  }

  if (currentUserId && currentUserId !== currentUser) {
    return;
  }

  if (messageListeners.has(conversationId)) {
    return;
  }

  getDoc(doc(db, "conversations", conversationId))
    .then((conversationDoc) => {
      if (!conversationDoc.exists()) {
        return;
      }

      const conversationData = conversationDoc.data();
      const members = conversationData.members || [];
      const conversationType = conversationData.type || "direct";
      const groupName = conversationData.name || "Group";

      if (!members.includes(currentUser)) {
        return;
      }

      const messagesRef = collection(
        db,
        "conversations",
        conversationId,
        "messages"
      );
      const processedMessageIds = new Set<string>();
      const MAX_PROCESSED_IDS = 1000;

      const unsubscribe = onSnapshot(
        messagesRef,
        async (snapshot) => {
          const currentUserCheck = auth.currentUser?.uid;
          if (!currentUserCheck || currentUserCheck !== currentUser) {
            return;
          }

          const processPromises = snapshot.docChanges().map(async (change) => {
            if (change.type === "added") {
              const messageId = change.doc.id;
              const messageData = change.doc.data();
              const senderId = messageData.senderId;

              const userCheck = auth.currentUser?.uid;
              if (!userCheck || userCheck !== currentUser) {
                return;
              }

              if (processedMessageIds.has(messageId)) {
                return;
              }

              if (processedMessageIds.size >= MAX_PROCESSED_IDS) {
                const firstId = processedMessageIds.values().next().value;
                if (firstId) {
                  processedMessageIds.delete(firstId);
                }
              }
              processedMessageIds.add(messageId);

              if (senderId !== currentUser) {
                return;
              }

              let senderName = "Someone";
              try {
                const senderDoc = await getDoc(doc(db, "users", senderId));
                if (senderDoc.exists()) {
                  senderName = senderDoc.data()?.userName || "Someone";
                }
              } catch (error) {}

              const notificationTitle =
                conversationType === "group"
                  ? `${senderName} in ${groupName}`
                  : senderName;

              const notificationBody = getNotificationBody(messageData);
              const recipients = members.filter(
                (id: string) => id !== currentUser && id
              );

              if (recipients.length === 0) {
                return;
              }

              const notificationPromises = recipients.map(
                async (userId: string) => {
                  if (!userId) return;
                  try {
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
                      return;
                    }

                    await sendPushNotificationToUser(
                      expoPushToken,
                      notificationTitle,
                      notificationBody,
                      {
                        conversationId,
                        senderId,
                      }
                    );
                  } catch (error) {}
                }
              );

              await Promise.all(notificationPromises);
            }
          });

          await Promise.all(processPromises);
        },
        (error) => {}
      );

      messageListeners.set(conversationId, unsubscribe);
    })
    .catch((error) => {});
}

export function initializeClientNotifications() {
  const currentUser = auth.currentUser?.uid;
  if (!currentUser) {
    return;
  }

  if (isInitialized && currentUserId === currentUser) {
    return;
  }

  if (isInitialized && currentUserId !== currentUser) {
    cleanupClientNotifications();
  }

  currentUserId = currentUser;

  const conversationsRef = collection(db, "conversations");
  const userConversationsQuery = query(
    conversationsRef,
    where("members", "array-contains", currentUser)
  );

  const unsubscribe = onSnapshot(
    userConversationsQuery,
    (snapshot) => {
      const userCheck = auth.currentUser?.uid;
      if (!userCheck || userCheck !== currentUser) {
        return;
      }

      snapshot.docs.forEach((doc) => {
        const conversationId = doc.id;
        setupConversationListener(conversationId);
      });
    },
    (error) => {}
  );

  conversationListeners.push(unsubscribe);
  isInitialized = true;
}

export function cleanupClientNotifications() {
  conversationListeners.forEach((unsubscribe) => {
    try {
      unsubscribe();
    } catch (error) {}
  });
  conversationListeners = [];

  messageListeners.forEach((unsubscribe) => {
    try {
      unsubscribe();
    } catch (error) {}
  });
  messageListeners.clear();

  isInitialized = false;
  currentUserId = null;
}
