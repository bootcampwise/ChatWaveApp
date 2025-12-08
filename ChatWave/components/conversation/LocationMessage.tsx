import { Colors, Fonts } from "@/constants/Color";
import { LocationData } from "@/types";
import React from "react";
import { Linking, StyleSheet, Text, TouchableOpacity, View } from "react-native";

interface LocationMessageProps {
  locationData: LocationData;
  isSender: boolean;
}

export const LocationMessage: React.FC<LocationMessageProps> = ({
  locationData,
  isSender,
}) => {
  const handlePress = () => {
    const { latitude, longitude } = locationData;
    if (latitude && longitude) {
      const url = `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
      Linking.openURL(url).catch(() => {
        // Failed to open maps
      });
    }
  };

  const cardStyle = isSender
    ? styles.locationCardSender
    : styles.locationCardReceiver;
  const iconContainerStyle = isSender
    ? styles.locationIconContainerSender
    : styles.locationIconContainerReceiver;
  const iconStyle = isSender
    ? styles.locationIconSender
    : styles.locationIcon;
  const contentStyle = isSender
    ? styles.locationContentSender
    : styles.locationContent;
  const labelStyle = isSender
    ? styles.locationLabelSender
    : styles.locationLabel;
  const textStyle = isSender
    ? styles.locationTextSender
    : styles.locationText;

  return (
    <TouchableOpacity
      style={cardStyle}
      activeOpacity={0.85}
      onPress={handlePress}
    >
      <View style={iconContainerStyle}>
        <Text style={iconStyle}>📍</Text>
      </View>
      <View style={contentStyle}>
        <Text style={labelStyle}>
          {isSender ? "Location" : "Shared Location"}
        </Text>
        <Text style={textStyle}>Tap to open in Maps</Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  locationCardReceiver: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderTopLeftRadius: 0,
    padding: 16,
    maxWidth: 250,
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 6,
    marginLeft: 4,
  },
  locationIconContainerReceiver: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: Colors.primary,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    elevation: 3,
  },
  locationIcon: {
    fontSize: 28,
    color: Colors.white,
  },
  locationContent: {
    flex: 1,
  },
  locationLabel: {
    fontFamily: Fonts.heading,
    fontSize: 16,
    fontWeight: "700",
    color: Colors.text,
    marginBottom: 4,
  },
  locationText: {
    fontFamily: Fonts.bodyAlt,
    fontSize: 14,
    color: Colors.primary,
    opacity: 0.85,
  },
  locationCardSender: {
    backgroundColor: Colors.primary,
    borderRadius: 16,
    borderTopRightRadius: 0,
    padding: 16,
    maxWidth: 250,
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-end",
    marginVertical: 6,
    marginRight: 4,
  },
  locationIconContainerSender: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: Colors.white,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  locationIconSender: {
    fontSize: 28,
    color: Colors.primary,
  },
  locationContentSender: {
    flex: 1,
  },
  locationLabelSender: {
    fontFamily: Fonts.heading,
    fontSize: 16,
    fontWeight: "700",
    color: Colors.white,
    marginBottom: 4,
  },
  locationTextSender: {
    fontFamily: Fonts.bodyAlt,
    fontSize: 14,
    color: Colors.white,
    opacity: 0.85,
  },
});

