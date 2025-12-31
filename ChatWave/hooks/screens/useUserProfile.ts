import { auth, db } from "@/firebase/firebase";
import { MediaItem, UserData } from "@/types";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
} from "firebase/firestore";
import { useEffect, useMemo, useState } from "react";

export const useUserProfile = () => {
  const params = useLocalSearchParams();
  const router = useRouter();
  const userId = params.userId as string;
  const userName = params.userName as string;
  const userPhoto = params.userPhoto as string;

  const [userData, setUserData] = useState<UserData | null>(null);
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAllMedia, setShowAllMedia] = useState(false);

  const currentUserId = auth.currentUser?.uid;

  useEffect(() => {
    if (userId === currentUserId) {
      router.back();
      return;
    }

    fetchUserProfile();
  }, [userId]);

  const fetchUserProfile = async () => {
    try {
      setLoading(true);
      setError(null);

      const userDocRef = doc(db, "users", userId);
      const userDocSnap = await getDoc(userDocRef);

      if (!userDocSnap.exists()) {
        setError("User not found");
        setLoading(false);
        return;
      }

      const data = userDocSnap.data();
      setUserData({
        uid: userId,
        userName: data.userName || data.displayName || "Unknown User",
        email: data.email || "No email",
        photoURL: data.photoURL || null,
        address: data.address || null,
        phoneNumber: data.phoneNumber || null,
        bio: data.bio || null,
      });

      await fetchSharedMedia();
    } catch (err) {
      setError("Failed to load profile");
    } finally {
      setLoading(false);
    }
  };

  const fetchSharedMedia = async () => {
    try {
      if (!currentUserId || !userId) return;

      const conversationId = [currentUserId, userId].sort().join("_");

      const convoRef = doc(db, "conversations", conversationId);
      const convoSnap = await getDoc(convoRef);

      if (!convoSnap.exists()) {
        setMediaItems([]);
        return;
      }

      const messagesRef = collection(
        db,
        "conversations",
        conversationId,
        "messages"
      );

      let querySnapshot;
      try {
        const q = query(messagesRef, orderBy("createdAt", "desc"));
        querySnapshot = await getDocs(q);
      } catch (err: unknown) {
        try {
          querySnapshot = await getDocs(messagesRef);
        } catch (fetchErr) {
          setMediaItems([]);
          return;
        }
      }

      const media: MediaItem[] = [];

      querySnapshot.forEach((docSnap) => {
        const data = docSnap.data();
        if (
          (data.senderId === userId || data.senderId === currentUserId) &&
          data.attachmentUrl &&
          (data.attachmentType === "image" || data.attachmentType === "video")
        ) {
          const createdAt =
            data.createdAt?.toMillis?.() ||
            (data.createdAt?.seconds ? data.createdAt.seconds * 1000 : 0) ||
            (typeof data.createdAt === "number" ? data.createdAt : 0);

          media.push({
            id: docSnap.id,
            url: data.attachmentUrl,
            type: data.attachmentType === "video" ? "video" : "image",
            createdAt: createdAt,
          });
        }
      });

      const sortedMedia = media.sort((a, b) => {
        const timeA = a.createdAt || 0;
        const timeB = b.createdAt || 0;
        return timeB - timeA;
      });
      const limitedMedia = sortedMedia.slice(0, 10);

      setMediaItems(limitedMedia);
    } catch (err) {
      setMediaItems([]);
    }
  };

  const username = useMemo(() => {
    if (!userData?.userName) return "";
    return `@${userData.userName.toLowerCase().replace(/\s+/g, "")}`;
  }, [userData?.userName]);

  const displayedMedia = useMemo(() => {
    return showAllMedia ? mediaItems : mediaItems.slice(0, 3);
  }, [showAllMedia, mediaItems]);

  return {
    userId,
    userName,
    userPhoto,
    userData,
    mediaItems,
    loading,
    error,
    showAllMedia,
    setShowAllMedia,
    username,
    displayedMedia,
  };
};
