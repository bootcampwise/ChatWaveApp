import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { createConversation } from "@/store/slices/chatPreviewsSlice";
import { fetchContacts } from "@/store/slices/contactSlice";
import { User } from "@/types";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";

export const useContacts = () => {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { list, isLoading } = useAppSelector((state) => state.contacts);
  const [showSearch, setShowSearch] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);
  const isNavigatingRef = useRef<boolean>(false);
  const navigatingUserIdRef = useRef<string | null>(null);
  const navigationTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  useEffect(() => {
    dispatch(fetchContacts());
    return () => {
      if (navigationTimeoutRef.current) {
        clearTimeout(navigationTimeoutRef.current);
      }
      isNavigatingRef.current = false;
      navigatingUserIdRef.current = null;
    };
  }, [dispatch]);

  const sections = useMemo(() => {
    const groups: Record<string, User[]> = {};
    list.forEach((user) => {
      const letter = user.userName.charAt(0).toUpperCase();
      if (!groups[letter]) groups[letter] = [];
      groups[letter].push(user);
    });

    return Object.keys(groups)
      .sort()
      .map((letter) => ({
        title: letter,
        data: groups[letter],
      }));
  }, [list]);

  const handleUserPress = async (user: User) => {
    try {
      const result = await dispatch(
        createConversation({ targetUserId: user.uid })
      ).unwrap();
      const conversationId = result;

      router.push({
        pathname: "/chat/Conversation",
        params: {
          conversationId,
          otherUserId: user.uid,
          otherUserName: user.userName,
          otherUserPhoto: user.photoURL || "",
        },
      });
    } catch (error) {}
  };

  const handleContactPress = (user: User) => {
    if (isNavigatingRef.current) {
      return;
    }

    if (navigationTimeoutRef.current) {
      clearTimeout(navigationTimeoutRef.current);
    }

    isNavigatingRef.current = true;
    navigatingUserIdRef.current = user.uid;
    setIsNavigating(true);

    handleUserPress(user)
      .then(() => {
        navigationTimeoutRef.current = setTimeout(() => {
          isNavigatingRef.current = false;
          navigatingUserIdRef.current = null;
          setIsNavigating(false);
          navigationTimeoutRef.current = null;
        }, 800);
      })
      .catch(() => {
        isNavigatingRef.current = false;
        navigatingUserIdRef.current = null;
        setIsNavigating(false);
        if (navigationTimeoutRef.current) {
          clearTimeout(navigationTimeoutRef.current);
          navigationTimeoutRef.current = null;
        }
      });
  };

  const handleSearchPress = () => {
    setShowSearch(true);
  };

  return {
    list,
    isLoading,
    showSearch,
    setShowSearch,
    sections,
    handleUserPress,
    handleContactPress,
    handleSearchPress,
    isNavigating,
  };
};
