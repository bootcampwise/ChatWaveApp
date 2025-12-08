import { auth, db } from "@/firebase/firebase";
import { useAppDispatch } from "@/hooks/redux";
import { setUser } from "@/store/slices/authSlice";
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
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import "react-native-get-random-values";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { Provider } from "react-redux";

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [isReady, setIsReady] = useState(false);
  const [fontsLoaded] = useFonts({
    "Caros-Regular": require("../assets/fonts/Caros-Regular.otf"),
    "Caros-Bold": require("../assets/fonts/Caros-Bold.otf"),
    "Caros-Medium": require("../assets/fonts/Caros-Medium.otf"),
  });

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
  }, []);

  // Configure notification handlers on app start
  useEffect(() => {
    const cleanup = configureNotificationHandlers();
    return cleanup;
  }, []);

  if (!fontsLoaded) {
    return null;
  }

  return (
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
  );
}

// seperate component inside the provider now redux will work here
function AuthInitializer({ onReady }: { onReady: () => void }) {
  const dispatch = useAppDispatch();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const userDoc = await getDoc(doc(db, "users", firebaseUser.uid));
        if (userDoc.exists()) {
          dispatch(setUser({ uid: firebaseUser.uid, ...userDoc.data() }));

          async function setupNotifications() {
            if (!firebaseUser) return; // Safety check
            // console.log("[Auth] Setting up notifications for user:", firebaseUser.uid);
            const token = await registerForPushNotificationsAsync();
            if (token) {
              console.log("[Auth] Push token obtained, saving to Firestore");
              await saveTokenToFirestore(token);
            } else {
              console.warn("[Auth] Failed to get push token - permission may be denied");
            }
          }
          // Small delay to ensure user is fully logged in
          setTimeout(() => {
            setupNotifications();
          }, 500);

          initializeClientNotifications();
        } else {
          dispatch(setUser(null));
          cleanupClientNotifications();
        }
      } else {
        dispatch(setUser(null));
        cleanupClientNotifications();
      }

      // Notify that auth check is complete
      onReady();
    });

    return unsubscribe;
  }, [dispatch, onReady]);

  return null;
}
