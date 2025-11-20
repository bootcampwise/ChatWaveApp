import { Tabs } from "expo-router";
import { useColorScheme } from "react-native";


export default function DashboardLayout (){

    return(
     <Tabs 
       screenOptions={{headerShown: false , tabBarStyle:{
           backgroundColor: "#FFFF",
           height:90
           
       },
       
    }}>
    
    <Tabs.Screen
       name="home" 
       options={{title:'Home'}}
    />

    <Tabs.Screen
       name="profile" 
       options={{title:'Profile'}}
    />

 <Tabs.Screen
  name="settings" 
  options={{
    title: 'Settings',
  }}
/>
    </Tabs>
    )
}