import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { object, z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
// components
import AuthHeader from "@/components/ui/AuthHeader";
import LabeledInput from "@/components/ui/LabeledInput";
import UiButton from "@/components/ui/UIButton";
import SocialButtons from "@/components/welcome/SocialButtons";
import OrSeperator from "@/components/ui/OrSeparator";
// link
import { Link, useRouter } from "expo-router";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { doLogin } from "@/store/slices/authSlice";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(6, "Password must contain at least 6 characters"),
});

type loginFromValues = z.infer<typeof loginSchema>;

export default function Login() {
  const {
    control,
    handleSubmit,
    formState: {errors, isSubmitting },
  } = useForm<loginFromValues>({
    resolver: zodResolver(loginSchema),
    mode: "onChange",
  });

  // redux state 
  const {isLoading , errorMessage } = useAppSelector((state) => state.auth);
  const dispatch = useAppDispatch();
  const router = useRouter();


  const onSubmit = (loginData: loginFromValues) => {
      const result = dispatch(doLogin(loginData));
       if (doLogin.fulfilled.match(result)) {
         console.log("Login SUCCESS!", result.payload);
         router.replace("/(dashboard)/profile");
       } else if (doLogin.rejected.match(result)) {
         console.log("Login FAILED:", result.payload);
       }
     };
  

  return (
    <SafeAreaView style={styles.container}>
      <AuthHeader
        title="Log in to Chatbox"
        highlight="Log in"
        description="Get chatting with friends and family today by signing up for our chat app!"
      />

      <SocialButtons iconTheme="light" />

      <View style={{ marginHorizontal: 24 }}>
        <OrSeperator />
      </View>

      <View style={styles.form}>
        <LabeledInput
          control={control}
          name="email"
          label="Your email"
          placeholder="example@gmail.com"
        />
        <LabeledInput
          control={control}
          name="password"
          label="Password"
          placeholder="••••••••"
          secureTextEntry
        />

        {/* Big space before the button */}
       <View style={{ marginTop: 110 }}>
        <UiButton
          title="Log in"
          onPress={handleSubmit(onSubmit)}
          disabled={isLoading || Object.keys(errors).length > 0}  
          loading={isLoading}  
           />
        {/* Show Firebase error */}
        {errorMessage && (
          <Text style={{ color: "red", textAlign: "center", marginTop: 10, fontSize: 14 }}>
          {errorMessage}
        </Text>
  )}
  </View>

        <Link href="/register" asChild>
             <Text style={styles.forgotPassword}>
              Forgot password?
              </Text>
             </Link>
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
    marginTop: 25,
  },
  forgotPassword:{
  fontSize: 14,
  lineHeight: 40, 
  textAlign: "center",
  color: "#43116A",

  }
});
