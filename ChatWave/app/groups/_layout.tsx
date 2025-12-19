import { Stack } from "expo-router";

export default function GroupsLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="Create" />
      <Stack.Screen name="SelectMembers" />
    </Stack>
  );
}

