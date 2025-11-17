import Spacer from "@/components/Spacer";
import ThemedButton from "@/components/ThemedButton";
import ThemedText from "@/components/ThemedText";
import ThemedView from "@/components/ThemedView";
import { Link } from "expo-router";
import { Image, Pressable, StyleSheet , Text} from "react-native";

const Login = ()=>{


    const handleSubmit = ()=>{
        console.log("hi , button pressed")
    }
    return(
    <ThemedView style = {styles.container}>
        <Spacer/>
        <ThemedText title= {true} style={styles.title}>
            Login to your account 
        </ThemedText>
        <Spacer height={100}/>
        <ThemedButton onPress={handleSubmit}>
            <Text style={{color:"#fff"}}>Login</Text>
        </ThemedButton>
        <Link href='/register'>
        <ThemedText style={{alignItems:'center'}}>
            Register Instead
        </ThemedText>
        </Link>
        

         <Link href='/'>
        <ThemedText style={{alignItems:'center'}}>
            Go to Home 
        </ThemedText>
        </Link>

        <Image
          source={require("../../assets/images/Splash.png")}/>
    </ThemedView>
    )
}
export default Login


const styles = StyleSheet.create({
    container:{
        flex:1,
         justifyContent: "center",
         alignItems:"center"
    },
    title:{
        textAlign:'center',
        fontSize:18 ,
        marginBottom:20
    },


})

