import { useRouter } from "expo-router";
import { Alert, Image, StyleSheet, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
// Google login imports
import { auth, db } from "@/firebase/firebase";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import { GoogleAuthProvider, signInWithCredential, UserCredential } from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from "firebase/firestore";

// facebook login imports
import { FacebookAuthProvider } from 'firebase/auth';
import { AccessToken, LoginManager } from 'react-native-fbsdk-next';

type Props = {
  iconTheme?: "light" | "dark";
};

const SocialButtons = ({ iconTheme }: Props) => {
  // show the icon based on the theme
  const appleIcon = iconTheme === "light"
    ? require("../../assets/images/black.png")
    : require("../../assets/images/apple.png");

  const router = useRouter();
  const upsertUserProfile = async (userCredential: UserCredential, provider: "google" | "facebook") => {
    const user = userCredential.user;
    const displayName = user.displayName || user.email?.split("@")[0] || "User";
    const photoURL = user.photoURL || "";
    const email = user.email || "";

    await setDoc(
      doc(db, "users", user.uid),
      {
        userName: displayName,
        displayName,
        email,
        photoURL,
        provider,
        updatedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
      },
      { merge: true }
    );
  };

  // GOOGLE AUTH
  const googleLogin = async () => {
    try {
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });

      // Force account selection
      await GoogleSignin.signOut();

      const userInfo = await GoogleSignin.signIn();
      const idToken = userInfo.data?.idToken;
      if (!idToken) throw new Error('No idToken');

      const credential = GoogleAuthProvider.credential(idToken);
      const result = await signInWithCredential(auth, credential);
      await upsertUserProfile(result, "google");

      Alert.alert('Success', `Welcome ${result.user.displayName}!`);
      router.push('/settings');
    } catch (error: any) {
      Alert.alert('Google Login Failed', error.message);
    }
  };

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
      await upsertUserProfile(userCredential, "facebook");

      Alert.alert('Success ', `Welcome ${userCredential.user.displayName}!`);
      router.push('/settings');
    } catch (error: any) {
      Alert.alert('Facebook Login Failed', error.message);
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

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    gap: 20,
  },
  button: { 
    width: 48,
    height: 48 },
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
  facebookIcon: {
     width: 10,
    height: 19
   },
  appleIcon: { 
    width: 20.22,
    height: 24 
  },
  googleIcon: {
     width: 23,
    height: 23 
  },
});