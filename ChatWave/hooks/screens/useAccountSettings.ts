import { auth, db } from "@/firebase/firebase";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { updateProfile } from "@/store/slices/authSlice";
import { AccountSettingsFormValues } from "@/types";
import { useRouter } from "expo-router";
import { doc, getDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Alert } from "react-native";

export const useAccountSettings = () => {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const currentUserId = auth.currentUser?.uid;

  const {
    control,
    handleSubmit,
    watch,
    reset,
    setValue,
    formState: { isSubmitting },
  } = useForm<AccountSettingsFormValues>({
    defaultValues: {
      userName: "",
      phoneNumber: "",
      address: "",
      bio: "",
    },
    mode: "onBlur",
  });

  const bioValue = watch("bio");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUserData();
  }, []);

  const fetchUserData = async () => {
    try {
      setLoading(true);
      if (!currentUserId) {
        Alert.alert("Error", "User not logged in");
        router.back();
        return;
      }

      const userDocRef = doc(db, "users", currentUserId);
      const userDocSnap = await getDoc(userDocRef);

      if (userDocSnap.exists()) {
        const data = userDocSnap.data();
        reset({
          userName: data.userName || "",
          phoneNumber: data.phoneNumber || "",
          address: data.address || "",
          bio: data.bio || "",
        });
      } else {
        reset({
          userName: user?.userName || "",
          phoneNumber: user?.phoneNumber || "",
          address: user?.address || "",
          bio: user?.bio || "",
        });
      }
    } catch (error) {
      Alert.alert("Error", "Failed to load profile data");
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (data: AccountSettingsFormValues) => {
    if (!currentUserId) {
      Alert.alert("Error", "User not logged in");
      return;
    }

    if (!data.userName || data.userName.trim().length === 0) {
      Alert.alert("Error", "Display Name is required");
      return;
    }

    try {
      const profileData = {
        userName: data.userName.trim(),
        phoneNumber: data.phoneNumber.trim() || null,
        address: data.address.trim() || null,
        bio: data.bio.trim() || null,
      };

      await dispatch(
        updateProfile({ userId: currentUserId, profileData })
      ).unwrap();

      Alert.alert("Success", "Profile updated successfully!");
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to update profile";
      Alert.alert("Error", errorMessage);
    }
  };

  return {
    loading,
    control,
    handleSubmit,
    watch,
    setValue,
    isSubmitting,
    bioValue,
    onSubmit,
  };
};
