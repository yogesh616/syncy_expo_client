import { Ionicons } from "@expo/vector-icons";
import Feather from "@expo/vector-icons/Feather";
import { BlurView } from "expo-blur";
import { Tabs } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React from "react";
import { Platform, StyleSheet } from "react-native";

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
            backgroundColor:
              Platform.OS === "ios" ? "transparent" : "rgba(10, 10, 10, 0.95)",
            borderTopWidth: 0,
            height: 96,
            paddingTop: 0,
            paddingBottom: Platform.OS === "ios" ? 24 : 12,
            elevation: 0,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: -4 },
            shadowOpacity: 0.4,
            shadowRadius: 12,
          },
          tabBarBackground: () =>
            Platform.OS === "ios" ? (
              <BlurView
                intensity={85}
                tint="dark"
                style={StyleSheet.absoluteFill}
              />
            ) : null,
          tabBarItemStyle: {
            paddingVertical: 2,
          },
          tabBarIconStyle: {
            marginTop: 1,
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Home",
            tabBarIcon: ({ color, focused }) => (
              <Ionicons
                name={focused ? "home" : "home-outline"}
                size={24}
                color={color}
              />
            ),
          }}
        />

        <Tabs.Screen
          name="category"
          options={{
            href: null,
            title: "Categories",
            tabBarIcon: ({ color, focused }) => (
              <MaterialIcons
                name="category"
                size={24}
                color={color}
              />
            ),
          }}
        />

        

        <Tabs.Screen
          name="search"
          options={{
            title: "Search",
            tabBarIcon: ({ color, focused }) => (
              <Feather name="search" size={24} color={color} />
            ),
          }}
        />

        <Tabs.Screen
          name="player"
          options={{
            title: "Player",
            tabBarIcon: ({ color, focused }) => (
              <Ionicons
                name={focused ? "musical-notes" : "musical-notes-outline"}
                size={24}
                color={color}
              />
            ),
          }}
        />
      </Tabs>
    </>
  );
}
