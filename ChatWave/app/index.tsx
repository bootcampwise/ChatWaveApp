// app/index.tsx
import { Redirect } from "expo-router";
import { useAppSelector } from "@/hooks/redux";
import WelcomeScreen from "@/components/welcome/WelcomeScreen"; // move your UI here

export default function Home() {
  const { isLoggedIn } = useAppSelector((state) => state.auth);

  if (isLoggedIn) {
    return <Redirect href="/(dashboard)/home" />;
  }

  return <WelcomeScreen />;   
}