import { useAppSelector } from "@/hooks/redux";
import { ContactUser } from "@/types";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { BackHandler } from "react-native";

export const useSearchContact = (onClose: () => void) => {
  const { list } = useAppSelector((state) => state.contacts);
  const [searchText, setSearchText] = useState("");
  const router = useRouter();

  const [isNavigating, setIsNavigating] = useState(false);
  const isNavigatingRef = useRef<boolean>(false);
  const navigatingUserIdRef = useRef<string | null>(null);
  const navigationTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        onClose();
        return true;
      }
    );

    return () => {
      backHandler.remove();
      if (navigationTimeoutRef.current) {
        clearTimeout(navigationTimeoutRef.current);
      }
      isNavigatingRef.current = false;
      navigatingUserIdRef.current = null;
    };
  }, [onClose]);

  const filteredList = useMemo(() => {
    const trimmedSearch = searchText.trim();
    if (!trimmedSearch || trimmedSearch.length === 0) {
      return list;
    }
    return list.filter((user) => {
      return user.userName?.toLowerCase().includes(trimmedSearch.toLowerCase());
    });
  }, [list, searchText]);

  const handleUserPress = (user: ContactUser) => {
    if (isNavigatingRef.current) {
      return;
    }

    if (navigationTimeoutRef.current) {
      clearTimeout(navigationTimeoutRef.current);
    }

    isNavigatingRef.current = true;
    navigatingUserIdRef.current = user.uid;
    setIsNavigating(true);

    onClose();
    router.push({
      pathname: "/chat/UserProfile",
      params: {
        userId: user.uid,
        userName: user.userName,
        userPhoto: user.photoURL || "",
      },
    });

    navigationTimeoutRef.current = setTimeout(() => {
      isNavigatingRef.current = false;
      navigatingUserIdRef.current = null;
      setIsNavigating(false);
      navigationTimeoutRef.current = null;
    }, 800);
  };

  return {
    searchText,
    setSearchText,
    filteredList,
    handleUserPress,
    isNavigating,
  };
};
