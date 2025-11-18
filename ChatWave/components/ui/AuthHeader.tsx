
import { Text, View, StyleSheet } from "react-native";

type Props = {
  title: string;
  highlight?: string;
  description?: string;
  titleSize?: number;
};

export default function AuthHeader({
  title,
  highlight = "",
  description,
  titleSize = 18,
}: Props) {
  if (!highlight || !title.includes(highlight)) {
    return (
      <View style={styles.container}>
        <Text style={[styles.title, { fontSize: titleSize }]}>{title}</Text>
        {description && <Text style={styles.description}>{description}</Text>}
      </View>
    );
  }

  const beforeText = title.split(highlight)[0];
  const afterText = title.split(highlight)[1] || "";

  // Detect which word is highlighted and apply different underline position
  const isLogIn = highlight.trim() === "Log in";
  const isEmail = highlight.trim() === "Email";


  const underlineStyle = [
    styles.underline,
    isLogIn && styles.underlineLogIn,
    isEmail && styles.underlineEmail,
   
  ];

  return (
    <View style={styles.container}>
      {/* Underline  */}
      <View style={underlineStyle} pointerEvents="none" />

      {/* Actual text  */}
      <Text style={[styles.title, { fontSize: titleSize }]}>
        {beforeText}
        <Text style={styles.highlightText}>{highlight}</Text>
        {afterText}
      </Text>

      {description && <Text style={styles.description}>{description}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    marginTop: 100,
    paddingHorizontal: 31,
  },
  title: {
    fontFamily: "Cairo_700Bold",
    fontSize: 18,
    color: "#000000",
    fontWeight: "bold",
    textAlign: "center",
    lineHeight: 26,
    backgroundColor: "transparent",
    zIndex: 2,
    position: "relative",
  },
  highlightText: {
    color: "#000000",
  },
  underline: {
    position: "absolute",
    height: 8,
    backgroundColor: "#9F4CE0",
    borderRadius: 1,
    zIndex: 1,
  },

  // Email ke liye
  underlineEmail: {
    left: 210,
    top: 15,
    width: 50,
  },

  // Log in ke liye
  underlineLogIn: {
    left: 110,
    top: 15,
    width: 50,
  },

  description: {
    marginTop: 20,
    width: 293,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0.1,
    color: "#666666",
    textAlign: "center",
    fontFamily: "Cairo_400Regular",
  },
});