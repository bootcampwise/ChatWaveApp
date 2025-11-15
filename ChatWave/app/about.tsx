import { Colors } from '@/constants/Color';
import { Link } from 'expo-router';
import {View , Text, useColorScheme} from 'react-native';

export default function About (){
    const colorScheme = useColorScheme();
    const theme = colorScheme === "dark"? Colors.dark : Colors.light

    return(
         <View style={{backgroundColor: theme.background}}>
        <Text >About page</Text>
        <Link href='/'>Home</Link>
    </View>
    )   
}