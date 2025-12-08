import { Colors, Fonts } from "@/constants/Color";
import { Cairo_400Regular, Cairo_500Medium, useFonts } from "@expo-google-fonts/cairo";
import { Tabs } from "expo-router";
import { Image, Text } from "react-native";
export default function DashboardLayout() {

  const fontLoaded = useFonts({
    Cairo_400Regular,
    Cairo_500Medium
  })
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: Colors.white,
          height: 90,
          borderTopWidth: 1,
          borderTopColor: Colors.border,
          paddingTop: 8,
          paddingBottom: 8,
        },
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textMuted,
      }}
    >
      <Tabs.Screen
        name="messages"
        options={{
          title: "Message",
          tabBarIcon: ({ focused }) => (
            <Image
              source={require("../../assets/images/Message.png")}
              style={{
                width: 26,
                height: 26,
                tintColor: focused ? "#43116A" : "#797C7B",
              }}
              resizeMode="contain"
            />
          ),
          tabBarLabel: ({ focused }) => (
            <Text
              style={{
    //                Cairo_400Regular,
    // Cairo_500Medium
                fontFamily: Fonts.body,
                fontSize: 16,
                lineHeight:20,
                letterSpacing: 0,
                fontWeight: focused ? "600" : "400",
                color: focused ? Colors.primary : Colors.textMuted,
                marginTop: 4,
              }}
            >
              Message
            </Text>
          ),
        }}
      />

      <Tabs.Screen
        name="contacts"
        options={{
          title: "Contacts",
          tabBarIcon: ({ focused }) => (
            <Image
              source={require("../../assets/images/contacts.png")}
              style={{
                width: 26,
                height: 26,
                tintColor: focused ? "#43116A" : "#797C7B",
              }}
              resizeMode="contain"
            />
          ),
          tabBarLabel: ({ focused }) => (
            <Text
              style={{
               fontFamily: Fonts.body,
                fontSize: 16,
                lineHeight:20,
                letterSpacing: 0,
                fontWeight: focused ? "600" : "400",
                color: focused ? Colors.primary : Colors.textMuted,
                marginTop: 4,
              }}
            >
              Contacts
            </Text>
          ),
        }}
      />

      <Tabs.Screen
        name="settings"
        options={{
          title: "Settings",
          tabBarIcon: ({ focused }) => (
            <Image
              source={require("../../assets/images/settings.png")}
              style={{
                width: 26,
                height: 26,
                tintColor: focused ? "#43116A" : "#797C7B",
              }}
              resizeMode="contain"
            />
          ),
          tabBarLabel: ({ focused }) => (
            <Text
              style={{
             fontFamily: Fonts.body,
                fontSize: 16,
                lineHeight:20,
                letterSpacing: 0,
                fontWeight: focused ? "600" : "400",
                color: focused ? Colors.primary : Colors.textMuted,
                marginTop: 4,
              }}
            >
              Settings
            </Text>
          ),
        }}
      />
    </Tabs>
  );
}
