import { auth, db } from "@/firebase/firebase";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import { useRouter } from "expo-router";
import {
  GoogleAuthProvider,
  signInWithCredential,
  UserCredential,
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { Alert, Image, StyleSheet, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { FacebookAuthProvider } from "firebase/auth";
import { AccessToken, LoginManager } from "react-native-fbsdk-next";

type Props = {
  iconTheme?: "light" | "dark";
};

const SocialButtons = ({ iconTheme }: Props) => {
  const appleIcon =
    iconTheme === "light"
      ? require("../../assets/images/black.png")
      : require("../../assets/images/apple.png");

  const router = useRouter();
  const upsertUserProfile = async (
    userCredential: UserCredential,
    provider: "google" | "facebook"
  ) => {
    const user = userCredential.user;
    const displayName = user.displayName || user.email?.split("@")[0] || "User";
    const providerPhotoURL = user.photoURL || "";
    const email = user.email || "";

    const userRef = doc(db, "users", user.uid);
    const userDoc = await getDoc(userRef);

    let photoURL = providerPhotoURL;
    if (userDoc.exists()) {
      const existingData = userDoc.data();
      const existingPhotoURL = existingData.photoURL;

      if (existingPhotoURL && existingPhotoURL.trim() !== "") {
        const isCloudinaryUrl =
          existingPhotoURL.includes("cloudinary.com") ||
          existingPhotoURL.includes("res.cloudinary.com");
        const isProviderUrl =
          existingPhotoURL.includes("googleusercontent.com") ||
          existingPhotoURL.includes("fbcdn.net") ||
          existingPhotoURL.includes("facebook.com");

        if (
          isCloudinaryUrl ||
          (!isProviderUrl && existingPhotoURL !== providerPhotoURL)
        ) {
          photoURL = existingPhotoURL;
        }
      }
    }

    await setDoc(
      userRef,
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

  const googleLogin = async () => {
    try {
      await GoogleSignin.hasPlayServices({
        showPlayServicesUpdateDialog: true,
      });

      await GoogleSignin.signOut();

      const userInfo = await GoogleSignin.signIn();
      const idToken = userInfo.data?.idToken;
      if (!idToken) throw new Error("No idToken");

      const credential = GoogleAuthProvider.credential(idToken);
      const result = await signInWithCredential(auth, credential);
      await upsertUserProfile(result, "google");

      Alert.alert("Success", `Welcome ${result.user.displayName}!`);
      router.push("/Messages");
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "Google login failed";
      Alert.alert("Google Login Failed", errorMessage);
    }
  };

  const facebookLogin = async () => {
    try {
      const result = await LoginManager.logInWithPermissions([
        "public_profile",
        "email",
      ]);

      if (result.isCancelled) {
        throw new Error("User cancelled");
      }

      const data = await AccessToken.getCurrentAccessToken();
      if (!data) throw new Error("No access token");

      const credential = FacebookAuthProvider.credential(data.accessToken);
      const userCredential = await signInWithCredential(auth, credential);
      await upsertUserProfile(userCredential, "facebook");

      Alert.alert("Success ", `Welcome ${userCredential.user.displayName}!`);
      router.push("/Messages");
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "Facebook login failed";
      Alert.alert("Facebook Login Failed", errorMessage);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <TouchableOpacity style={styles.button} onPress={facebookLogin}>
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

      <TouchableOpacity style={styles.button} onPress={googleLogin}>
        <View style={styles.outerCircle}>
          <Image
            source={require("../../assets/images/google.png")}
            style={styles.googleIcon}
            resizeMode="contain"
          />
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.button}
        onPress={() => Alert.alert("Apple login coming soon")}
      >
        <View style={styles.outerCircle}>
          <Image
            source={appleIcon}
            style={styles.appleIcon}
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
    justifyContent: "center",
    width: "100%",
    gap: 20,
  },
  button: {
    width: 48,
    height: 48,
  },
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
    height: 19,
  },
  appleIcon: {
    width: 20.22,
    height: 24,
  },
  googleIcon: {
    width: 23,
    height: 23,
  },
});
