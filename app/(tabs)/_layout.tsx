import React from "react";
import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import Feather from "@expo/vector-icons/Feather";
import Fontisto from "@expo/vector-icons/Fontisto";
import { Platform, StyleSheet } from "react-native";
import { BlurView } from "expo-blur";
import MiniPlayer from "@/components/miniplayer";

export default function TabLayout() {
  return (
    <>
      <StatusBar style="light" backgroundColor="#000" />
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: "#1DB954",
          tabBarInactiveTintColor: "#6b6b6b",
          tabBarShowLabel: true,
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: "600",
            marginBottom: Platform.OS === "ios" ? 0 : 4,
          },
          tabBarStyle: {
            position: "absolute",
            backgroundColor: Platform.OS === "ios" ? "transparent" : "rgba(10, 10, 10, 0.95)",
            borderTopWidth: 0,
            height: Platform.OS === "ios" ? 88 : 64,
            paddingTop: 8,
            paddingBottom: Platform.OS === "ios" ? 24 : 8,
            elevation: 0,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: -4 },
            shadowOpacity: 0.4,
            shadowRadius: 12,
          },
          tabBarBackground: () => (
            Platform.OS === "ios" ? (
              <BlurView
                intensity={85}
                tint="dark"
                style={StyleSheet.absoluteFill}
              />
            ) : null
          ),
          tabBarItemStyle: {
            paddingVertical: 4,
          },
          tabBarIconStyle: {
            marginTop: 2,
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Home",
            tabBarIcon: ({ color, size, focused }) => (
              <Ionicons
                name={focused ? "home" : "home-outline"}
                size={size ?? 24}
                color={color}
              />
            ),
          }}
        />

        <Tabs.Screen
          name="category"
          options={{
            title: "Categories",
            tabBarIcon: ({ color, size, focused }) => (
              <MaterialIcons
                name="category"
                size={size || 24}
                color={color}
              />
            ),
          }}
        />

        <Tabs.Screen
          name="search"
          options={{
            title: "Search",
            tabBarIcon: ({ color, size, focused }) => (
              <Feather
                name="search"
                size={size || 24}
                color={color}
              />
            ),
          }}
        />

        <Tabs.Screen
          name="player"
          options={{
            title: "Player",
            tabBarIcon: ({ color, size, focused }) => (
              <Fontisto
                name="applemusic"
                size={size || 22}
                color={color}
              />
            ),
          }}
        />
        
      </Tabs>
      <MiniPlayer />
    </>
  );
}
