import { Colors, Fonts } from "@/constants/Color";
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Control, Controller, FieldValues, Path } from "react-hook-form";
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

type Props<T extends FieldValues = FieldValues> = {
  label: string;
  name: Path<T>;
  control: Control<T>;
  placeholder?: string;
  secureTextEntry?: boolean;
};

const LabeledInput = <T extends FieldValues = FieldValues>({
  label,
  name,
  control,
  placeholder = "",
  secureTextEntry = false,
}: Props<T>) => {
  const [isVisible, setIsVisible] = useState(false);

  const togglePassword = () => setIsVisible(!isVisible);

  return (
    <Controller
      control={control}
      name={name}
      render={({
        field: { onChange, onBlur, value },
        fieldState: { error },
      }) => (
        <View style={styles.container}>
          <Text style={styles.label}>{label}</Text>

          <View style={[styles.inputWrapper, error && styles.inputError]}>
            <TextInput
              style={styles.input}
              placeholder={placeholder}
              value={value ?? ""}
              onChangeText={onChange}
              onBlur={onBlur}
              secureTextEntry={secureTextEntry && !isVisible}
              autoCapitalize="none"
              placeholderTextColor={Colors.textMuted}
            />

            {secureTextEntry && (
              <TouchableOpacity
                onPress={togglePassword}
                style={styles.eyeButton}
              >
                <Ionicons
                  name={isVisible ? "eye-off" : "eye"}
                  size={22}
                  color={Colors.textMuted}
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
    color: Colors.primary,
    fontSize: 14,
    lineHeight: 18,
    marginBottom: 8,
    fontWeight: "500",
    fontFamily: Fonts.body,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderColor: Colors.border,
  },
  input: {
    flex: 1,
    height: 50,
    fontSize: 16,
    lineHeight: 20,
    color: Colors.text,
    paddingHorizontal: 4,
    fontFamily: Fonts.body,
  },
  eyeButton: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  inputError: {
    borderColor: Colors.danger,
  },
  errorText: {
    color: Colors.danger,
    fontSize: 12,
    lineHeight: 16,
    marginTop: 4,
    fontFamily: Fonts.body,
  },
});
