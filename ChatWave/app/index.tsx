import WelcomeScreen from "@/components/welcome/WelcomeScreen";
import { useAppSelector } from "@/hooks/redux";
import { Redirect } from "expo-router";

export default function Home() {
  const { isLoggedIn } = useAppSelector((state) => state.auth);

  if (isLoggedIn) {
    return <Redirect href="/(dashboard)/Messages" />;
  }

  return <WelcomeScreen />;
}
