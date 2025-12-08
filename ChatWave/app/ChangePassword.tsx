import LabeledInput from "@/components/ui/LabeledInput";
import UiButton from "@/components/ui/UIButton";
import { Colors, Fonts } from "@/constants/Color";
import { useChangePassword } from "@/hooks/screens/useChangePassword";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const ChangePassword = () => {
  const {
    control,
    handleSubmit,
    isSubmitting,
    newPasswordValue,
    onSubmit,
  } = useChangePassword();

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

        <View style={styles.buttonWrapper}>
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
    backgroundColor: Colors.white,
  },
  inner: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  title: {
    fontSize: 24,
    lineHeight: 28,
    fontWeight: "700",
    color: Colors.primary,
    marginBottom: 10,
    fontFamily: Fonts.heading,
  },
  buttonWrapper: {
    marginTop: 30,
  },
});
