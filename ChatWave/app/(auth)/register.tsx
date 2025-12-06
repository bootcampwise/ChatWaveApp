// app/(auth)/register.tsx
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { z } from "zod";

import BackButton from "@/components/ui/BackButton";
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
  const { control, handleSubmit, watch, formState: { errors, isSubmitting, isValid } } = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    mode: "onChange",
  });

  // redux 
  const { user, isError, isLoading, errorMessage } = useAppSelector((state) => state.auth)
  const dispatch = useAppDispatch();
  const router = useRouter();

  const onSubmit = async (registerData: SignupValues) => {
    const result = await dispatch(doRegister(registerData));

    if (doRegister.fulfilled.match(result)) {
      console.log("Signup SUCCESS!", result.payload);
      router.replace("/messages");
    } else if (doRegister.rejected.match(result)) {
      console.log("Signup FAILED:", result.payload);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <BackButton />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        bounces={false}
      >
        {/* Inline Header */}
        <View style={styles.headerContainer}>
          <View style={styles.headerTitleRow}>
            <Text style={styles.headerTitle}>Sign up with </Text>
            <View>
              <View style={styles.headerUnderline} />
              <Text style={[styles.headerTitle, styles.headerHighlight]}>Email</Text>
            </View>
          </View>
          <Text style={styles.headerDescription}>
            Get chatting with friends and family today by signing up for our chat app!
          </Text>
        </View>

        <View style={styles.form}>
          <LabeledInput control={control} name="userName" label="Your name" placeholder="John Doe" />
          <LabeledInput control={control} name="email" label="Your email" placeholder="example@gmail.com" />
          <LabeledInput control={control} name="password" label="Password" placeholder="••••••••" secureTextEntry />
          <LabeledInput control={control} name="confirmPassword" label="Confirm Password" placeholder="••••••••" secureTextEntry />

          <View style={styles.buttonContainer}>
            <UiButton
              title="Create an account"
              onPress={handleSubmit(onSubmit)}
              disabled={isSubmitting || !isValid || isLoading}
              loading={isLoading}
            />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  headerContainer: {
    alignItems: "center",
    marginTop: 60,
    paddingHorizontal: 30,
  },
  headerTitleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontFamily: "Cairo_700Bold",
    fontSize: 22,
    color: "#000000",
    textAlign: "center",
    lineHeight: 32,
  },
  headerHighlight: {
    color: "#000000",
    zIndex: 2,
  },
  headerUnderline: {
    position: "absolute",
    bottom: 4,
    left: -2,
    right: -2,
    height: 8,
    backgroundColor: "#9F4CE0",
    borderRadius: 1,
    zIndex: -1,
  },
  headerDescription: {
    marginTop: 15,
    fontSize: 14,
    lineHeight: 20,
    color: "#666666",
    textAlign: "center",
    fontFamily: "Cairo_400Regular",
  },
  form: {
    paddingHorizontal: 24,
    marginTop: 40,
  },
  buttonContainer: {
    marginTop: 70,
  },
});