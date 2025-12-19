import { db } from "@/firebase/firebase";
import { doc, onSnapshot } from "firebase/firestore";
import { useEffect, useState } from "react";

export const useOnlineStatus = (userId: string | undefined): boolean => {
  const [isOnline, setIsOnline] = useState<boolean>(false);

  useEffect(() => {
    if (!userId) {
      setIsOnline(false);
      return;
    }

    const presenceRef = doc(db, "presence", userId);
    const unsubscribe = onSnapshot(presenceRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        setIsOnline(data.isOnline === true);
      } else {
        setIsOnline(false);
      }
    });

    return () => {
      unsubscribe();
    };
  }, [userId]);

  return isOnline;
};
