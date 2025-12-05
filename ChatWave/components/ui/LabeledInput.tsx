import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Control, Controller } from "react-hook-form";
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";

type Props = {
  label: string;
  name: string;
  control: Control<any>;
  placeholder?: string;
  secureTextEntry?: boolean; // if true, enable eye toggle
};

const LabeledInput = ({
  label,
  name,
  control,
  placeholder = "",
  secureTextEntry = false,
}: Props) => {
  const [isVisible, setIsVisible] = useState(false);

  const togglePassword = () => setIsVisible(!isVisible);

  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
        <View style={styles.container}>
          <Text style={styles.label}>{label}</Text>

          <View style={styles.inputWrapper}>
            <TextInput
              style={[styles.input, error && styles.inputError]}
              placeholder={placeholder}
              value={value ?? ""}
              onChangeText={onChange}
              onBlur={onBlur}
              secureTextEntry={secureTextEntry && !isVisible}
              autoCapitalize="none"
              placeholderTextColor="#999"
            />

            {secureTextEntry && (
              <TouchableOpacity onPress={togglePassword} style={styles.eyeButton}>
                <Ionicons
                  name={isVisible ? "eye-off" : "eye"}
                  size={22}
                  color="#555"
                />
              </TouchableOpacity>
            )}
          </View>

          {error && <Text style={styles.errorText}>{error.message}</Text>}
        </View>
      )}
    />
  );
};

export default LabeledInput;

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  label: {
    color: "#43116A",
    fontSize: 14,
    marginBottom: 8,
    fontWeight: "500",
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderColor: "#DDD",
  },
  input: {
    flex: 1,
    height: 50,
    fontSize: 16,
    color: "#000",
    paddingHorizontal: 4,
  },
  eyeButton: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  inputError: {
    borderColor: "#FF3B30",
  },
  errorText: {
    color: "#FF3B30",
    fontSize: 12,
    marginTop: 4,
  },
});
