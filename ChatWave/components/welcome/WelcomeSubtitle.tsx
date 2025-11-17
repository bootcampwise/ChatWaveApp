import { StyleSheet, Text, View } from "react-native";
import { useFonts, Cairo_400Regular, Cairo_600SemiBold } from "@expo-google-fonts/cairo";

const WelcomeSubtitle = () => {
  const [fontLoaded] = useFonts({
    Cairo_400Regular,
    Cairo_600SemiBold,
  });

  if (!fontLoaded) return null;

  return (
    <View style={styles.container}>
      <Text style={styles.main}>
        Connect friends
        <Text style={styles.second}> easily & quickly</Text>
      </Text>

      <Text style={styles.description}>
        Our chat app is the perfect way to stay connected with friends and family.
      </Text>
    </View>
  );
};

export default WelcomeSubtitle;

const styles = StyleSheet.create({
  container: {
    width: 338,
    height: 312,
    marginTop: 40,
    left: 24,

    opacity: 1,
  },
  main: {
    fontFamily: "Cairo_400Regular",
    fontSize: 68,
    lineHeight: 78,
    letterSpacing: 0,
    color: "#FFFFFF",
  },
  second: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 68,
    lineHeight: 78,
    letterSpacing: 0,
    color: "#FFFFFF",
  },
  description: {
    width: 284,
    height: 52,
    marginTop:15,  
    left: 24,       
    fontSize: 14,
    lineHeight: 26,
    letterSpacing: 0,
    color: "#B9C1BE",
    opacity: 1,
  },
});