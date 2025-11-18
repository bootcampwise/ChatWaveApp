import { Image, StyleSheet, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";


type Props = {
  iconTheme?: "light" | "dark";   
};

const SocialButtons = ({iconTheme}: Props) => {
  const appleIcon = iconTheme === "light" 
    ? require("../../assets/images/black.png")
    : require("../../assets/images/apple.png");
  return (
    <SafeAreaView style={styles.container}>
      {/* FACEBOOK */}
      <TouchableOpacity style={styles.button}>
        <View style={styles.outerCircle}>
          <View style={styles.facebookInnerCircle}>
            <Image
              source={require("../../assets/images/facebook.png")}
              style={styles.facebookIcon}
              resizeMode="contain"
            />
          </View>
        </View>
      </TouchableOpacity>

      {/* GOOGLE */}
      <TouchableOpacity style={styles.button}>
        <View style={styles.outerCircle}>
          <Image
            source={require("../../assets/images/google.png")}
            style={styles.googleIcon}
            resizeMode="contain"
          />
        </View>
      </TouchableOpacity>

      {/* APPLE */}
      <TouchableOpacity style={styles.button}>
        <View style={styles.outerCircle}>
          <Image
            source={appleIcon}
            style={styles.appleIcon }
            resizeMode="contain"
            
          />
        </View>
      </TouchableOpacity>
    </SafeAreaView>
  );
};

export default SocialButtons;

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: 184,
    // height:48,
    left: 95,
  },

  button: {
    width: 48,
    height: 48,
  },

  // Outer circle for all three buttons
  outerCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#A8B0AF",
    justifyContent: "center",
    alignItems: "center",
  },

  // Facebook inner blue circle
  facebookInnerCircle: {
    width: 25,
    height: 25,
    borderRadius: 21,
    backgroundColor: "#1877F2",
    justifyContent: "center",
    alignItems: "center",
  },

  // Icon sizes fixed
  facebookIcon: {
    width: 10,
    height: 19,
  },
  appleIcon:{
     width: 20.22,
     height: 24,

  },
  googleIcon:{
    width: 23,
    height: 23,
  }
});
