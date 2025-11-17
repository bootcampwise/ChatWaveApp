import { Colors } from '@/constants/Color';
import React from 'react'
import { useColorScheme, View, ViewProps } from 'react-native'

type  ThemedCardType = ViewProps & {
    children: React.ReactNode
}
const ThemedCard = ({style , children , ...rest}:ThemedCardType) => {
    const colorScheme = useColorScheme();
    // const theme = colorScheme === "dark" ? Colors.dark : Colors.light
    const theme = Colors.light
  return (
    <View style={[{backgroundColor : theme.uiBackground },style]}
      {...rest}>
      {children}
    </View>
  )
}

export default ThemedCard
