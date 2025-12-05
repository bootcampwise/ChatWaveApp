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
      const {status: existingStatus}    = await Notification.getPermissionsAsync();
      let finalStatus = existingStatus;
      if(finalStatus != "granted"){
        const {status} = await Notification.requestPermissionsAsync();
        finalStatus = status
      }
      
    if (finalStatus !== 'granted') {
      Alert.alert('Permission required', 'Enable notifications to receive updates.');
      return;
    }

    token = (await Notification.getExpoPushTokenAsync()).data;
    console.log("token" , token)
    }

    if(Platform.OS === "android"){
            Notification.setNotificationChannelAsync("default",{
                name : "default",
                importance:Notification.AndroidImportance.MAX,
                vibrationPattern: [0, 250, 250, 250],
                lightColor: '#FF231F7C',
            })

    }
    return token    
}



export async function saveTokenToFirestore(token: string) {
  const user = auth.currentUser;
  if (!user) return;

  try {
    await setDoc(
      doc(db, 'users', user.uid),
      { expoPushToken: token },
      { merge: true } // merge so we don't overwrite other user data
    );
    console.log("Push token saved for user:", user.uid);
  } catch (error) {
    console.log("Error saving push token:", error);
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
  const responseSubscription = Notification.addNotificationResponseReceivedListener(
    async (response) => {
      const data = response.notification.request.content.data;
      console.log("Notification tapped:", data);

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
  );

  // Return cleanup function
  return () => {
    foregroundSubscription.remove();
    responseSubscription.remove();
  };
}
