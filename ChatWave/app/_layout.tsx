import { auth, db } from "@/firebase/firebase";
import { useAppDispatch } from "@/hooks/redux";
import { setUser, toIso } from "@/store/slices/authSlice";
import { store } from "@/store/store";
import {
  cleanupClientNotifications,
  initializeClientNotifications,
} from "@/utils/clientNotifications";
import {
  configureNotificationHandlers,
  registerForPushNotificationsAsync,
  saveTokenToFirestore,
} from "@/utils/notifications";
import { cleanupPresence, initializePresence } from "@/utils/presence";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import "react-native-get-random-values";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { Provider } from "react-redux";


SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [isReady, setIsReady] = useState(false);
  const [fontsLoaded] = useFonts({
    "Caros-Regular": require("../assets/fonts/Caros-Regular.otf"),
    "Caros-Bold": require("../assets/fonts/Caros-Bold.otf"),
    "Caros-Medium": require("../assets/fonts/Caros-Medium.otf"),
  });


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
  }, []);


  useEffect(() => {
    const cleanup = configureNotificationHandlers();
    return cleanup;
  }, []);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Provider store={store}>
        <KeyboardProvider>
          <AuthInitializer onReady={() => {
            setIsReady(true);
            SplashScreen.hideAsync();
          }} />
          <StatusBar style="auto" />
          {isReady && (
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="index" />
              <Stack.Screen name="(auth)" />
              <Stack.Screen name="(dashboard)" />
            </Stack>
          )}
        </KeyboardProvider>
      </Provider>
    </GestureHandlerRootView>
  );
}


function AuthInitializer({ onReady }: { onReady: () => void }) {
  const dispatch = useAppDispatch();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const userDoc = await getDoc(doc(db, "users", firebaseUser.uid));
        if (userDoc.exists()) {
          const userData = userDoc.data();
          const normalizedData = {
            ...userData,
            uid: firebaseUser.uid,
            createdAt: toIso(userData.createdAt),
            updatedAt: toIso(userData.updatedAt),
          };
          dispatch(setUser(normalizedData));

          async function setupNotifications() {
            if (!firebaseUser) return;
            const token = await registerForPushNotificationsAsync();
            if (token) {
              await saveTokenToFirestore(token);
            } else {
            }
          }

          setTimeout(() => {
            setupNotifications();
          }, 500);

          initializeClientNotifications();
          initializePresence();
        } else {
          dispatch(setUser(null));
          cleanupClientNotifications();
          cleanupPresence();
        }
      } else {
        dispatch(setUser(null));
        cleanupClientNotifications();
        cleanupPresence();
      }


      onReady();
    });

    return unsubscribe;
  }, [dispatch, onReady]);

  return null;
}
