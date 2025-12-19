import { db } from "@/firebase/firebase";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { doLogout, setUser } from "@/store/slices/authSlice";
import { MenuItem } from "@/types";
import { uploadToCloudinary } from "@/utils/cloudinary";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { doc, setDoc } from "firebase/firestore";
import { Alert } from "react-native";

export const useSettings = () => {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);

  const menuItems: MenuItem[] = [
    {
      image: require("../../assets/images/account.png"),
      title: "Account",
      subtitle: "Privacy, security, change number",
      route: "/accountSettings",
    },
    {
      image: require("../../assets/images/Message.png"),
      title: "Chat",
      subtitle: "Chat history, theme, wallpapers",
      route: null,
    },
    {
      image: require("../../assets/images/Notification.png"),
      title: "Notifications",
      subtitle: "Messages, groups and others",
      route: null,
    },
    {
      image: require("../../assets/images/Help.png"),
      title: "Help",
      subtitle: "Help center, contact us, privacy policy",
      route: null,
    },
    {
      image: require("../../assets/images/Data.png"),
      title: "Storage and data",
      subtitle: "Network usage, storage usage",
      route: null,
    },
    {
      image: require("../../assets/images/friend.png"),
      title: "Invite a friend",
      route: null,
    },
    {
      image: require("../../assets/images/settings.png"),
      title: "Change Password",
      subtitle: "Update your account password",
      route: "/ChangePassword",
    },
  ];

  const handleMenuItemPress = (title: string) => {
    switch (title) {
      case "Help":
        router.push("/help");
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

  const handleMenuItemNavigation = (item: MenuItem) => {
    if (item.route) {
      router.push({
        pathname: item.route as any,
      });
    } else {
      handleMenuItemPress(item.title);
    }
  };

  const handleBack = () => {
    router.back();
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

      const { granted } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!granted) {
        Alert.alert("Permission needed", "Please allow photo access");
        return;
      }


      const pickerResult = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });

      if (pickerResult.canceled || !pickerResult.assets || pickerResult.assets.length === 0) {
        return;
      }
      const uri = pickerResult.assets[0].uri;


      const uploadResult = await uploadToCloudinary(uri, "image");
      const cloudinaryUrl = uploadResult.url;


      const userRef = doc(db, "users", user.uid);
      await setDoc(
        userRef,
        { photoURL: cloudinaryUrl },
        { merge: true }
      );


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
    menuItems,
    handleMenuItemPress,
    handleMenuItemNavigation,
    handleLogout,
    handleProfileUpload,
    handleBack,
  };
};

