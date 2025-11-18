import { Text, TextInput, View, StyleSheet } from "react-native";
import { Controller, Control, FieldErrors, FieldValues } from "react-hook-form";

type Props = {
  label: string;
  name: string;
  control: Control<any>;    
  placeholder?: string;
  secureTextEntry?: boolean;
};

const LabeledInput = ({
  label,
  name,
  control,
  placeholder = "",
  secureTextEntry = false,
}: Props) => {

  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
        <View style={styles.container}>
          <Text style={styles.label}>{label}</Text>
          
          <TextInput
            style={[styles.input, error && styles.inputError]}
            placeholder={placeholder}
            value={value ?? ""}
            onChangeText={onChange}
            onBlur={onBlur}
            secureTextEntry={secureTextEntry}
            autoCapitalize="none"
            placeholderTextColor="#999"
          />
          
          {error && <Text style={styles.errorText}>{error.message}</Text>}
        </View>
      )}
    />
  );
};

export default LabeledInput;

const styles = StyleSheet.create({
  container: {
     height:58,
     marginBottom:10,
     marginTop:20
  },
  label: {
    color: "#43116A",        
    fontSize: 14,
    lineHeight:14,
    marginBottom: 8,
    fontWeight: "500",
  },
  input: {
    height: 50,
    borderBottomWidth: 1,
    borderColor: "#DDD",
    fontSize: 16,
    color: "#000",
    paddingHorizontal: 4,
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