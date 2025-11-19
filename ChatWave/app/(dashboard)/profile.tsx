import Spacer from "@/components/Spacer"
import ThemedText from "@/components/ThemedText"
import ThemedView from "@/components/ThemedView"
import { useAppDispatch } from "@/hooks/redux"
import { doLogout } from "@/store/slices/authSlice"
import { StyleSheet, Text, TouchableOpacity } from "react-native"


const Profile = ()=>{
    const dispatch = useAppDispatch();

    const handleLogout = ()=>{
         dispatch(doLogout())
    }

    return(
        <ThemedView style={styles.container}>
            <ThemedText title={true}>You Email</ThemedText>
            <Spacer/>
            <ThemedText title={false}>
                Go to Home Page
            </ThemedText>
            <TouchableOpacity onPress={handleLogout}>
                <Text>Logout</Text>
            </TouchableOpacity>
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