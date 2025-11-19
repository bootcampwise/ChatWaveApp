import { Image, useColorScheme } from "react-native";

// import LightLogo from '../assets/images/android-icon-foreground.png'
// import DarkLogo from '../assets/images/android-icon-background.png'

export default function ThemedLogo({...props}){
    const colorScheme = useColorScheme();
    // const logo = colorScheme === "dark" ? LightLogo  : DarkLogo  
        // const logo =  LightLogo 
         
    return(
      <></>
      // <Image source={logo} {...props}/>
    )
     
}