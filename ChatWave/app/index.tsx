import { StyleSheet, Text, View } from "react-native";
import React from "react";
import { Link } from "expo-router";
import ThemedView from "@/components/ThemedView";
import ThemedLogo from "@/components/ThemedLogo";
import Spacer from "@/components/Spacer";
import ThemedText from "@/components/ThemedText";
import WelcomeHeader from "@/components/welcome/WelcomeHeader";

// linear gradient
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import WelcomeSubtitle from "@/components/welcome/WelcomeSubtitle";
import SocialButtons from "@/components/welcome/SocialButtons";
import EmailSignupSection from "@/components/welcome/EmailSignupButton";
import LoginLink from "@/components/welcome/LoginLink";
import OrSeperator from "@/components/ui/OrSeparator";

export default function Home() {
  return (
    <ThemedView style={{backgroundColor:'black' , flex:1}} >
        <WelcomeHeader/>
        <WelcomeSubtitle/>
        <View style={{marginTop:50}}>
          <SocialButtons iconTheme="dark"/>
        </View>
        <View style={{marginHorizontal:24}}>
          <OrSeperator/>
        </View>
        
        <EmailSignupSection/>
        < LoginLink />
    </ThemedView>
  );
}


const styles = StyleSheet.create({
    
})



// import { StyleSheet, Text, View } from "react-native";
// import React from "react";
// import { Link } from "expo-router";
// import ThemedView from "@/components/ThemedView";
// import ThemedLogo from "@/components/ThemedLogo";
// import Spacer from "@/components/Spacer";
// import ThemedText from "@/components/ThemedText";
// import WelcomeHeader from "@/components/welcome/WelcomeHeader";

// // linear gradient
// import { LinearGradient } from 'expo-linear-gradient';
// import { BlurView } from 'expo-blur';

// export default function Home() {
//   return (
//     <LinearGradient
//       // Exact Figma colors
//       colors={['#43116A', '#0A1832']}
      
//       // Exact Figma angle 271.23° → expo-linear-gradient mein angle aise likhte hain
//       start={{ x: 0, y: 0 }}    // left-top
//       end={{ x: 1, y: 0 }}      // right-top → ye almost 270° deta hai (271.23° ke liye perfect)

//       style={{ flex: 1 }}
//     >
//       <BlurView
//         intensity={80}          // 148 bohot zyada tha, isliye blur over ho raha tha
//         tint="dark"             // "default" ki jagah "dark" use karo jab background dark ho
//         style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
//       >
//         <ThemedView style={{ alignItems: "center" }}>
//           <WelcomeHeader />
//         </ThemedView>
//       </BlurView>
//     </LinearGradient>
//   );
// }


// const styles = StyleSheet.create({
    
// })

