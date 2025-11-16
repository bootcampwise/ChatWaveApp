import Spacer from "@/components/Spacer";
import ThemedText from "@/components/ThemedText";
import ThemedView from "@/components/ThemedView";
import { Link } from "expo-router";
import { StyleSheet } from "react-native";
const Register = ()=>{
    return(
    <ThemedView style = {styles.container}>
        <Spacer/>
        <ThemedText title={true} style={styles.title}>
            Register your account 
        </ThemedText>
        <Spacer height={100}/>

        <Link href='/login'>
        <ThemedText style={{alignItems:'center'}}>
            Login Instead
        </ThemedText>
        </Link>
    </ThemedView>
    )
}
export default  Register


const styles = StyleSheet.create({
    container:{
        flex:1,
        
         justifyContent: "center"
    },
    title:{
        textAlign:'center',

        fontSize:18 ,
        marginBottom:20
    }
})

