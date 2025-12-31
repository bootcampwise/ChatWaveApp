import { auth } from "@/firebase/firebase";
import { ForgotPasswordFormValues } from "@/types";
import { router } from "expo-router";
import { sendPasswordResetEmail } from "firebase/auth";
import { useState } from "react";
import { useForm } from "react-hook-form";

export const useForgotPassword = () => {
  const [msg, setMsg] = useState<string>("");

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    defaultValues: { email: "" },
  });

  const onReset = async (data: ForgotPasswordFormValues) => {
    setMsg("");

    try {
      await sendPasswordResetEmail(auth, data.email.trim());
      setMsg("A password reset email has been sent to your inbox.");

      // Redirect to login page after a short delay
      setTimeout(() => {
        router.replace("/(auth)/Login");
      }, 1200);
    } catch (err: unknown) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to send reset email";
      setMsg(errorMessage);
    }
  };

  return {
    control,
    handleSubmit,
    isSubmitting,
    msg,
    onReset,
  };
};
