import * as Device from "expo-device";
import * as Notification from "expo-notifications";
import { Alert, Platform } from "react-native";
//  save token 
import { auth, db } from "@/firebase/firebase";
import { router } from "expo-router";
import { doc, getDoc, setDoc } from 'firebase/firestore';


export async function registerForPushNotificationsAsync(){
    let token;
    if(Device.isDevice){
      const {status: existingStatus, canAskAgain} = await Notification.getPermissionsAsync();
      let finalStatus = existingStatus;
      
      console.log(`[Notifications] Current permission status: ${existingStatus}, canAskAgain: ${canAskAgain}`);
      
      // Always request permission if not granted
      if(finalStatus !== "granted"){
        console.log(`[Notifications] Requesting notification permission...`);
        try {
          const {status} = await Notification.requestPermissionsAsync();
          finalStatus = status;
          console.log(`[Notifications] Permission request result: ${status}`);
        } catch (error) {
          console.error(`[Notifications] Error requesting permission:`, error);
        }
        
        if (finalStatus !== "granted") {
          // Permission was denied - show alert
          if (finalStatus === "denied" && !canAskAgain) {
            Alert.alert(
              'Notification Permission Required',
              'Please enable notifications in your device settings to receive messages.',
              [
                { text: 'OK', style: 'default' }
              ]
            );
          } else {
            Alert.alert(
              'Permission required', 
              'Enable notifications to receive updates.'
            );
          }
          console.warn(`[Notifications] Permission not granted: ${finalStatus}`);
          return null;
        }
      } else {
        console.log(`[Notifications] Permission already granted`);
      }
      
    if (finalStatus !== 'granted') {
      console.warn('[Notifications] Notification permission not granted:', finalStatus);
      return null;
    }

    try {
      token = (await Notification.getExpoPushTokenAsync()).data;
      console.log("token" , token)
    } catch (error: any) {
      // Handle FCM initialization error gracefully
      // This error occurs when FCM credentials aren't set up, but Expo Push still works
      if (error?.message?.includes('FirebaseApp') || error?.message?.includes('FCM')) {
        console.warn("FCM initialization warning (can be ignored if using Expo Push):", error.message);
        // Try to get token again after a short delay
        try {
          await new Promise(resolve => setTimeout(resolve, 1000));
          token = (await Notification.getExpoPushTokenAsync()).data;
          console.log("token (retry):" , token)
        } catch (retryError) {
          console.error("Failed to get push token:", retryError);
          return null;
        }
      } else {
        console.error("Error getting push token:", error);
        return null;
      }
    }

    if(Platform.OS === "android"){
      try {
        await Notification.setNotificationChannelAsync("default",{
          name : "default",
          importance:Notification.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#FF231F7C',
        })
      } catch (error) {
        console.warn("Error setting notification channel:", error);
      }
    }
    return token;
    }
    return null;
}



export async function saveTokenToFirestore(token: string) {
  const user = auth.currentUser;
  if (!user) {
    console.warn("[Notifications] No user authenticated, cannot save token");
    return;
  }

  try {
    await setDoc(
      doc(db, 'users', user.uid),
      { expoPushToken: token },
      { merge: true } // merge so we don't overwrite other user data
    );
    console.log("✅ [Notifications] Push token saved successfully for user:", user.uid);
    console.log("   Token:", token);
    
    // Verify it was saved
    const userDoc = await getDoc(doc(db, 'users', user.uid));
    if (userDoc.exists() && userDoc.data()?.expoPushToken === token) {
      console.log("✅ [Notifications] Token verified in Firestore");
    } else {
      console.warn("⚠️ [Notifications] Token may not have been saved correctly");
    }
  } catch (error) {
    console.error("❌ [Notifications] Error saving push token:", error);
  }
}

/**
 * Remove expo push token from Firestore when user logs out
 * This prevents notifications from being sent to the old user's device
 */
