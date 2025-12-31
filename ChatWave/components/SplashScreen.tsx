import { Image, View } from "react-native";

const SplashScreen = () => {
  return (
    <View>
      <Image source={require("../assets/images/splashLogo.png")} />
    </View>
  );
};

export default SplashScreen;
