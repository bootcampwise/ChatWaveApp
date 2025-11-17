import { View , Image} from "react-native"
import ThemedView from "./ThemedView"


const SplashScreen = () => {
  return (
    <ThemedView>
        <Image
          source={require('../assets/images/splach1.png')}
          />
    </ThemedView>
  
  )
}

export default SplashScreen
