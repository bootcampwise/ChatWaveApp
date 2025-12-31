import { auth } from "@/firebase/firebase";
import { ChangePasswordFormValues } from "@/types";
import { router } from "expo-router";
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
} from "firebase/auth";
import { useForm } from "react-hook-form";
import { Alert } from "react-native";

export const useChangePassword = () => {
  const {
    control,
    handleSubmit,
    watch,
    formState: { isSubmitting },
  } = useForm<ChangePasswordFormValues>({
    defaultValues: {
      oldPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const newPasswordValue = watch("newPassword");

  const onSubmit = async (data: ChangePasswordFormValues) => {
    if (data.newPassword !== data.confirmPassword) {
      Alert.alert("Error", "New passwords do not match.");
      return;
    }

    const user = auth.currentUser;

    if (!user || !user.email) {
      Alert.alert("Error", "User not authenticated.");
      return;
    }

    try {
      const credential = EmailAuthProvider.credential(
        user.email,
        data.oldPassword
      );

      await reauthenticateWithCredential(user, credential);
      await updatePassword(user, data.newPassword);

      Alert.alert("Success", "Your password has been updated.", [
        {
          text: "OK",
          onPress: () => router.replace("/(dashboard)/Settings"),
        },
      ]);
    } catch (error: unknown) {
      const firebaseError = error as { code?: string; message?: string };
      if (firebaseError.code === "auth/wrong-password") {
        Alert.alert("Error", "Current password is incorrect.");
      } else if (firebaseError.code === "auth/weak-password") {
        Alert.alert("Error", "New password is too weak.");
      } else {
        Alert.alert(
          "Error",
          firebaseError.message || "Failed to change password."
        );
      }
    }
  };

  return {
    control,
    handleSubmit,
    isSubmitting,
    newPasswordValue,
    onSubmit,
  };
};
