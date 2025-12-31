import { auth, db } from "@/firebase/firebase";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import {
  AppState,
  AppStateStatus,
  NativeEventSubscription,
} from "react-native";

let appStateSubscription: NativeEventSubscription | null = null;
let isPresenceInitialized = false;
let heartbeatInterval: ReturnType<typeof setInterval> | null = null;

export const initializePresence = () => {
  const currentUser = auth.currentUser;
  if (!currentUser || isPresenceInitialized) return;

  const userPresenceRef = doc(db, "presence", currentUser.uid);

  const setOnline = async () => {
    try {
      await setDoc(
        userPresenceRef,
        {
          isOnline: true,
          lastSeen: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (error) {}
  };

  const setOffline = async () => {
    try {
      await setDoc(
        userPresenceRef,
        {
          isOnline: false,
          lastSeen: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (error) {}
  };

  setOnline();

  heartbeatInterval = setInterval(() => {
    if (AppState.currentState === "active") {
      setOnline();
    }
  }, 30000);

  const handleAppStateChange = (nextAppState: AppStateStatus) => {
    if (nextAppState === "active") {
      setOnline();
    } else if (nextAppState === "background" || nextAppState === "inactive") {
      setOffline();
    }
  };

  appStateSubscription = AppState.addEventListener(
    "change",
    handleAppStateChange
  );
  isPresenceInitialized = true;

  return () => {
    cleanupPresence();
  };
};

export const cleanupPresence = async () => {
  if (heartbeatInterval) {
    clearInterval(heartbeatInterval);
    heartbeatInterval = null;
  }

  if (appStateSubscription) {
    appStateSubscription.remove();
    appStateSubscription = null;
  }

  const currentUser = auth.currentUser;
  if (currentUser) {
    try {
      const userPresenceRef = doc(db, "presence", currentUser.uid);
      await setDoc(
        userPresenceRef,
        {
          isOnline: false,
          lastSeen: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (error) {}
  }

  isPresenceInitialized = false;
};
