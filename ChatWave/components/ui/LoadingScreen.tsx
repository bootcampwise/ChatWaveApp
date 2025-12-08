import { LinearGradient } from "expo-linear-gradient";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { Colors, Fonts } from "@/constants/Color";

export default function LoadingScreen() {
    return (
        <LinearGradient
            colors={[Colors.primary, Colors.black]}
            start={{ x: 1, y: 0 }}
            end={{ x: 0.2, y: 1 }}
            locations={[0, 0.8]}
            style={styles.container}
        >
            <View style={styles.content}>
                <ActivityIndicator size="large" color={Colors.white} />
                <Text style={styles.text}>Loading...</Text>
            </View>
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
    content: {
        alignItems: "center",
        gap: 15,
    },
    text: {
        color: Colors.white,
        fontSize: 16,
        fontFamily: Fonts.heading,
        fontWeight: "600",
        letterSpacing: 1,
    }
});
