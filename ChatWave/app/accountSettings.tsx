import { auth, db } from "@/firebase/firebase";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { updateProfile } from "@/store/slices/authSlice";
import {
  Cairo_500Medium,
  Cairo_600SemiBold,
  useFonts,
} from "@expo-google-fonts/cairo";
import { useRouter } from "expo-router";
import { doc, getDoc } from "firebase/firestore";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function AccountSettings() {
  const [fontsLoaded] = useFonts({
    Cairo_500Medium,
    Cairo_600SemiBold,
  });
  const router = useRouter();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const currentUserId = auth.currentUser?.uid;

  // Form state
  const [userName, setUserName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [address, setAddress] = useState("");
  const [bio, setBio] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchUserData();
  }, []);

  const fetchUserData = async () => {
    try {
      setLoading(true);
      if (!currentUserId) {
        Alert.alert("Error", "User not logged in");
        router.back();
        return;
      }

      // Fetch latest user data from Firestore
      const userDocRef = doc(db, "users", currentUserId);
      const userDocSnap = await getDoc(userDocRef);

      if (userDocSnap.exists()) {
        const data = userDocSnap.data();
        setUserName(data.userName || "");
        setEmail(data.email || "");
        setPhoneNumber(data.phoneNumber || "");
        setAddress(data.address || "");
        setBio(data.bio || "");
      } else {
        // Fallback to Redux state
        setUserName(user?.userName || "");
        setEmail(user?.email || "");
        setPhoneNumber(user?.phoneNumber || "");
        setAddress(user?.address || "");
        setBio(user?.bio || "");
      }
    } catch (error) {
      console.error("Error fetching user data:", error);
      Alert.alert("Error", "Failed to load profile data");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!currentUserId) {
      Alert.alert("Error", "User not logged in");
      return;
    }

    // Validate userName
    if (!userName || userName.trim().length === 0) {
      Alert.alert("Error", "Display Name is required");
      return;
    }

    try {
      setSaving(true);
      const profileData = {
        userName: userName.trim(),
        phoneNumber: phoneNumber.trim() || null,
        address: address.trim() || null,
        bio: bio.trim() || null,
      };

      const result = await dispatch(
        updateProfile({ userId: currentUserId, profileData })
      ).unwrap();

      Alert.alert("Success", "Profile updated successfully!");
    } catch (error: any) {
      console.error("Error updating profile:", error);
      Alert.alert("Error", error || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  if (!fontsLoaded || loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#43116A" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.headerSafeArea} edges={["top"]}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Image
              source={require("../assets/images/arrow.png")}
              style={styles.backIcon}
            />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Account</Text>
          <View style={styles.headerPlaceholder} />
        </View>
      </SafeAreaView>

      {/* Content Card */}
      <View style={styles.contentCard}>
        <ScrollView
          style={styles.contentCardScroll}
          contentContainerStyle={styles.contentCardContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Display Name */}
          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>Display Name *</Text>
            <View style={styles.inputContainer}>
              <TextInput
                style={styles.fieldInput}
                value={userName}
                onChangeText={setUserName}
                placeholder="Enter your display name"
                placeholderTextColor="#B0B0B0"
              />
            </View>
          </View>

          {/* Email Address (Read-only) */}
          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>Email Address</Text>
            <View style={styles.inputContainer}>
              <TextInput
                style={[styles.fieldInput, styles.fieldInputReadOnly]}
                value={email}
                editable={false}
                placeholder="Email address"
                placeholderTextColor="#B0B0B0"
              />
            </View>
            <Text style={styles.readOnlyNote}>Email cannot be changed</Text>
          </View>

          {/* Phone Number */}
          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>Phone Number</Text>
            <View style={styles.inputContainer}>
              <TextInput
                style={styles.fieldInput}
                value={phoneNumber}
                onChangeText={setPhoneNumber}
                placeholder="Enter your phone number"
                placeholderTextColor="#B0B0B0"
                keyboardType="phone-pad"
              />
            </View>
          </View>

          {/* Address */}
          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>Address</Text>
            <View style={styles.inputContainer}>
              <TextInput
                style={[styles.fieldInput, styles.fieldInputMultiline]}
                value={address}
                onChangeText={setAddress}
                placeholder="Enter your address"
                placeholderTextColor="#B0B0B0"
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />
            </View>
          </View>

          {/* Bio */}
          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>Bio</Text>
            <View style={styles.inputContainer}>
              <TextInput
                style={[styles.fieldInput, styles.fieldInputMultiline]}
                value={bio}
                onChangeText={setBio}
                placeholder="Tell us about yourself"
                placeholderTextColor="#B0B0B0"
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                maxLength={139}
              />
            </View>
            <View style={styles.charCountContainer}>
              <Text style={styles.charCount}>{bio.length}/139</Text>
            </View>
          </View>

          {/* Save Button */}
          <TouchableOpacity
            style={[styles.saveButton, saving && styles.saveButtonDisabled]}
            onPress={handleSave}
            disabled={saving}
            activeOpacity={0.8}
          >
            {saving ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.saveButtonText}>Save Changes</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
  },
  headerSafeArea: {
    backgroundColor: "#000000",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    height: 135,
    position: "relative",
  },
  backButton: {
    position: "absolute",
    left: 20,
    top: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
    width: 40,
  },
  backIcon: {
    width: 20,
    height: 20,
    tintColor: "#FFFFFF",
    resizeMode: "contain",
  },
  headerTitle: {
    fontSize: 20,
    lineHeight: 20,
    fontFamily: "Cairo_600SemiBold",
    fontWeight: "bold",
    color: "#FFFFFF",
    textAlign: "center",
  },
  headerPlaceholder: {
    position: "absolute",
    right: 20,
    width: 40,
  },
  contentCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
    marginTop: -20,
    overflow: "hidden",
  },
  contentCardScroll: {
    flex: 1,
  },
  contentCardContent: {
    padding: 24,
    paddingTop: 50,
    paddingBottom: 40,
  },
  fieldContainer: {
    marginBottom: 28,
  },
  fieldLabel: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 14,
    color: "#797C7B",
    marginBottom: 10,
    fontWeight: "bold",
    lineHeight: 14,
  },
  inputContainer: {
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5E5E5",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  fieldInput: {
    fontFamily: "Cairo_500Medium",
    fontSize: 16,
    // fontWeight: "bold",
    lineHeight: 20,
    fontWeight:"500",
    color: "#000E08",
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 52,
  },
  fieldInputReadOnly: {
    backgroundColor: "#F8F8F8",
    color: "#797C7B",
  },
  fieldInputMultiline: {
    minHeight: 110,
    paddingTop: 14,
    paddingBottom: 14,
  },
  readOnlyNote: {
    fontFamily: "Cairo_500Medium",
    fontSize: 11,
    color: "#B0B0B0",
    marginTop: 6,
    fontStyle: "italic",
    paddingLeft: 4,
  },
  charCountContainer: {
    alignItems: "flex-end",
    marginTop: 6,
  },
  charCount: {
    fontFamily: "Cairo_500Medium",
    fontSize: 12,
    color: "#797C7B",
  },
  saveButton: {
    backgroundColor: "#43116A",
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 32,
    shadowColor: "#43116A",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
    letterSpacing: 0.5,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
  },
});

