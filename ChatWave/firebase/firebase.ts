
import AsyncStorage from "@react-native-async-storage/async-storage";
import { initializeApp } from "firebase/app";
import * as firebaseAuth from "firebase/auth";


import { initializeFirestore } from "firebase/firestore";

// Your Firebase config
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

console.log("firebse config" , firebaseConfig)
// Initialize Firebase
const app = initializeApp(firebaseConfig);

// This line fixes the TypeScript error (but still works at runtime)
const getReactNativePersistence = (firebaseAuth as any).getReactNativePersistence;

// Initialize Auth with persistence (user stays logged in)
const auth = firebaseAuth.initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

// const db = getFirestore(app);
const db = initializeFirestore(app ,{
  experimentalAutoDetectLongPolling: true
})
// export const db = getFirestore(a)

export { app, auth, db };

