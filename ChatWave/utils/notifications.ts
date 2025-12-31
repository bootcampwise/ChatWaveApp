import { auth, db } from "@/firebase/firebase";
import * as Device from "expo-device";
import * as Notification from "expo-notifications";
import { router } from "expo-router";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { Alert, Platform } from "react-native";

interface NotificationData {
  conversationId?: string;
  senderId?: string;
  [key: string]: unknown;
}

export async function registerForPushNotificationsAsync() {
  let token;
  if (Device.isDevice) {
    const { status: existingStatus, canAskAgain } =
      await Notification.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (finalStatus !== "granted") {
      try {
        const { status } = await Notification.requestPermissionsAsync();
        finalStatus = status;
      } catch (error) {}

      if (finalStatus !== "granted") {
        if (finalStatus === "denied" && !canAskAgain) {
          Alert.alert(
            "Notification Permission Required",
            "Please enable notifications in your device settings to receive messages.",
            [{ text: "OK", style: "default" }]
          );
        } else {
          Alert.alert(
            "Permission required",
            "Enable notifications to receive updates."
          );
        }
        return null;
      }
    }

    if (finalStatus !== "granted") {
      return null;
    }

    try {
      token = (await Notification.getExpoPushTokenAsync()).data;
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : "";
      if (
        errorMessage?.includes("FirebaseApp") ||
        errorMessage?.includes("FCM")
      ) {
        try {
          await new Promise((resolve) => setTimeout(resolve, 1000));
          token = (await Notification.getExpoPushTokenAsync()).data;
        } catch (retryError) {
          return null;
        }
      } else {
        return null;
      }
    }

    if (Platform.OS === "android") {
      try {
        await Notification.setNotificationChannelAsync("default", {
          name: "default",
          importance: Notification.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: "#FF231F7C",
        });
      } catch (error) {}
    }
    return token;
  }
  return null;
}

export async function saveTokenToFirestore(token: string) {
  const user = auth.currentUser;
  if (!user) {
    return;
  }

  try {
    await setDoc(
      doc(db, "users", user.uid),
      { expoPushToken: token },
      { merge: true }
    );
  } catch (error) {}
}

export async function removeTokenFromFirestore() {
  const user = auth.currentUser;
  if (!user) {
    return;
  }

  try {
    await setDoc(
      doc(db, "users", user.uid),
      { expoPushToken: null },
      { merge: true }
    );
  } catch (error) {}
}

async function handleNotificationNavigation(data: NotificationData) {
  if (!auth.currentUser) {
    return;
  }

  if (data?.conversationId) {
    const conversationId = data.conversationId as string;

    try {
      const conversationDocRef = doc(db, "conversations", conversationId);
      const conversationDoc = await getDoc(conversationDocRef);

      if (conversationDoc.exists()) {
        const conversationData = conversationDoc.data();
        const conversationType = conversationData.type || "direct";
        const currentUserId = auth.currentUser.uid;

        if (conversationType === "direct") {
          const members = conversationData.members || [];
          const otherUserId = members.find(
            (id: string) => id !== currentUserId
          );

          if (otherUserId) {
            const otherUserDocRef = doc(db, "users", otherUserId);
            const otherUserDoc = await getDoc(otherUserDocRef);
            const otherUserData = otherUserDoc.exists()
              ? otherUserDoc.data()
              : {};

            router.push({
              pathname: "/chat/Conversation",
              params: {
                conversationId,
                type: "direct",
                otherUserId: otherUserId,
                otherUserName: (otherUserData.userName as string) || "User",
                otherUserPhoto: (otherUserData.photoURL as string) || "",
              },
            });
          }
        } else {
          router.push({
            pathname: "/chat/Conversation",
            params: {
              conversationId,
              type: "group",
              groupName: (conversationData.name as string) || "Group",
              groupPhoto: (conversationData.photoURL as string) || "",
              memberIds: (conversationData.members || []).join(","),
            },
          });
        }
      }
    } catch (error) {}
  }
}

export function configureNotificationHandlers() {
  Notification.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });

  const foregroundSubscription = Notification.addNotificationReceivedListener(
    (notification) => {}
  );

  const responseSubscription =
    Notification.addNotificationResponseReceivedListener(async (response) => {
      const data = response.notification.request.content.data;
      await handleNotificationNavigation(data);
    });

  Notification.getLastNotificationResponseAsync()
    .then((response) => {
      if (response) {
        const data = response.notification.request.content.data;
        setTimeout(() => {
          handleNotificationNavigation(data);
        }, 1000);
      }
    })
    .catch(() => {});

  return () => {
    foregroundSubscription.remove();
    responseSubscription.remove();
  };
}
