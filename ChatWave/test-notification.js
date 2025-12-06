/**
 * Quick test script to send a push notification
 * 
 * Usage: node test-notification.js
 * 
 * Make sure to replace the token with your actual Expo Push Token
 */

const EXPO_PUSH_TOKEN = "ExponentPushToken[wp6w7LI0naaBZEXKvrfYAI]"; // Replace with your token

async function sendTestNotification() {
  try {
    const response = await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Accept-Encoding": "gzip, deflate",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        to: EXPO_PUSH_TOKEN,
        sound: "default",
        title: "Test Notification",
        body: "This is a test notification from ChatWave!",
        data: {
          conversationId: "test123",
          senderId: "test",
        },
        badge: 1,
      }),
    });

    const result = await response.json();
    console.log("✅ Notification sent successfully!");
    console.log("Response:", JSON.stringify(result, null, 2));
    
    if (result.data?.status === "ok") {
      console.log("🎉 Notification was accepted by Expo Push Service");
    } else {
      console.log("⚠️ Notification might have failed:", result.data);
    }
  } catch (error) {
    console.error("❌ Error sending notification:", error);
  }
}

sendTestNotification();

