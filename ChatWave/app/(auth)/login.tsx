import BackButton from "@/components/ui/BackButton";
import LabeledInput from "@/components/ui/LabeledInput";
import OrSeperator from "@/components/ui/OrSeparator";
import UiButton from "@/components/ui/UIButton";
import SocialButtons from "@/components/welcome/SocialButtons";
import { Colors, Fonts } from "@/constants/Color";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { doLogin } from "@/store/slices/authSlice";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useRouter } from "expo-router";
import { useForm } from 'react-hook-form';
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { z } from 'zod';

const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(6, "Password must contain at least 6 characters"),
});
type loginFromValues = z.infer<typeof loginSchema>;

export default function Login() {
  const { control, handleSubmit } = useForm<loginFromValues>({
    resolver: zodResolver(loginSchema),
    mode: "onChange",
  });
  const { isLoading, errorMessage } = useAppSelector((state) => state.auth);
  const dispatch = useAppDispatch();
  const router = useRouter();


  const onSubmit = async (loginData: loginFromValues) => {
    const result = await dispatch(doLogin(loginData)).unwrap();
    if (doLogin.fulfilled.match(result)) {
      router.replace("/(dashboard)/contacts");
    } else if (doLogin.rejected.match(result)) {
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
        <View style={styles.headerContainer}>
          <View style={styles.headerTitleRow}>
            <View>
              <View style={styles.headerUnderline} />
              <Text style={[styles.headerTitle, styles.headerHighlight]}>Log in</Text>
            </View>
            <Text style={styles.headerTitle}> to Chatbox</Text>
          </View>
          <Text style={styles.headerDescription}>
            Get chatting with friends and family today by signing up for our chat app!
          </Text>
        </View>
        <SocialButtons iconTheme="light" />

        <View style={styles.separatorContainer}>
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

          <View style={styles.buttonContainer}>
            <UiButton
              title="Log in"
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

          <Link href='/fogotPassword' asChild>
            <Text style={styles.forgotPassword}>
              Forgot password?
            </Text>
          </Link>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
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
    fontFamily: Fonts.heading,
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.text,
    textAlign: "center",
    lineHeight: 32,
  },
  headerHighlight: {
    color: Colors.text,
    zIndex: 2,
    fontFamily: Fonts.heading,
  },
  headerUnderline: {
    position: "absolute",
    bottom: 4,
    left: -2,
    right: -2,
    height: 8,
    backgroundColor: Colors.primary,
    borderRadius: 1,
    zIndex: -1,
  },
  headerDescription: {
    marginTop: 15,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.textMuted,
    textAlign: "center",
    fontFamily: Fonts.body,
  },
  separatorContainer: {
    marginHorizontal: 24,
  },
  form: {
    paddingHorizontal: 24,
    marginTop: 25,
  },
  buttonContainer: {
    marginTop: 110,
  },
  errorText: {
    color: Colors.danger,
    textAlign: "center",
    marginTop: 10,
    fontSize: 14,
    fontFamily: Fonts.body,
  },
  forgotPassword: {
    fontSize: 14,
    lineHeight: 40,
    textAlign: "center",
    color: Colors.primary,
    fontFamily: Fonts.body,
  }
});
