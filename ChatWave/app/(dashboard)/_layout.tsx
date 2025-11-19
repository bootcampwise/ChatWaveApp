import { Colors } from "@/constants/Color";
import { Tabs } from "expo-router";
import { useColorScheme } from "react-native";


export default function DashboardLayout (){
    const colorScheme = useColorScheme();


    return(
     <Tabs 
       screenOptions={{headerShown: false , tabBarStyle:{
           backgroundColor: "",
           paddingTop: 10,
           height: 90
       },
       tabBarActiveTintColor: "",
       tabBarInactiveTintColor: ""
    }}>
    
    <Tabs.Screen
       name="home" 
       options={{title:'Home'}}
    />

    <Tabs.Screen
       name="profile" 
       options={{title:'Profile'}}
    />

    
    </Tabs>
    )
}