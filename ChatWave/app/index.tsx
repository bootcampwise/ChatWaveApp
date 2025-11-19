import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Redirect } from "expo-router";
import { useAppSelector } from "@/hooks/redux";
import ThemedView from "@/components/ThemedView";
import WelcomeHeader from "@/components/welcome/WelcomeHeader";
import WelcomeSubtitle from "@/components/welcome/WelcomeSubtitle";
import SocialButtons from "@/components/welcome/SocialButtons";
import EmailSignupSection from "@/components/welcome/EmailSignupButton";
import LoginLink from "@/components/welcome/LoginLink";
import OrSeperator from "@/components/ui/OrSeparator";

export default function Home() {
  const { isLoggedIn, isLoading } = useAppSelector((state) => state.auth);

  // 1️⃣ Show loading while auth state is being determined
  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  // 2️⃣ Redirect if user is logged in
  if (isLoggedIn) {
    return <Redirect href="/(dashboard)/home" />;
  }

  // 3️⃣ Show welcome screen if user is NOT logged in
  return (
    <ThemedView style={{ backgroundColor: "black", flex: 1 }}>
      <WelcomeHeader />
      <WelcomeSubtitle />
      <View style={{ marginTop: 50 }}>
        <SocialButtons iconTheme="dark" />
      </View>
      <View style={{ marginHorizontal: 24 }}>
        <OrSeperator />
      </View>
      <EmailSignupSection />
      <LoginLink />
    </ThemedView>
  );
}

const styles = StyleSheet.create({});
