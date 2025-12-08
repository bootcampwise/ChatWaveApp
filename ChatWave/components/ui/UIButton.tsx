// components/ui/UiButton.tsx
import { Colors, Fonts } from "@/constants/Color";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity } from "react-native";

type Props = {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
};

const UiButton = ({
  title,
  onPress,
  disabled = false,
  loading = false,
}: Props) => {
  return (
    <TouchableOpacity
      style={[
        styles.button,
        disabled || loading ? styles.disabled : styles.active,
      ]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator color={Colors.white} size="small" />
      ) : (
        <Text style={[styles.text, disabled && styles.disabledText]}>
          {title}
        </Text>
      )}
    </TouchableOpacity>
  );
};

export default UiButton;

const styles = StyleSheet.create({
  button: {
    height: 48,
    minWidth: 200,
    paddingHorizontal: 16,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },

  active: {
    backgroundColor: Colors.primary,   
  },

  disabled: {
    backgroundColor: Colors.surfaceAlt,  
  },

  text: {
    color: Colors.white,            
    fontSize: 16,
    fontWeight: "600",
    fontFamily: Fonts.heading,
  },

  disabledText: {
    color: Colors.textMuted,             // disabled state → grey text
  },
});