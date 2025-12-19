import { useLocationMessage } from "@/hooks/components/useLocationMessage";
import { LocationMessageProps } from "@/types";
import React from "react";
import { Text, TouchableOpacity, View } from "react-native";

export const LocationMessage: React.FC<LocationMessageProps> = ({
  locationData,
  isSender,
}) => {
  const {
    handlePress,
    cardStyle,
    iconContainerStyle,
    iconStyle,
    contentStyle,
    labelStyle,
    textStyle,
  } = useLocationMessage(locationData, isSender);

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

