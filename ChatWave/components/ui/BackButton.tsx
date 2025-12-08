import { Colors } from "@/constants/Color";
import { useRouter } from "expo-router";
import { Image, StyleSheet, TouchableOpacity } from "react-native";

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
        width: 44,
        height: 44,
        top: 16,
        left: 16,
        zIndex: 50,
        justifyContent: "center",
        alignItems: "center",
    },
    icon: {
        width: 20,
        height: 20,
        tintColor: Colors.text,
        resizeMode: "contain",
    }
});
