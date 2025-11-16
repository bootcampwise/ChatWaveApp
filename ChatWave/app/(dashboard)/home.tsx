import Spacer from "@/components/Spacer"
import ThemedText from "@/components/ThemedText"
import ThemedView from "@/components/ThemedView"
import { StyleSheet } from "react-native"


const Home = ()=>{
    return(
        <ThemedView style={styles.container}>
            <ThemedText title={true}>Welcome to chatwave</ThemedText>
            <Spacer/>
            <ThemedText title={false}>
                Go to chat page 
            </ThemedText>
        </ThemedView>
    )
}

export default  Home;

const styles = StyleSheet.create({
    container :{
        flex: 1,
        justifyContent:"center",
        alignItems:'center'
    }
})