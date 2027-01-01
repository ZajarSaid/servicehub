import { Ionicons } from "@react-native-vector-icons/ionicons";
import { SafeAreaView } from "react-native-safe-area-context";
import { pageLayout } from "../../src/theme";
import { Tabs } from "expo-router";
import { tabOptions } from "../../src/tab-options";

export default function ProviderTabs() {
  return (
    <SafeAreaView style={pageLayout.screen} edges={["top", "left", "right"]}>
      <Tabs screenOptions={tabOptions(false)}>
        <Tabs.Screen name="notifications" options={{ href: null }} />
        <Tabs.Screen
          name="index"
          options={{
            title: "Dashboard",
            tabBarIcon: ({ focused, color, size }) => (
              <Ionicons color={color} size={size} name={focused ? "grid" : "grid-outline"} />
            ),
          }}
        />
        <Tabs.Screen
          name="services"
          options={{
            title: "Services",
            tabBarIcon: ({ focused, color, size }) => (
              <Ionicons
                color={color}
                size={size}
                name={focused ? "briefcase" : "briefcase-outline"}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="appointments"
          options={{
            title: "Appointments",
            tabBarIcon: ({ focused, color, size }) => (
              <Ionicons
                color={color}
                size={size}
                name={focused ? "calendar" : "calendar-outline"}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="earnings"
          options={{
            title: "Earnings",
            tabBarIcon: ({ focused, color, size }) => (
              <Ionicons color={color} size={size} name={focused ? "wallet" : "wallet-outline"} />
            ),
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: "Profile",
            tabBarIcon: ({ focused, color, size }) => (
              <Ionicons color={color} size={size} name={focused ? "person" : "person-outline"} />
            ),
          }}
        />
      </Tabs>
    </SafeAreaView>
  );
}
