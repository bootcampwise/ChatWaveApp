
import { Stack } from "expo-router";
import { Provider } from "react-redux";
import { store } from "@/store/store";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth, db } from "@/firebase/firebase";
import { doc, getDoc } from "firebase/firestore";
import { useAppDispatch } from "@/hooks/redux";
import { setUser } from "@/store/slices/authSlice";

export default function RootLayout() {
  return (
    <Provider store={store}>
      <AuthListener />  
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(dashboard)" />
      </Stack>
    </Provider>
  );
}


function AuthListener() {
  const dispatch = useAppDispatch();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const userDoc = await getDoc(doc(db, "users", firebaseUser.uid));
        if (userDoc.exists()) {
          dispatch(setUser({
            uid: firebaseUser.uid,
            ...(userDoc.data() as any)  // ← safe spread
          }));
        } else {
          dispatch(setUser(null));
        }
      } else {
        dispatch(setUser(null));
      }
    });

    return () => unsubscribe();
  }, [dispatch]);

  return null;
}