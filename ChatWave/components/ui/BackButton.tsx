import { useRouter } from "expo-router";
import { Image, StyleSheet, TouchableOpacity } from "react-native";
import { Colors } from "@/constants/Color";

const BackButton = () => {
    const router = useRouter();

    return (
        <TouchableOpacity
            onPress={() => router.back()}
            style={styles.container}
            activeOpacity={0.7}
        >
            <Image
                source={require("../../assets/images/arrow.png")}
                style={styles.icon}
                resizeMode="contain"
            />
        </TouchableOpacity>
    );
};

export default BackButton;

const styles = StyleSheet.create({
    container: {
        position: "absolute",
        width: 24,
        height: 24,
        top: 61,
        left: 24,
        zIndex: 50,
        // transform: [{ rotate: "-90deg" }],
        justifyContent: 'center',
        alignItems: 'center',
    },
    icon: {
        width: 16,
        height: 16,
        tintColor: Colors.text,
        
    }
});
