import { LinearGradient } from "expo-linear-gradient";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

export default function LoadingScreen() {
    return (
        <LinearGradient
            colors={["#43116A", "#000000"]}
            start={{ x: 1, y: 0 }}
            end={{ x: 0.2, y: 1 }}
            locations={[0, 0.8]}
            style={styles.container}
        >
            <View style={styles.content}>
                <ActivityIndicator size="large" color="#FFFFFF" />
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
        color: "#FFFFFF",
        fontSize: 16,
        // Using system font fallback if Cairo is not loaded yet, 
        // but usually it should be loaded or we can wait.
        // Ideally we use the app's font.
        fontWeight: "600",
        letterSpacing: 1,
    }
});
