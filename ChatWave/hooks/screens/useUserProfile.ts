import { auth, db } from "@/firebase/firebase";
import { MediaItem, UserData } from "@/types";
import { useLocalSearchParams, useRouter } from "expo-router";
import { collection, doc, getDoc, getDocs, orderBy, query, where } from "firebase/firestore";
import { useEffect, useState } from "react";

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
    // Prevent viewing own profile (this is for other users only)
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

      // Fetch user data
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

      // Fetch shared media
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

      // Get conversation ID between current user and this user
      const conversationId = [currentUserId, userId].sort().join("_");
      
      // Check if conversation exists
      const convoRef = doc(db, "conversations", conversationId);
      const convoSnap = await getDoc(convoRef);

      if (!convoSnap.exists()) {
        // No conversation yet, no media to show
        return;
      }

      // Query messages from this conversation sent by the other user
      const messagesRef = collection(db, "conversations", conversationId, "messages");
      
      let querySnapshot;
      try {
        const q = query(
          messagesRef,
          where("senderId", "==", userId),
          orderBy("createdAt", "desc")
        );
        querySnapshot = await getDocs(q);
      } catch (err: any) {
        const q = query(messagesRef, where("senderId", "==", userId));
        querySnapshot = await getDocs(q);
      }

      const media: MediaItem[] = [];

      querySnapshot.forEach((docSnap) => {
        const data = docSnap.data();
        // Filter for image or video attachments
        if (
          data.attachmentUrl &&
          (data.attachmentType === "image" || data.attachmentType === "video")
        ) {
          media.push({
            id: docSnap.id,
            url: data.attachmentUrl,
            type: data.attachmentType === "video" ? "video" : "image",
            createdAt: data.createdAt?.toMillis?.() || 0,
          });
        }
      });

      // Sort by createdAt descending (newest first) and limit to 10
      const sortedMedia = media.sort((a, b) => {
        const timeA = a.createdAt || 0;
        const timeB = b.createdAt || 0;
        return timeB - timeA;
      });
      const limitedMedia = sortedMedia.slice(0, 10);

      setMediaItems(limitedMedia);
    } catch (err) {
      // Don't show error for media, just log it
    }
  };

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
  };
};

