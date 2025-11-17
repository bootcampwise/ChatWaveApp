
import { Text, View, StyleSheet } from "react-native";

type Props = {
  title: string;               
  highlight?: string;          
  description?: string;       
  titleSize?: number;                   
};

export default function AuthHeader({
  title,
  highlight,
  description,
  titleSize = 18,

}: Props) {
  const beforeText = highlight ? title.split(highlight)[0] : title;
  const afterText = highlight ? title.split(highlight)[1] || "" : "";

  return (
    <View style={styles.container}>
      {/* Title with Underline */}
      <View style={styles.titleWrapper}>
        <Text style={[styles.title, { fontSize: titleSize }]}>
          {beforeText}
          {highlight && (
            <>
              <Text style={styles.highlightText}>{highlight}</Text>
              {/* Purple Underline */}
              <View style={styles.underline} />
            </>
          )}
          {afterText}
        </Text>
      </View>

      {/* Description */}
      {description && <Text style={styles.description}>{description}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    marginTop: 140,
    paddingHorizontal: 24,
  },
  titleWrapper: {
    position: "relative",
  },
  title: {
    fontFamily: "Cairo_700Bold",
    fontSize: 18,
    color: "black",
    textAlign: "center",
    lineHeight: 42,
    backgroundColor: "transparent",
  },
  highlightText: {
    color: "black",          
  },
  underline: {
    position: "absolute",
    bottom: 0,                  // Line thodi neeche
    left: 0,
    top:10,
    right: 3,
    width:50,
    height: 10,
    backgroundColor: "#9F4CE0", // Exact Figma color
    borderRadius: 4,
    opacity: 1,
    // Width automatically full highlight word ki hogi
  },
  description: {
    marginTop: 16,
    fontSize: 15,
    color: "#A1A1A1",
    textAlign: "center",
    lineHeight: 22,
    fontFamily: "Cairo_400Regular",
  },
});