import { Colors, Fonts } from "@/constants/Color";
import { LocationData } from "@/types";
import { Linking, StyleSheet } from "react-native";

const styles = StyleSheet.create({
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
  locationIconContainerSender: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: Colors.white,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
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
  locationIconSender: {
    fontSize: 28,
    color: Colors.primary,
  },
  locationIcon: {
    fontSize: 28,
    color: Colors.white,
  },
  locationContentSender: {
    flex: 1,
  },
  locationContent: {
    flex: 1,
  },
  locationLabelSender: {
    fontFamily: Fonts.heading,
    fontSize: 16,
    fontWeight: "700",
    color: Colors.white,
    marginBottom: 4,
  },
  locationLabel: {
    fontFamily: Fonts.heading,
    fontSize: 16,
    fontWeight: "700",
    color: Colors.text,
    marginBottom: 4,
  },
  locationTextSender: {
    fontFamily: Fonts.bodyAlt,
    fontSize: 14,
    color: Colors.white,
    opacity: 0.85,
  },
  locationText: {
    fontFamily: Fonts.bodyAlt,
    fontSize: 14,
    color: Colors.primary,
    opacity: 0.85,
  },
});

export const useLocationMessage = (
  locationData: LocationData,
  isSender: boolean
) => {
  const handlePress = () => {
    const { latitude, longitude } = locationData;
    if (latitude && longitude) {
      const url = `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
      Linking.openURL(url).catch(() => {});
    }
  };

  const cardStyle = isSender
    ? styles.locationCardSender
    : styles.locationCardReceiver;
  const iconContainerStyle = isSender
    ? styles.locationIconContainerSender
    : styles.locationIconContainerReceiver;
  const iconStyle = isSender ? styles.locationIconSender : styles.locationIcon;
  const contentStyle = isSender
    ? styles.locationContentSender
    : styles.locationContent;
  const labelStyle = isSender
    ? styles.locationLabelSender
    : styles.locationLabel;
  const textStyle = isSender ? styles.locationTextSender : styles.locationText;

  return {
    handlePress,
    cardStyle,
    iconContainerStyle,
    iconStyle,
    contentStyle,
    labelStyle,
    textStyle,
  };
};
