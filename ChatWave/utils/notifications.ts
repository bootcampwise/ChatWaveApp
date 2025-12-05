import * as Device from "expo-device";
import * as Notification from "expo-notifications";
import { Alert, Platform } from "react-native";
//  save token 
import { auth, db } from "@/firebase/firebase";
import { doc, setDoc } from 'firebase/firestore';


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
      { merge: true } // merge so we don’t overwrite other user data
    );
    console.log("Push token saved for user:", user.uid);
  } catch (error) {
    console.log("Error saving push token:", error);
  }
}
