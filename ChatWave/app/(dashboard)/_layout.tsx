import { Colors } from "@/constants/Color";
import { Tabs } from "expo-router";
import { useColorScheme } from "react-native";


export default function DashboardLayout (){
    const colorScheme = useColorScheme();
    const theme = colorScheme=== "dark" ? Colors.dark : Colors.light;

    return(
     <Tabs 
       screenOptions={{headerShown: false , tabBarStyle:{
           backgroundColor: theme.navBackground,
           paddingTop: 10,
           height: 90
       },
       tabBarActiveTintColor: theme.iconColorFocused,
       tabBarInactiveTintColor: theme.iconColor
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