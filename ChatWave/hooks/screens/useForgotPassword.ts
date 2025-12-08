import { auth } from "@/firebase/firebase";
import { ForgotPasswordFormValues } from "@/types";
import { router } from "expo-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Alert } from "react-native";
import { sendPasswordResetEmail } from "firebase/auth";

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
        router.replace("/login");
      }, 1200);
    } catch (err: any) {
      setMsg(err.message);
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

