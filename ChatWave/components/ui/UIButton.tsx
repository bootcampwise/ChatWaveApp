// components/ui/UiButton.tsx
import { ActivityIndicator, Text, TouchableOpacity, StyleSheet } from "react-native";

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
        <ActivityIndicator color="#FFFFFF" size="small" />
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
    width: 320,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },

  active: {
    backgroundColor: "#43116A",   
  },

  disabled: {
    backgroundColor: "#F3F6F6",  
  },

  text: {
    color: "#FFFFFF",            
    fontSize: 16,
    fontWeight: "600",
    fontFamily: "Cairo_600SemiBold",
  },

  disabledText: {
    color: "#797C7B",             // disabled state → grey text
  },
});