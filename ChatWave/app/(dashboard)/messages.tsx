import Spacer from "@/components/Spacer"
import ThemedText from "@/components/ThemedText"
import ThemedView from "@/components/ThemedView"
import { useAppDispatch, useAppSelector } from "@/hooks/redux"
import { doLogout } from "@/store/slices/authSlice"
import { useRouter } from "expo-router"
import { useEffect } from "react"
import { StyleSheet, Text, TouchableOpacity } from "react-native"


const Messages = ()=>{
    const dispatch = useAppDispatch();
    const router = useRouter();
    const { isLoggedIn } = useAppSelector((state) => state.auth);

    useEffect(() => {
        if (!isLoggedIn) {
            router.replace("/");
        }
    }, [isLoggedIn, router]);

    const handleLogout = async ()=>{
         await dispatch(doLogout())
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

export default Messages

const styles = StyleSheet.create({
    container :{
        flex: 1,
        justifyContent:"center",
        alignItems:'center'
    }
})