import { Cairo_400Regular, Cairo_600SemiBold, useFonts } from "@expo-google-fonts/cairo";
import { StyleSheet, Text, View } from "react-native";

const WelcomeSubtitle = () => {
  const [fontLoaded] = useFonts({
    Cairo_400Regular,
    Cairo_600SemiBold,
  });
  

  if (!fontLoaded) return null;

  return (
    <View style={styles.container}>
      <Text style={styles.main}>
        Connect friends{"\n"}
        <Text style={styles.second}>easily & quickly</Text>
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
    width: "90%",
    alignSelf: "flex-start",
    paddingTop: 25, 
    paddingHorizontal: 24,
    opacity: 1,
  },
  main: {
    fontFamily: "Cairo_400Regular",
    fontSize: 68,
    lineHeight: 65,
    letterSpacing: 0,
    color: "#FFFFFF",
    flexWrap: "wrap",
  },
  second: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 68,
    lineHeight: 78,
    fontWeight:'bold',
    letterSpacing: 0,
    color: "#FFFFFF",
  },
  description: {
    width: "100%",
    // maxWidth: 284,
    marginTop: 15,
    fontSize: 16,
    lineHeight: 26,
    letterSpacing: 0,
    color: "#B9C1BE",
    opacity: 1,
  },
});