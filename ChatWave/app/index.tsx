import { Text, View } from "react-native";
import React from "react";
import { Link } from "expo-router";
import ThemedView from "@/components/ThemedView";
import ThemedLogo from "@/components/ThemedLogo";
import logo from "../assets/images/icon.png"
import Spacer from "@/components/Spacer";
import ThemedText from "@/components/ThemedText";

export default function Home() {
  return (
    <ThemedView
      style={{
       flex:1,
       alignItems:'center'
      }}
    >
    <ThemedLogo 
       source ={logo}
       style={{width : 100,  height: 100   }}/>
      <ThemedText style={{color:"white"}}>The number one 1</ThemedText>
      <ThemedText >Home page</ThemedText>
      <Spacer height={10} width="20%"/>
      <ThemedText>  
       <Link href='/register'>Register</Link>
      </ThemedText>
       <Spacer height={10}/>
       <ThemedText>
           <Link href='/login'>Login</Link>
       </ThemedText>
         <Spacer height={10}/>
       <ThemedText>
           <Link href='/profile'>Profile</Link>
       </ThemedText>

          <Spacer height={10}/>
       <ThemedText>
           <Link href='/home'>Home</Link>
       </ThemedText>
    
    
    
    </ThemedView>
  );
}
