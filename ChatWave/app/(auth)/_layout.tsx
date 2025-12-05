
import { useAppSelector } from "@/hooks/redux";
import { Redirect, Stack } from "expo-router";

export default function AuthLayout() {
  const { isLoggedIn } = useAppSelector((state) => state.auth);

  if (isLoggedIn) {
    return <Redirect href="/(dashboard)/messages" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}