import { StyleSheet, Text, View } from "react-native";


export default function OrSeperator(){
    return(

           <View style={styles.orContainer}>
            <View style={styles.line} />
            <Text style={styles.orText}>OR</Text>
            <View style={styles.line} />
          </View>
          
    )
}

const styles = StyleSheet.create({
 

  orContainer: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    marginTop:20
  },

  line: {
    flex: 1,
    height: 0,
    // marginHorizontal:24,
    borderWidth: 0.5,
    borderColor: "#CDD1D0",
    opacity: 0.5,
  },

  orText: {
    marginHorizontal: 16,
    fontSize: 16,
    lineHeight: 14,
    letterSpacing: 0.1,
    color: "#D6E4E0",
    fontFamily: "Cairo_500Medium",
  },

});