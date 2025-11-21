
import { Redirect, Stack } from "expo-router";
import { useAppSelector } from "@/hooks/redux";

export default function AuthLayout() {
  const { isLoggedIn } = useAppSelector((state) => state.auth);

  if (isLoggedIn) {
    return <Redirect href="/(dashboard)/settings" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}