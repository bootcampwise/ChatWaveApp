
import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AuthHeader from "@/components/ui/AuthHeader";

const Register = () => {
  return (
    <SafeAreaView style={styles.container}>
      <AuthHeader
        title="Sign up with Email"
        highlight="Email"
        description="Get chatting with friends and family today by signing up for our chat app!"
      />
    </SafeAreaView>
  );
};

export default Register;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    
  },
});