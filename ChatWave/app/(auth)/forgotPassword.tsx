import LabeledInput from "@/components/ui/LabeledInput";
import UiButton from "@/components/ui/UIButton";
import { Colors, Fonts } from "@/constants/Color";
import { useForgotPassword } from "@/hooks/screens/useForgotPassword";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const ForgotPassword = () => {
  const {
    control,
    handleSubmit,
    isSubmitting,
    msg,
    onReset,
  } = useForgotPassword();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.inner}>
        <Text style={styles.title}>Forgot Password</Text>

        <LabeledInput
          label="Email"
          name="email"
          control={control}
          placeholder="Enter your email"
        />

        <View style={{ marginTop: 30 }}>
          <UiButton
            title="Send Reset Email"
            onPress={handleSubmit(onReset)}
            loading={isSubmitting}
          />
        </View>

        {msg ? <Text style={styles.message}>{msg}</Text> : null}
      </View>
    </SafeAreaView>
  );
};

export default ForgotPassword;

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
    fontSize: 26,
    fontWeight: "700",
    color: Colors.primary,
    marginBottom: 10,
    fontFamily: Fonts.heading,
  },

  message: {
    marginTop: 20,
    fontSize: 14,
    color: Colors.primary,
    fontWeight: "500",
    fontFamily: Fonts.body,
  },
});
