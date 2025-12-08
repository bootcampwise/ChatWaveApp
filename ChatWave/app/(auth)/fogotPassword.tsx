import { Colors, Fonts } from "@/constants/Color";
import { sendPasswordResetEmail } from "firebase/auth";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import LabeledInput from "@/components/ui/LabeledInput";
import UiButton from "@/components/ui/UIButton";
import { auth } from "@/firebase/firebase";
import { router } from "expo-router";

type FormValues = {
  email: string;
};

const ForgotPassword = () => {
  const [msg, setMsg] = useState<string>("");

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<FormValues>({
    defaultValues: { email: "" },
  });

 const onReset = async (data: FormValues) => {
  setMsg("");

  try {
    await sendPasswordResetEmail(auth, data.email.trim());
    setMsg("A password reset email has been sent to your inbox.");

    // Redirect to login page after a short delay
    setTimeout(() => {
      router.replace("/login");
    }, 1200);

  } catch (err: any) {
    setMsg(err.message);
  }
};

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
