import * as admin from "firebase-admin";
import { setGlobalOptions } from "firebase-functions";
import * as logger from "firebase-functions/logger";
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import fetch from "node-fetch";

admin.initializeApp();

// Limit maximum concurrent instances to control cost
setGlobalOptions({ maxInstances: 10 });

// Helper function to get notification body based on message type
function getNotificationBody(messageData: any): string {
  const messageType = messageData.type || "text";
  const text = messageData.text || "";

  switch (messageType) {
    case "poll":
      return `📊 Poll: ${text}`;
    case "location":
      return "📍 Location shared";
    case "contact":
      const contactName = messageData.contactData?.name || "Contact";
      return `👤 Contact: ${contactName}`;
    case "image":
      return text || "📷 Image";
    case "video":
      return text || "🎥 Video";
    case "document":
      const docName = messageData.attachmentName || "Document";
      return `📄 ${docName}`;
    default:
      return text || "You have a new message";
  }
}

// Firestore trigger on new message in conversations/{conversationId}/messages/{messageId}
export const sendPushNotification = onDocumentCreated(
  "conversations/{conversationId}/messages/{messageId}",
  async (event) => {
    const messageData = event.data?.data();
    const conversationId = event.params.conversationId;
    const senderId = messageData?.senderId;

    if (!messageData) {
      logger.warn("No message data found");
      return;
    }

    if (!senderId) {
      logger.warn("No senderId in message data");
      return;
    }

    try {
      // 1. Get conversation document to determine type and members
      const conversationDoc = await admin
        .firestore()
        .collection("conversations")
        .doc(conversationId)
        .get();

      if (!conversationDoc.exists) {
        logger.warn("Conversation not found:", conversationId);
        return;
      }

      const conversationData = conversationDoc.data();
      const conversationType = conversationData?.type || "direct";
      const members = conversationData?.members || [];

      if (members.length === 0) {
        logger.warn("No members in conversation:", conversationId);
        return;
      }

      // 2. Get sender's name for notification title
      const senderDoc = await admin
        .firestore()
        .collection("users")
        .doc(senderId)
        .get();

      const senderName = senderDoc.exists
        ? senderDoc.data()?.userName || "Someone"
        : "Someone";

      // 3. Determine recipients (exclude sender)
      const recipients = members.filter(
        (memberId: string) => memberId !== senderId
      );

      if (recipients.length === 0) {
        logger.info("No recipients (only sender in conversation)");
        return;
      }

      // 4. Get notification body based on message type
      const notificationBody = getNotificationBody(messageData);
      const notificationTitle =
        conversationType === "group"
          ? `${senderName} in ${conversationData?.name || "Group"}`
          : senderName;

      // 5. Send notification to each recipient
      const notificationPromises = recipients.map(async (userId: string) => {
        try {
          const userDoc = await admin
            .firestore()
            .collection("users")
            .doc(userId)
            .get();

          if (!userDoc.exists) {
            logger.warn("Recipient user not found:", userId);
            return;
          }

          const token = userDoc.data()?.expoPushToken;
          if (!token) {
            logger.warn("Recipient does not have a push token:", userId);
            return;
          }

          const body = {
            to: token,
            sound: "default",
            title: notificationTitle,
            body: notificationBody,
            data: {
              conversationId,
              senderId,
              messageType: messageData.type || "text",
            },
            badge: 1, // iOS badge count
          };

          const response = await fetch("https://exp.host/--/api/v2/push/send", {
            method: "POST",
            headers: {
              Accept: "application/json",
              "Accept-Encoding": "gzip, deflate",
              "Content-Type": "application/json",
            },
            body: JSON.stringify(body),
          });

          const responseData = await response.json();
          logger.info("Notification sent to:", userId, responseData);

          return { userId, success: true };
        } catch (error) {
          logger.error("Error sending notification to", userId, error);
          return { userId, success: false, error };
        }
      });

      await Promise.all(notificationPromises);
      logger.info(
        `Notifications processed for conversation ${conversationId}, sender: ${senderId}`
      );
    } catch (error) {
      logger.error("Error in sendPushNotification:", error);
    }
  }
);
