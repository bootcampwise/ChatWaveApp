import { Molle_400Regular_Italic, useFonts } from '@expo-google-fonts/molle';
import { Image, StyleSheet, Text, View } from "react-native";

const WelcomeHeader = () => {
    const [fontLoaded] = useFonts({
        Molle_400Regular_Italic
    });

    if (!fontLoaded) return null;

    return (
        <View style={styles.container}>
            <Image
                source={require('../../assets/images/header.png')}
                style={styles.logo}
                resizeMode="contain"
            />
            <Text style={styles.text}>ChatWave</Text>
        </View>
    );
};

export default WelcomeHeader;

const styles = StyleSheet.create({
    container: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        marginTop: 30,
        height:20,
        paddingHorizontal: 20,
    },
    logo: {
        width: 29,
        height: 27,
        marginRight: 8,
    },
    text: {
        color: "#FFFFFF",
        fontSize: 14,
        fontFamily: "Molle_400Regular_Italic",
        lineHeight: 14,
        letterSpacing: 0,
    },
});
