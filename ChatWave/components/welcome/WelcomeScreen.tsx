import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Redirect } from "expo-router";
import { useAppSelector } from "@/hooks/redux";
import WelcomeHeader from "./WelcomeHeader";
import WelcomeSubtitle from "./WelcomeSubtitle";
import SocialButtons from "./SocialButtons";
import OrSeperator from "../ui/OrSeparator";
import EmailSignupSection from "./EmailSignupButton";
import LoginLink from "./LoginLink";

export default function Home() {
  const { isLoggedIn, isLoading } = useAppSelector((state) => state.auth);


  return (
    <View style={{ backgroundColor: "black", flex: 1 }}>
      <WelcomeHeader />
      <WelcomeSubtitle />
      <View style={{ marginTop: 50 }}>
        <SocialButtons iconTheme="dark" />
      </View>
      <View style={{ marginHorizontal: 24 }}>
        <OrSeperator/>
      </View>
      <EmailSignupSection />
      <LoginLink />
    </View>
  );
}

