import { Image, useColorScheme } from "react-native";
import DarkLogo from '../assets/images/android-icon-background.png'
import LightLogo from '../assets/images/android-icon-foreground.png'

export default function ThemedLogo({...props}){
    const colorScheme = useColorScheme();
    const logo = colorScheme === "dark" ? LightLogo  : DarkLogo  
    return(
      <Image source={logo} {...props}/>
    )
     
}