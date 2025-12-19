const EXPO_PUSH_TOKEN = "ExponentPushToken[wp6w7LI0naaBZEXKvrfYAI]";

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
  } catch (error) {
  }
}

sendTestNotification();
