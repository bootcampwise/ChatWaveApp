import { db } from "@/firebase/firebase";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { doLogout, setUser } from "@/store/slices/authSlice";
import { uploadToCloudinary } from "@/utils/cloudinary";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { doc, setDoc } from "firebase/firestore";
import { Alert } from "react-native";

export const useSettings = () => {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);

  const handleMenuItemPress = (title: string) => {
    switch (title) {
      case "Help":
        router.push("/ChangePassword");
        break;

      case "Chat":
        router.push("/(dashboard)/messages");
        break;

      case "Storage and data":
        router.push("/(dashboard)/messages");
        break;

      case "Invite a friend":
        Alert.alert(
          "Invite a Friend",
          "Share ChatWave with your friends! This feature will be available soon.",
          [{ text: "OK" }]
        );
        break;

      default:
        break;
    }
  };

  const handleLogout = async () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      {
        text: "Cancel",
        style: "cancel",
      },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          try {
            await dispatch(doLogout()).unwrap();
            // Navigate to root which will redirect to welcome screen
            router.replace("/");
          } catch (error) {
            Alert.alert("Error", "Failed to logout. Please try again.");
          }
        },
      },
    ]);
  };

  const handleProfileUpload = async () => {
    if (!user) {
      Alert.alert("Not signed in", "Please log in again before uploading.");
      return;
    }

    try {
      // Request permissions
      const { granted } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!granted) {
        Alert.alert("Permission needed", "Please allow photo access");
        return;
      }

      // Pick image
      const pickerResult = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });

      if (pickerResult.canceled || !pickerResult.assets || pickerResult.assets.length === 0) {
        return;
      }
      const uri = pickerResult.assets[0].uri;

      // Upload to Cloudinary
      const uploadResult = await uploadToCloudinary(uri, "image");
      const cloudinaryUrl = uploadResult.url;

      // Update Firestore
      const userRef = doc(db, "users", user.uid);
      await setDoc(
        userRef,
        { photoURL: cloudinaryUrl },
        { merge: true }
      );

      // Update Redux state
      if (user) {
        dispatch(setUser({ ...user, photoURL: cloudinaryUrl }));
      }

      Alert.alert("Success", "Profile picture updated!");
    } catch (error) {
      Alert.alert("Error", "Failed to upload profile picture. Please try again.");
    }
  };

  return {
    user,
    handleMenuItemPress,
    handleLogout,
    handleProfileUpload,
  };
};

