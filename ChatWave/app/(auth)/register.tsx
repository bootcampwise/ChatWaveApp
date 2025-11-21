// app/register.tsx
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { z } from "zod";

import AuthHeader from "@/components/ui/AuthHeader";
import LabeledInput from "@/components/ui/LabeledInput";
import UiButton from "@/components/ui/UIButton";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { doRegister } from "@/store/slices/authSlice";
import { useRouter } from "expo-router";

const signupSchema = z.object({
  userName: z.string().min(4, "Username must be at least 4 characters"),
  email: z.string().email("Enter a valid email"),
  password: z.string().min(6, "Password must contain at least 6 characters"),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

type SignupValues = z.infer<typeof signupSchema>;

export default function Register() {
  const {
    control,
    handleSubmit,
  } = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    mode: "onChange",
  });


  // redux
  const { isLoading, errorMessage } = useAppSelector((state) => state.auth);
  const dispatch = useAppDispatch();
  const router = useRouter();
 
 
  const onSubmit = async (registerData: SignupValues) => {
    const result = await dispatch(
      doRegister({
        email: registerData.email,
        password: registerData.password,
        confirmPassword: registerData.confirmPassword,
        userName: registerData.userName,
      })
    );

    if (doRegister.fulfilled.match(result)) {
      console.log("Signup SUCCESS!", result.payload);
      router.replace("/(dashboard)/contacts");
    } else if (doRegister.rejected.match(result)) {
      console.log("Signup FAILED:", result.payload);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <AuthHeader
        title="Sign up with Email"
        highlight="Email"
        description="Get chatting with friends and family today by signing up for our chat app!"
      />

      <View style={styles.form}>
        <LabeledInput control={control} name="userName" label="Your name" placeholder="John Doe" />
        <LabeledInput control={control} name="email" label="Your email" placeholder="example@gmail.com" />
        <LabeledInput control={control} name="password" label="Password" placeholder="••••••••" secureTextEntry />
        <LabeledInput control={control} name="confirmPassword" label="Confirm Password" placeholder="••••••••" secureTextEntry />

       <View style={{ marginTop: 70 }}>   
        <UiButton
          title="Create an account"
          onPress={handleSubmit(onSubmit)}
          disabled={isLoading}
          loading={isLoading}
        />
        {errorMessage && (
          <Text style={styles.errorText}>
            {errorMessage}
          </Text>
        )}
      </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  form: {
    flex: 1,
    paddingHorizontal: 24,
    marginTop: 40,
  },
  errorText: {
    color: "red",
    textAlign: "center",
    marginTop: 10,
    fontSize: 14,
  },
});