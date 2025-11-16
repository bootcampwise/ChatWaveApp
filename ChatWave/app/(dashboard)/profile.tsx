import Spacer from "@/components/Spacer"
import ThemedText from "@/components/ThemedText"
import ThemedView from "@/components/ThemedView"
import { StyleSheet } from "react-native"


const Profile = ()=>{
    return(
        <ThemedView style={styles.container}>
            <ThemedText title={true}>You Email</ThemedText>
            <Spacer/>
            <ThemedText title={false}>
                Go to Home Page
            </ThemedText>
        </ThemedView>
    )
}

export default Profile;

const styles = StyleSheet.create({
    container :{
        flex: 1,
        justifyContent:"center",
        alignItems:'center'
    }
})