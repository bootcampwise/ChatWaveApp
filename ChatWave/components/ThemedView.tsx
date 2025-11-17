import { Colors } from "@/constants/Color";
import React from "react";
import { StyleProp, useColorScheme, View, ViewProps, ViewStyle } from "react-native"

type ThemeType = ViewProps &{
    children: React.ReactNode
}
const ThemedView = ({style , children ,...rest}:ThemeType) => {
    const colorScheme = useColorScheme();
    console.log(colorScheme)
    // const theme = colorScheme === "dark" ? Colors.dark : Colors.light 
    const theme =  Colors.light 
    
  return (
    <View style={[{
        backgroundColor : theme.background }, style ]}
        {...rest}>
            {children}
    </View>
  
  )
}

export default ThemedView
