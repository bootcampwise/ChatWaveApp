import { useAppSelector } from "@/hooks/redux";
import { RootState } from "@/store/store";
import { Redirect, Stack } from "expo-router";

export default function AuthLayout() {
  const { isLoggedIn } = useAppSelector((state: RootState) => state.auth);

  if (isLoggedIn) {
    return <Redirect href="/(dashboard)/Messages" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
