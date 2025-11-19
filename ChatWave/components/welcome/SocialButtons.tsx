import { Image, StyleSheet, TouchableOpacity, View, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// Google login imports
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import { GoogleAuthProvider, signInWithCredential } from 'firebase/auth';
import { useEffect } from "react";
import { auth } from "@/firebase/firebase";

// THIS MUST BE OUTSIDE THE COMPONENT (top level)
WebBrowser.maybeCompleteAuthSession();

type Props = {
  iconTheme?: "light" | "dark";   
};

const SocialButtons = ({ iconTheme }: Props) => {
  // show the icon based on the theme
  const appleIcon = iconTheme === "light" 
    ? require("../../assets/images/black.png")
    : require("../../assets/images/apple.png");

  // GOOGLE AUTH HOOK 

   const [request, response, promptAsync] = Google.useAuthRequest({
    expoClientId: process.env.EXPO_PUBLIC_GOOGLE_EXPO_CLIENT_ID,   
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
    androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    redirectUri: "https://auth.expo.io/@yourusername/yourapp",
  });

  useEffect(() => {
    if (response?.type === "success") {
      const { id_token } = response.params;
      const credential = GoogleAuthProvider.credential(id_token);
      signInWithCredential(auth, credential)
        .then((result) => {
          Alert.alert("Welcome!", `Hi ${result.user.displayName || "friend"} 👋`);
        })
        .catch((error) => {
          Alert.alert("Google Login Failed", error.message);
        });
    }
  }, [response]);


  return (
    <SafeAreaView style={styles.container}>
      {/* FACEBOOK */}
      <TouchableOpacity style={styles.button} onPress={() => Alert.alert("Facebook not implemented yet")}>
        <View style={styles.outerCircle}>
          <View style={styles.facebookInnerCircle}>
            <Image source={require("../../assets/images/facebook.png")} style={styles.facebookIcon} resizeMode="contain" />
          </View>
        </View>
      </TouchableOpacity>

      {/* GOOGLE  */}
      <TouchableOpacity
        style={styles.button}
        disabled={!request}   
        onPress={() => {
          promptAsync();  
        }}
      >
        <View style={styles.outerCircle}>
          <Image
            source={require("../../assets/images/google.png")}
            style={styles.googleIcon}
            resizeMode="contain"
          />
        </View>
      </TouchableOpacity>

      {/* APPLE */}
      <TouchableOpacity style={styles.button} onPress={() => Alert.alert("Apple login coming soon")}>
        <View style={styles.outerCircle}>
          <Image source={appleIcon} style={styles.appleIcon} resizeMode="contain" />
        </View>
      </TouchableOpacity>
    </SafeAreaView>
  );
};

export default SocialButtons;

// Your styles stay exactly the same
const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: 184,
    left: 95,
  },
  button: { width: 48, height: 48 },
  outerCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#A8B0AF",
    justifyContent: "center",
    alignItems: "center",
  },
  facebookInnerCircle: {
    width: 25,
    height: 25,
    borderRadius: 21,
    backgroundColor: "#1877F2",
    justifyContent: "center",
    alignItems: "center",
  },
  facebookIcon: { width: 10, height: 19 },
  appleIcon: { width: 20.22, height: 24 },
  googleIcon: { width: 23, height: 23 },
});