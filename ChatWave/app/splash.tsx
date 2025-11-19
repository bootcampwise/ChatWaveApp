// app/splash.tsx
import { View, ActivityIndicator, Image } from "react-native";
export default function SplashScreen() {
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#000" }}>
      <Image 
        source={require("../assets/images/Splash.png")} 
        style={{ width: 120, height: 120, marginBottom: 20 }}
        resizeMode="contain"
      />
      {/* <ActivityIndicator size="large" color="#fff" /> */}
    </View>
  );
}