export async function removeTokenFromFirestore() {
  const user = auth.currentUser;
  if (!user) {
    console.warn("[Notifications] No user authenticated, cannot remove token");
    return;
  }

  try {
    await setDoc(
      doc(db, 'users', user.uid),
      { expoPushToken: null },
      { merge: true } // merge so we don't overwrite other user data
    );
    console.log("✅ [Notifications] Push token removed successfully for user:", user.uid);
    
    // Verify it was removed
    const userDoc = await getDoc(doc(db, 'users', user.uid));
    if (userDoc.exists() && !userDoc.data()?.expoPushToken) {
      console.log("✅ [Notifications] Token removal verified in Firestore");
    } else {
      console.warn("⚠️ [Notifications] Token may not have been removed correctly");
    }
  } catch (error) {
    console.error("❌ [Notifications] Error removing push token:", error);
  }
}

// Helper function to handle notification navigation
async function handleNotificationNavigation(data: any) {
  // Check if user is authenticated
  if (!auth.currentUser) {
    console.warn("User not authenticated, cannot navigate to conversation");
    return;
  }

  // Navigate to conversation if conversationId is present
  if (data?.conversationId) {
    const conversationId = data.conversationId as string;
    
    try {
      // Fetch conversation details from Firestore
      const conversationDocRef = doc(db, "conversations", conversationId);
      const conversationDoc = await getDoc(conversationDocRef);
      
      if (conversationDoc.exists()) {
        const conversationData = conversationDoc.data();
        const conversationType = conversationData.type || "direct";
        const currentUserId = auth.currentUser.uid;

        if (conversationType === "direct") {
          // For direct chat, get the other user's ID
          const members = conversationData.members || [];
          const otherUserId = members.find((id: string) => id !== currentUserId);
          
          if (otherUserId) {
            // Fetch other user's details
            const otherUserDocRef = doc(db, "users", otherUserId);
            const otherUserDoc = await getDoc(otherUserDocRef);
            const otherUserData = otherUserDoc.exists() ? otherUserDoc.data() : {};
            
            router.push({
              pathname: "/chat/conversation",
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
          // For group chat
          router.push({
            pathname: "/chat/conversation",
            params: {
              conversationId,
              type: "group",
              groupName: (conversationData.name as string) || "Group",
              groupPhoto: (conversationData.photoURL as string) || "",
              memberIds: (conversationData.members || []).join(","),
            },
          });
        }
      } else {
        console.warn("Conversation not found:", conversationId);
      }
    } catch (error) {
      console.error("Error navigating to conversation:", error);
    }
  }
}

// Configure notification behavior
export function configureNotificationHandlers() {
  // Handle notifications received while app is in foreground
  Notification.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });

  // Handle notification received in foreground
  const foregroundSubscription = Notification.addNotificationReceivedListener(
    (notification) => {
      console.log("Notification received in foreground:", notification);
      // You can show a custom in-app notification here if needed
    }
  );

  // Handle notification tap (when user taps on notification)
  // This works for: foreground, background, and when app opens from closed state
  const responseSubscription = Notification.addNotificationResponseReceivedListener(
    async (response) => {
      const data = response.notification.request.content.data;
      console.log("Notification tapped:", data);
      await handleNotificationNavigation(data);
    }
  );

  // Check for initial notification (when app was opened by tapping a notification while closed)
  // This handles the case when app is completely closed and notification opens it
  Notification.getLastNotificationResponseAsync()
    .then((response) => {
      if (response) {
        const data = response.notification.request.content.data;
        console.log("App opened from notification:", data);
        // Small delay to ensure app is fully initialized
        setTimeout(() => {
          handleNotificationNavigation(data);
        }, 1000);
      }
    })
    .catch((error) => {
      console.log("Error getting last notification:", error);
    });

  // Return cleanup function
  return () => {
    foregroundSubscription.remove();
    responseSubscription.remove();
  };
}
