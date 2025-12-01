import { auth, db } from "@/firebase/firebase";
import {
    Cairo_500Medium,
    Cairo_600SemiBold,
    useFonts,
} from "@expo-google-fonts/cairo";
import { useLocalSearchParams, useRouter } from "expo-router";
import { collection, doc, getDoc, getDocs, orderBy, query, where } from "firebase/firestore";
import React, { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Dimensions,
    Image,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

type UserData = {
  uid: string;
  userName: string;
  email: string;
  photoURL?: string | null;
  address?: string | null;
  phoneNumber?: string | null;
  bio?: string | null;
};

type MediaItem = {
  id: string;
  url: string;
  type: "image" | "video";
  createdAt?: number;
};

export default function UserProfile() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const userId = params.userId as string;
  const userName = params.userName as string;
  const userPhoto = params.userPhoto as string;

  const [fontsLoaded] = useFonts({
    Cairo_500Medium,
    Cairo_600SemiBold,
  });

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
      console.error("Error fetching user profile:", err);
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
      // We'll filter for media in memory to avoid index requirements
      const messagesRef = collection(db, "conversations", conversationId, "messages");
      
      let querySnapshot;
      try {
        // Try with orderBy first (requires index)
        const q = query(
          messagesRef,
          where("senderId", "==", userId),
          orderBy("createdAt", "desc")
        );
        querySnapshot = await getDocs(q);
      } catch (err: any) {
        // If index doesn't exist, query without orderBy and sort in memory
        console.log("Index not found, fetching all messages and sorting in memory");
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
            createdAt: data.createdAt?.toMillis?.() || 0, // For sorting
          });
        }
      });

      // Sort by createdAt descending (newest first) and limit to 10
      // If createdAt is not available, keep original order
      const sortedMedia = media.sort((a, b) => {
        const timeA = a.createdAt || 0;
        const timeB = b.createdAt || 0;
        return timeB - timeA; // Descending order (newest first)
      });
      const limitedMedia = sortedMedia.slice(0, 10);

      setMediaItems(limitedMedia);
    } catch (err) {
      console.error("Error fetching shared media:", err);
      // Don't show error for media, just log it
    }
  };

  if (!fontsLoaded || loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#43116A" />
      </View>
    );
  }

  if (error || !userData) {
    return (
      <View style={styles.container}>
        <SafeAreaView style={styles.headerSafeArea} edges={["top"]}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
              <Image
                source={require("../../assets/images/arrow.png")}
                style={styles.backIcon}
              />
            </TouchableOpacity>
          </View>
        </SafeAreaView>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error || "User not found"}</Text>
        </View>
      </View>
    );
  }

  const displayPhoto =
    userData.photoURL && userData.photoURL.trim() !== ""
      ? userData.photoURL
      : `https://ui-avatars.com/api/?name=${encodeURIComponent(
          userData.userName
        )}&size=82&background=FFC746&color=fff&bold=true`;

  const username = `@${userData.userName.toLowerCase().replace(/\s+/g, "")}`;
  const displayedMedia = showAllMedia ? mediaItems : mediaItems.slice(0, 3);

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.headerSafeArea} edges={["top"]}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Image
              source={require("../../assets/images/arrow.png")}
              style={styles.backIcon}
            />
          </TouchableOpacity>

          {/* Profile Picture */}
          <View style={styles.profilePictureContainer}>
            <Image source={{ uri: displayPhoto }} style={styles.profilePicture} />
          </View>

          {/* Name, Username, and Email */}
          <Text style={styles.userName}>{userData.userName}</Text>
          <Text style={styles.username}>{username}</Text>
          
        </View>
      </SafeAreaView>

      {/* Content Card */}
      <View style={styles.contentCard}>
        <ScrollView 
          style={styles.contentCardScroll}
          contentContainerStyle={styles.contentCardContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Display Name */}
          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>Display Name</Text>
            <Text style={styles.fieldValue}>{userData.userName}</Text>
          </View>

          {/* Email Address */}
          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>Email Address</Text>
            <Text style={styles.fieldValue}>{userData.email}</Text>
          </View>

          {/* Address */}
          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>Address</Text>
            {userData.address ? (
              <Text style={styles.fieldValue}>{userData.address}</Text>
            ) : (
              <Text style={styles.notProvidedText}>Not provided</Text>
            )}
          </View>

          {/* Phone Number */}
          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>Phone Number</Text>
            {userData.phoneNumber ? (
              <Text style={styles.fieldValue}>{userData.phoneNumber}</Text>
            ) : (
              <Text style={styles.notProvidedText}>Not provided</Text>
            )}
          </View>

          {/* Media Shared Section */}
          <View style={styles.mediaSection}>
          <View style={styles.mediaSectionHeader}>
            <Text style={styles.mediaSectionLabel}>Media Shared</Text>
            {mediaItems.length > 3 && (
              <TouchableOpacity onPress={() => setShowAllMedia(!showAllMedia)}>
                <Text style={styles.viewAllText}>
                  {showAllMedia ? "Show Less" : "View All"}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {mediaItems.length > 0 ? (
            <View style={showAllMedia ? styles.mediaGridScroll : styles.mediaGrid}>
              {displayedMedia.map((item, index) => (
                <View 
                  key={item.id} 
                  style={[
                    styles.mediaThumbnailContainer,
                    showAllMedia && styles.mediaThumbnailContainerExpanded
                  ]}
                >
                  <Image
                    source={{ uri: item.url }}
                    style={styles.mediaThumbnail}
                    resizeMode="cover"
                  />
                  {!showAllMedia && index === 2 && mediaItems.length > 3 && (
                    <View style={styles.mediaOverlay}>
                      <Text style={styles.mediaCountText}>
                        {mediaItems.length - 3}+
                      </Text>
                    </View>
                  )}
                </View>
              ))}
              {/* Fill empty slots if less than 3 and not showing all */}
              {!showAllMedia && displayedMedia.length < 3 &&
                Array.from({ length: 3 - displayedMedia.length }).map((_, index) => (
                  <View key={`empty-${index}`} style={styles.mediaThumbnailPlaceholder} />
                ))}
            </View>
          ) : (
            <Text style={styles.noMediaText}>No media shared yet</Text>
          )}
          </View>
        </ScrollView>
      </View>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
  },
  headerSafeArea: {
    backgroundColor: "#000000",
  },
  header: {
    alignItems: "center",
    paddingTop: 10,
    paddingBottom: 30,
    paddingHorizontal: 20,
    position: "relative",
  },
  backButton: {
    position: "absolute",
    left: 20,
    top: 50,
    zIndex: 10,
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  backIcon: {
    width: 20,
    height: 20,
    tintColor: "#FFFFFF",
    resizeMode: "contain",
  },
  profilePictureContainer: {
    marginTop: 20,
    marginBottom: 12,
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: "#FFC746",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  profilePicture: {
    width: 82,
    height: 82,
    borderRadius: 41,
    resizeMode: "cover",
  },
  userName: {
    fontFamily: "Caros",
    fontSize: 20,
    fontWeight: "600",
    color: "#FFFFFF",
    marginTop: 12,
    marginBottom: 0,
    textAlign: "center",
    lineHeight: 20,
    letterSpacing: 0,
  },
  username: {
    fontFamily: "Circular Std",
    fontSize: 12,
    fontWeight: "400",
    fontStyle: "normal",
    lineHeight: 12,
    letterSpacing: 0,
    marginTop: 4,
    marginBottom:20,
    color: "#797C7B",
    textAlign: "center",
  },

  contentCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
    marginTop: -20,
    overflow: "hidden",
  },
  contentCardScroll: {
    flex: 1,
  },
  contentCardContent: {
    padding: 24,
    paddingTop: 50,
  },
  fieldContainer: {
    marginBottom: 24,
    paddingTop: 10,
  },
  fieldLabel: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 14,
    color: "#797C7B",
    marginBottom: 6,
    fontWeight: "600",
    lineHeight: 14,
  },
  fieldValue: {
    fontFamily: "Caros",
    fontSize: 18,
    fontWeight: "500",
    fontStyle: "normal",
    lineHeight: 18,
    letterSpacing: 0,
    color: "#000E08",
  },
  notProvidedText: {
    fontFamily: "Circular Std",
    fontSize: 16,
    color: "#797C7B",
    fontStyle: "italic",
  },
  mediaSection: {
    marginTop: 13,
  },
  mediaSectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  mediaSectionLabel: {
    fontFamily: "Circular Std",
    fontSize: 14,
    lineHeight:14,
    color: "#797C7B",
  },
  viewAllText: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 14,
    color: "#43116A",
    fontWeight: "600",
    
  },
  mediaGrid: {
    flexDirection: "row",
    gap: 12,
  },
  mediaGridScroll: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  mediaThumbnailContainer: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 12,
    overflow: "hidden",
    position: "relative",
  },
  mediaThumbnailContainerExpanded: {
    width: (SCREEN_WIDTH - 48 - 24) / 3, // 3 columns with padding (24*2) and gaps (12*2)
    flex: 0, // Remove flex when expanded to use fixed width
  },
  mediaThumbnail: {
    width: "100%",
    height: "100%",
  },
  mediaThumbnailPlaceholder: {
    flex: 1,
    aspectRatio: 1,
    backgroundColor: "#F0F0F0",
    borderRadius: 12,
  },
  mediaOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    justifyContent: "center",
    alignItems: "center",
  },
  mediaCountText: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 18,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  noMediaText: {
    fontFamily: "Circular Std",
    fontSize: 14,
    color: "#797C7B",
    textAlign: "center",
    paddingVertical: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  errorText: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 16,
    color: "#000E08",
    textAlign: "center",
  },
});

