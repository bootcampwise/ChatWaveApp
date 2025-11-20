import { Image, StyleSheet, TouchableOpacity, View, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useEffect } from "react";
import { useRouter } from "expo-router";
// Google login imports
import {GoogleSignin} from "@react-native-google-signin/google-signin"
import { GoogleAuthProvider , signInWithCredential } from 'firebase/auth';
import { auth } from "@/firebase/firebase";



// facebook login imports
import { LoginManager, AccessToken } from 'react-native-fbsdk-next';
import { FacebookAuthProvider} from 'firebase/auth';


type Props = {
  iconTheme?: "light" | "dark";   
};

const SocialButtons = ({ iconTheme }: Props) => {
  // show the icon based on the theme
  const appleIcon = iconTheme === "light" 
    ? require("../../assets/images/black.png")
    : require("../../assets/images/apple.png");

    const router = useRouter();

  // GOOGLE AUTH
  const googleLogin = async()=>{
    try {
        await GoogleSignin.hasPlayServices();
        const userInfo = await GoogleSignin.signIn(); // open popup and get toke 
        // console.log("userinfo" , userInfo)
        const idToken = userInfo.data?.idToken
        if (!idToken) throw new Error('No idToken');

        const credential = GoogleAuthProvider.credential(idToken);
        const result = await signInWithCredential(auth, credential);
       Alert.alert('Success ', `Welcome ${result.user.displayName}!`);
       router.push('/(dashboard)/home')

    } catch (error: any) {
    if (error.code === 'DEVELOPER_ERROR') {
      Alert.alert('Error', 'SHA-1 missing or wrong in Google Cloud Console');
    } else {
      Alert.alert('Google Login Failed', error.message);
    }
    console.log('Google error:', error);
  
};
  }



  // Facebook Login
const facebookLogin = async () => {
  try {
    const result = await LoginManager.logInWithPermissions(['public_profile', 'email']);

    if (result.isCancelled) {
      throw new Error('User cancelled');
    }

    const data = await AccessToken.getCurrentAccessToken();
    if (!data) throw new Error('No access token');

    const credential = FacebookAuthProvider.credential(data.accessToken);
    const userCredential = await signInWithCredential(auth, credential);

    Alert.alert('Success ', `Welcome ${userCredential.user.displayName}!`);
    router.push('/(dashboard)/home');
  } catch (error: any) {
    Alert.alert('Facebook Login Failed', error.message);
    console.log("facebook login failed" , error.message)
  }
};

  return (
    <SafeAreaView style={styles.container}>
      {/* FACEBOOK */}
      <TouchableOpacity style={styles.button} onPress={facebookLogin} >
        <View style={styles.outerCircle}>
          <View style={styles.facebookInnerCircle}>
            <Image source={require("../../assets/images/facebook.png")} style={styles.facebookIcon} resizeMode="contain" />
          </View>
        </View>
      </TouchableOpacity>

      {/* GOOGLE  */}
      <TouchableOpacity
        style={styles.button}
        onPress={googleLogin}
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