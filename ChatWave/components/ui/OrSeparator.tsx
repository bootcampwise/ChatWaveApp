import { Colors, Fonts } from "@/constants/Color";
import { StyleSheet, Text, View } from "react-native";

export default function OrSeperator() {
  return (
    <View style={styles.orContainer}>
      <View style={styles.line} />
      <Text style={styles.orText}>OR</Text>
      <View style={styles.line} />
    </View>
  );
}

const styles = StyleSheet.create({
  orContainer: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    marginTop: 20,
  },
  line: {
    flex: 1,
    height: 0,
    borderWidth: 0.5,
    borderColor: Colors.border,
    opacity: 0.8,
  },
  orText: {
    marginHorizontal: 16,
    fontSize: 16,
    lineHeight: 20,
    letterSpacing: 0.1,
    color: Colors.textMuted,
    fontFamily: Fonts.body,
  },
});
