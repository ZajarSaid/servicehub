import { Ionicons } from "@react-native-vector-icons/ionicons";
import { tabOptions } from "../../src/tab-options";
import { SafeAreaView } from "react-native-safe-area-context";
import { pageLayout } from "../../src/theme";
import { Tabs } from "expo-router";

export default function CustomerTabs() {
  return (
    <SafeAreaView style={pageLayout.screen} edges={["top", "left", "right"]}>
      <Tabs screenOptions={tabOptions(false)}>
        <Tabs.Screen
          name="index"
          options={{
            title: "Home",
            headerTitle: "ServiceHub",
            tabBarIcon: ({ focused, color, size }) => (
              <Ionicons color={color} size={size} name={focused ? "home" : "home-outline"} />
            ),
          }}
        />
        <Tabs.Screen
          name="explore"
          options={{
            title: "Explore",
            tabBarIcon: ({ focused, color, size }) => (
              <Ionicons color={color} size={size} name={focused ? "search" : "search-outline"} />
            ),
          }}
        />
        <Tabs.Screen
          name="bookings"
          options={{
            title: "Bookings",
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
          name="notifications"
          options={{
            title: "Notifications",
            tabBarIcon: ({ focused, color, size }) => (
              <Ionicons
                color={color}
                size={size}
                name={focused ? "notifications" : "notifications-outline"}
              />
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
