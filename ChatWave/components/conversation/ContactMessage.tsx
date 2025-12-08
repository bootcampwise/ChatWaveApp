import { Colors, Fonts } from "@/constants/Color";
import { ContactData } from "@/types";
import React from "react";
import { Image, Linking, StyleSheet, Text, TouchableOpacity, View } from "react-native";

interface ContactMessageProps {
  contactData: ContactData;
}

export const ContactMessage: React.FC<ContactMessageProps> = ({ contactData }) => {
  const handlePhonePress = (phone: string) => {
    Linking.openURL(`tel:${phone}`).catch(() => {
      // Failed to open phone
    });
  };

  const handleEmailPress = (email: string) => {
    Linking.openURL(`mailto:${email}`).catch(() => {
      // Failed to open email
    });
  };

  return (
    <View style={styles.contactCard}>
      <View style={styles.contactCardHeader}>
        {contactData.imageUri ? (
          <Image source={{ uri: contactData.imageUri }} style={styles.contactAvatar} />
        ) : (
          <View style={styles.contactAvatarPlaceholder}>
            <Text style={styles.contactAvatarText}>
              {contactData.name.charAt(0).toUpperCase()}
            </Text>
          </View>
        )}
        <View style={styles.contactNameContainer}>
          <Text style={styles.contactName}>{contactData.name}</Text>
        </View>
      </View>

      {contactData.phoneNumbers && contactData.phoneNumbers.length > 0 && (
        <TouchableOpacity
          style={styles.contactPhoneRow}
          activeOpacity={0.7}
          onPress={() => handlePhonePress(contactData.phoneNumbers[0])}
        >
          <Text style={styles.contactPhoneText}>
            {contactData.phoneNumbers[0]}
          </Text>
        </TouchableOpacity>
      )}

      {contactData.emails && contactData.emails.length > 0 && (
        <TouchableOpacity
          style={styles.contactEmailRow}
          activeOpacity={0.7}
          onPress={() => handleEmailPress(contactData.emails[0])}
        >
          <Text style={styles.contactEmailText}>
            {contactData.emails[0]}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  contactCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderTopLeftRadius: 0,
    padding: 0,
    width: 250,
    overflow: "hidden",
  },
  contactCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
  },
  contactAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    marginRight: 12,
  },
  contactAvatarPlaceholder: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primary,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  contactAvatarText: {
    color: Colors.white,
    fontSize: 24,
    fontWeight: "600",
  },
  contactNameContainer: {
    flex: 1,
    justifyContent: "center",
  },
  contactName: {
    fontFamily: Fonts.heading,
    fontSize: 14,
    fontWeight: "600",
    color: Colors.text,
    lineHeight: 18,
  },
  contactPhoneRow: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    paddingTop: 4,
  },
  contactPhoneText: {
    fontFamily: Fonts.bodyAlt,
    fontSize: 14,
    color: Colors.primary,
    fontWeight: "400",
  },
  contactEmailRow: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    paddingTop: 4,
  },
  contactEmailText: {
    fontFamily: Fonts.bodyAlt,
    fontSize: 14,
    color: Colors.primary,
    fontWeight: "400",
  },
});

