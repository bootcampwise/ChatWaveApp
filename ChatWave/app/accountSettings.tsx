import { Colors, Fonts } from "@/constants/Color";
import { useAccountSettings } from "@/hooks/screens/useAccountSettings";
import { useRouter } from "expo-router";
import React from "react";
import { Controller } from "react-hook-form";
import {
  ActivityIndicator,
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
  const router = useRouter();
  const {
    loading,
    control,
    handleSubmit,
    watch,
    isSubmitting,
    bioValue,
    onSubmit,
  } = useAccountSettings();


  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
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
              <Controller
                control={control}
                name="userName"
                render={({ field: { value, onChange } }) => (
                  <TextInput
                    style={styles.fieldInput}
                    value={value}
                    onChangeText={onChange}
                    placeholder="Enter your display name"
                    placeholderTextColor={Colors.textMuted}
                    autoCapitalize="words"
                  />
                )}
              />
            </View>
          </View>

          {/* Phone Number */}
          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>Phone Number</Text>
            <View style={styles.inputContainer}>
              <Controller
                control={control}
                name="phoneNumber"
                render={({ field: { value, onChange } }) => (
                  <TextInput
                    style={styles.fieldInput}
                    value={value}
                    onChangeText={onChange}
                    placeholder="Enter your phone number"
                    placeholderTextColor={Colors.textMuted}
                    keyboardType="phone-pad"
                  />
                )}
              />
            </View>
          </View>

          {/* Address */}
          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>Address</Text>
            <View style={styles.inputContainer}>
              <Controller
                control={control}
                name="address"
                render={({ field: { value, onChange } }) => (
                  <TextInput
                    style={[styles.fieldInput, styles.fieldInputMultiline]}
                    value={value}
                    onChangeText={onChange}
                    placeholder="Enter your address"
                    placeholderTextColor={Colors.textMuted}
                    multiline
                    numberOfLines={3}
                    textAlignVertical="top"
                  />
                )}
              />
            </View>
          </View>

          {/* Bio */}
          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>Bio</Text>
            <View style={styles.inputContainer}>
              <Controller
                control={control}
                name="bio"
                render={({ field: { value, onChange } }) => (
                  <TextInput
                    style={[styles.fieldInput, styles.fieldInputMultiline]}
                    value={value}
                    onChangeText={onChange}
                    placeholder="Tell us about yourself"
                    placeholderTextColor={Colors.textMuted}
                    multiline
                    numberOfLines={4}
                    textAlignVertical="top"
                    maxLength={139}
                  />
                )}
              />
            </View>
            <View style={styles.charCountContainer}>
              <Text style={styles.charCount}>{(bioValue?.length || 0)}/139</Text>
            </View>
          </View>

          {/* Save Button */}
          <TouchableOpacity
            style={[styles.saveButton, isSubmitting && styles.saveButtonDisabled]}
            onPress={handleSubmit(onSubmit)}
            disabled={isSubmitting}
            activeOpacity={0.8}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color={Colors.white} />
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
    backgroundColor: Colors.black,
  },
  headerSafeArea: {
    backgroundColor: Colors.black,
  },
  header: {
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 24,
    height: 135,
    position: "relative",
  },
  backButton: {
    position: "absolute",
    left: 10,
    top: 0,
    bottom: 0,
    width: 44,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
  },
  backIcon: {
    width: 20,
    height: 20,
    tintColor: Colors.white,
    resizeMode: "contain",
  },
  headerTitle: {
    fontSize: 20,
    lineHeight: 20,
    fontFamily: Fonts.subheading,
    fontWeight: "600",
    color: Colors.white,
    textAlign: "center",
  },
  headerPlaceholder: {
    position: "absolute",
    right: 20,
    width: 40,
  },
  contentCard: {
    flex: 1,
    backgroundColor: Colors.white,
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
    fontFamily: Fonts.subheading,
    fontSize: 14,
    color: Colors.primary,
    marginBottom: 10,
    fontWeight: "500",
    lineHeight: 18,
  },
  inputContainer: {
    borderRadius: 12,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  fieldInput: {
    fontFamily: Fonts.body,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: "500",
    color: Colors.text,
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 52,
  },
  fieldInputMultiline: {
    minHeight: 110,
    paddingTop: 14,
    paddingBottom: 14,
  },
  charCountContainer: {
    alignItems: "flex-end",
    marginTop: 6,
  },
  charCount: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.textMuted,
  },
  saveButton: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 32,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    fontFamily: Fonts.subheading,
    fontSize: 16,
    fontWeight: "600",
    color: Colors.white,
    letterSpacing: 0.5,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: Colors.white,
  },
});

