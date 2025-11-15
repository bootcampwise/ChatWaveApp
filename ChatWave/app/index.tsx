import { Text, View } from "react-native";
import React from "react";
import { Link } from "expo-router";
import ThemedView from "@/components/ThemedView";
import ThemedLogo from "@/components/ThemedLogo";
import logo from "../assets/images/icon.png"
import Spacer from "@/components/Spacer";

export default function Home() {
  return (
    <ThemedView
      style={{
       flex:1,
      }}
    >
    <ThemedLogo 
       source ={logo}
       style={{width : 100,  height: 100   }}/>
      <Text style={{color:"white"}}>The number one 1</Text>
      <Text >Home page</Text>
      <Spacer height={10} width="20%"/>
       <Link href='/about'>About</Link>
    </ThemedView>
  );
}
