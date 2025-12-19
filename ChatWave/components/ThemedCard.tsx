import { Colors } from '@/constants/Color';
import React from 'react';
import { useColorScheme, View, ViewProps } from 'react-native';

type ThemedCardType = ViewProps & {
  children: React.ReactNode
}
const ThemedCard = ({ style, children, ...rest }: ThemedCardType) => {
  const colorScheme = useColorScheme();

  const theme = Colors
  return (
    <View style={[{ backgroundColor: theme.background }, style]}
      {...rest}>
      {children}
    </View>
  )
}

export default ThemedCard
