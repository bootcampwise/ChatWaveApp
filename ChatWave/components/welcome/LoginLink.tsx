// File name: LoginLink.tsx (ya kuch bhi TouchableOpacity word ke bina)

import { StyleSheet, Text, TouchableOpacity as RNTouchableOpacity } from "react-native";
import { useFonts, Cairo_400Regular, Cairo_500Medium } from "@expo-google-fonts/cairo";
import { Link } from "expo-router";

const LoginLink = () => {
  const [fontsLoaded] = useFonts({
    Cairo_400Regular,
    Cairo_500Medium,
  });

  if (!fontsLoaded) return null;

  return (
    <RNTouchableOpacity style={styles.container} activeOpacity={0.7}>
      <Text style={styles.normalText}>
        Existing account? 
        <Link href= '/login'>
        <Text style={styles.boldText}> Log in</Text>
        </Link>
      </Text>
    </RNTouchableOpacity>
  );
};

export default LoginLink;

const styles = StyleSheet.create({
container: {
  width: 157,
  height: 14,     
  left: 109,
  marginTop: 30,
  
},
  normalText: { 
     fontSize: 14, 
    lineHeight:14,
     letterSpacing: 0.1, 
     color: "#8A8A8A"
  },
  boldText: { 
     fontSize: 14,
    lineHeight: 14,
     letterSpacing: 0.1, 
     color: "#FFFFFF" 
    },
});