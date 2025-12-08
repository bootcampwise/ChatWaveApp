import { Colors, Fonts } from "@/constants/Color";
import { Tabs } from "expo-router";
import { Image, StyleSheet, Text } from "react-native";

export default function DashboardLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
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
              style={[styles.icon, focused && styles.iconActive]}
              resizeMode="contain"
            />
          ),
          tabBarLabel: ({ focused }) => (
            <Text
              style={[styles.label, focused && styles.labelActive]}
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
              style={[styles.icon, focused && styles.iconActive]}
              resizeMode="contain"
            />
          ),
          tabBarLabel: ({ focused }) => (
            <Text
              style={[styles.label, focused && styles.labelActive]}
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
              style={[styles.icon, focused && styles.iconActive]}
              resizeMode="contain"
            />
          ),
          tabBarLabel: ({ focused }) => (
            <Text
              style={[styles.label, focused && styles.labelActive]}
            >
              Settings
            </Text>
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: Colors.white,
    height: 90,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 8,
    paddingBottom: 8,
  },
  icon: {
    width: 26,
    height: 26,
    tintColor: Colors.textMuted,
  },
  iconActive: {
    tintColor: Colors.primary,
  },
  label: {
    fontFamily: Fonts.body,
    fontSize: 16,
    lineHeight: 20,
    letterSpacing: 0,
    fontWeight: "400",
    color: Colors.textMuted,
    marginTop: 4,
  },
  labelActive: {
    fontWeight: "600",
    color: Colors.primary,
  },
});
