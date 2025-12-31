import {
  Cairo_400Regular,
  Cairo_500Medium,
  useFonts,
} from "@expo-google-fonts/cairo";
import { Link } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

const LoginLink = () => {
  const [fontsLoaded] = useFonts({
    Cairo_400Regular,
    Cairo_500Medium,
  });

  if (!fontsLoaded) return null;

  return (
    <View style={styles.container}>
      <Text style={styles.normalText}>
        Existing account?{" "}
        <Link href="/Login" asChild>
          <Text style={styles.boldText}>Log in</Text>
        </Link>
      </Text>
    </View>
  );
};

export default LoginLink;

const styles = StyleSheet.create({
  container: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 15,
    marginBottom: 10,
    paddingHorizontal: 20,
  },
  normalText: {
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: 0.1,
    color: "#8A8A8A",
    textAlign: "center",
  },
  boldText: {
    fontSize: 14,
    lineHeight: 14,
    letterSpacing: 0.1,
    color: "#FFFFFF",
    fontFamily: "Cairo_500Medium",
  },
});
