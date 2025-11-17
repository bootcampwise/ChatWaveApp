import { Colors } from '@/constants/Color';
import React from 'react'
import { Pressable, useColorScheme, StyleSheet, PressableProps} from 'react-native'

type  ThemeButtonProps = PressableProps  & {
    children: React.ReactNode
}
const ThemedButton = ({style , children , ...rest}: ThemeButtonProps) => {
    const colorScheme = useColorScheme();
    // const theme = colorScheme === "dark" ? Colors.dark : Colors.light
    // for now no dark and light theme
    const them = Colors.light;

  return (
         <Pressable style={({pressed})=>[styles.btn , pressed && styles.pressed]} {...rest}>
            {children}
         </Pressable>
  )
}

export default ThemedButton



const styles = StyleSheet.create({

   btn: {
    backgroundColor: "red",
    padding: 14,
    borderRadius: 8,
    alignItems: "center",
    marginBottom: 20
},
pressed: {
    opacity:0.7
},
btnText: {
    color: "white",
    fontSize: 16,
}

})