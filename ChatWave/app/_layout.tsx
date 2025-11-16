import { Colors } from "@/constants/Color";
import { Slot, Stack } from "expo-router";
import { ColorSchemeName, Text, useColorScheme, View } from "react-native";
import {StatusBar} from 'expo-status-bar'

export default function RootLayout() {
const colorScheme = useColorScheme();
  const theme = colorScheme === 'dark' ? Colors.dark : Colors.light;
  console.log("colorscheme" , colorScheme)

  return(
    <>
    <StatusBar style="auto" />
       <Stack screenOptions={{
        headerStyle :{
          backgroundColor: theme.background},
          headerTintColor:'#333'
       }}
        >
        <Stack.Screen name="(auth)" options={{headerShown:false}}/>
        <Stack.Screen name="(dashboard)" options={{headerShown: false}}/>
        <Stack.Screen name="index" options={{title:'Home' , headerShown: false}}/>
       </Stack> 
    </>
  )
  

}
