import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useFonts, Cairo_500Medium } from "@expo-google-fonts/cairo";
import { SafeAreaView } from "react-native-safe-area-context";
import { Link } from "expo-router";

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
    // marginTop: 15,
  },


  emailButton: {
    width: 300,
    height: 48,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },

  emailText: {
    fontFamily: "Cairo_500Medium",
    fontSize: 14,
    lineHeight: 16,
    color: "#000E08",

  },
});