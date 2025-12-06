import { LinearGradient } from "expo-linear-gradient";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import OrSeperator from "../ui/OrSeparator";
import EmailSignupSection from "./EmailSignupButton";
import LoginLink from "./LoginLink";
import SocialButtons from "./SocialButtons";
import WelcomeHeader from "./WelcomeHeader";
import WelcomeSubtitle from "./WelcomeSubtitle";

export default function Home() {
  return (
    <LinearGradient
      colors={["#43116A", "#000000"]}
      start={{ x: 2, y: 0.1 }}     // Starts at Top Right
      end={{ x: 0, y: 1.1 }}     // Ends towards Bottom Left (not full left)
      locations={[0, 0.6]}       // Purple at start, Black takes over
      style={styles.gradient}
    >
      <SafeAreaView style={styles.container}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <WelcomeHeader />
          <WelcomeSubtitle />
          <View style={styles.socialButtonsContainer}>
            <SocialButtons iconTheme="dark" />
          </View>
          <View style={styles.separatorContainer}>
            <OrSeperator />
          </View>
          <EmailSignupSection />
          <LoginLink />
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 30,
  },
  socialButtonsContainer: {
    marginTop: 4,
    width: "100%",
  },
  separatorContainer: {
    marginHorizontal: 30,
    marginTop: 5,
  },
});