import { DimensionValue, View } from "react-native";

type SpacerProps ={
    width?: DimensionValue,
    height?: DimensionValue
}
export default function Spacer({width = "100%", height= 70}: SpacerProps){
    return(
    <View style={{width ,height}}/>
    )
}
