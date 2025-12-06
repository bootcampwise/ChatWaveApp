import { Cairo_500Medium, useFonts } from "@expo-google-fonts/cairo";
import { Link } from "expo-router";
import { StyleSheet, Text, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const EmailSignupSection = () => {
  const [fontsLoaded] = useFonts({ Cairo_500Medium });

  if (!fontsLoaded) return null;

  return (
    <SafeAreaView style={styles.container}>
      {/* Sign up with mail Button */}
      <Link href='/register' asChild>
        <TouchableOpacity style={styles.emailButton}>
          <Text style={styles.emailText}>Sign up with mail</Text>
        </TouchableOpacity>
      </Link>
    </SafeAreaView>
  );
};

export default EmailSignupSection;

const styles = StyleSheet.create({
  container: {
    width: "100%",
    alignItems: "center",
    paddingHorizontal: 30,
  },

  emailButton: {
    width: "100%",
    maxWidth: 327,
    height: 48,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },

  emailText: {
    fontFamily: "Cairo_500Medium",
    fontSize: 16,
    lineHeight: 20,
    color: "#000E08",
  },
});