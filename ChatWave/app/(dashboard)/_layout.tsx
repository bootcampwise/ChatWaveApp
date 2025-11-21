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
       name="contacts" 
       options={{title:'Contacts'}}
    />

    <Tabs.Screen
       name="messages" 
       options={{title:'Messages'}}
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