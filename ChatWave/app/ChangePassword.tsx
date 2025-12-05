import { router } from "expo-router";
import { useForm } from "react-hook-form";
import { Alert, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
} from "firebase/auth";

import LabeledInput from "@/components/ui/LabeledInput";
import UiButton from "@/components/ui/UIButton";
import { auth } from "@/firebase/firebase";

type FormValues = {
  oldPassword: string;
  newPassword: string;
  confirmPassword: string;
};

const ChangePassword = () => {
  const {
    control,
    handleSubmit,
    watch,
    formState: { isSubmitting },
  } = useForm<FormValues>({
    defaultValues: {
      oldPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const newPasswordValue = watch("newPassword");

  const onSubmit = async (data: FormValues) => {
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
      // Re-authenticate user
      const credential = EmailAuthProvider.credential(
        user.email,
        data.oldPassword
      );

      await reauthenticateWithCredential(user, credential);

      // Update password
      await updatePassword(user, data.newPassword);

      Alert.alert("Success", "Your password has been updated.", [
        {
          text: "OK",
          onPress: () => router.replace("/settings"), // redirect to settings screen
        },
      ]);
    } catch (error: any) {
      Alert.alert("Error", error.message);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.inner}>
        <Text style={styles.title}>Change Password</Text>

        <LabeledInput
          label="Current Password"
          name="oldPassword"
          control={control}
          placeholder="Enter current password"
          secureTextEntry
        />

        <LabeledInput
          label="New Password"
          name="newPassword"
          control={control}
          placeholder="Enter new password"
          secureTextEntry
        />

        <LabeledInput
          label="Confirm New Password"
          name="confirmPassword"
          control={control}
          placeholder="Re-enter new password"
          secureTextEntry
        />

        <View style={{ marginTop: 30 }}>
          <UiButton
            title="Update Password"
            onPress={handleSubmit(onSubmit)}
            loading={isSubmitting}
          />
        </View>
      </View>
    </SafeAreaView>
  );
};

export default ChangePassword;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  inner: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  title: {
    fontSize: 26,
    fontWeight: "700",
    color: "#43116A",
    marginBottom: 10,
  },
});
