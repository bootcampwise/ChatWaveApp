import { Colors } from "@/constants/Color";
import { useColorScheme, Text, TextProps } from "react-native";


type ThemedTextProps = TextProps &{
    children : React.ReactNode,
    title?: boolean
}
const ThemedText = ({style , title = false , children, ...rest }: ThemedTextProps)=>{
    const colorScheme = useColorScheme();
    // const theme = colorScheme === "dark" ? Colors.dark : Colors.light;
    const theme = Colors.light
    const textColor = title ? theme.title : theme.text

    return(
       <Text style={[{  color:textColor}, style]} {...rest}>
        {children}
       </Text>
    )
}

export default ThemedText