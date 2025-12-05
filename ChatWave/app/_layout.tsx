import { auth, db } from "@/firebase/firebase";
import { useAppDispatch } from "@/hooks/redux";
import { setUser } from "@/store/slices/authSlice";
import { store } from "@/store/store";
import {
  configureNotificationHandlers,
  registerForPushNotificationsAsync,
  saveTokenToFirestore,
} from "@/utils/notifications";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import "react-native-get-random-values";
import { Provider } from "react-redux";
import SplashScreen from "./splash";

export default function RootLayout() {
  const [initializing, setInitializing] = useState<boolean>(true);

  // Google configure — safe outside Provider
  useEffect(() => {
    GoogleSignin.configure({
      webClientId: process.env.EXPO_PUBLIC_FIREBASE_WEB_CLIENT_ID,
      offlineAccess: true,
      forceCodeForRefreshToken: true,
      accountName: "",
      hostedDomain: "",
      iosClientId: "",
      scopes: ["profile", "email"],
    });
    // console.log("webClientid", process.env.EXPO_PUBLIC_FIREBASE_WEB_CLIENT_ID);
  }, []);

  // Configure notification handlers on app start
  useEffect(() => {
    const cleanup = configureNotificationHandlers();
    return cleanup;
  }, []);

  return (
    <Provider store={store}>
      <AuthInitializer setInitializing={setInitializing} />
      <StatusBar style="auto" />
      {initializing ? (
        <SplashScreen />
      ) : (
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(dashboard)" />
        </Stack>
      )}
    </Provider>
  );
}



// seperate component inside the provider now redux will work here
function AuthInitializer({
  setInitializing,
}: {
  setInitializing: (v: boolean) => void;
}) {
  const dispatch = useAppDispatch();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const userDoc = await getDoc(doc(db, "users", firebaseUser.uid));
        if (userDoc.exists()) {
          dispatch(setUser({ uid: firebaseUser.uid, ...userDoc.data() }));

          // Register for push notifications after user is authenticated
          async function setupNotifications() {
            const token = await registerForPushNotificationsAsync();
            if (token) {
              await saveTokenToFirestore(token);
            }
          }
          setupNotifications();
        } else {
          dispatch(setUser(null));
        }
      } else {
        dispatch(setUser(null));
      }

      setInitializing(false); //  Splash disappears only after Firebase + Redux ready
    });

    return unsubscribe;
  }, [dispatch, setInitializing]);

  return null;
}
