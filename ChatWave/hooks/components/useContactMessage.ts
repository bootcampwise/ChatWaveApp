import { Linking } from "react-native";

export const useContactMessage = () => {
  const handlePhonePress = (phone: string) => {
    Linking.openURL(`tel:${phone}`).catch(() => {});
  };

  const handleEmailPress = (email: string) => {
    Linking.openURL(`mailto:${email}`).catch(() => {});
  };

  return {
    handlePhonePress,
    handleEmailPress,
  };
};
