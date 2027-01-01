import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { DashboardScreen } from '../screens/dashboard/DashboardScreen';
import { InvoiceListScreen } from '../screens/invoices/InvoiceListScreen';
import { InventoryListScreen } from '../screens/inventory/InventoryListScreen';
import { PartyListScreen } from '../screens/parties/PartyListScreen';

export type MainTabParamList = {
  Dashboard: undefined;
  Invoices: undefined;
  Inventory: undefined;
  Parties: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();

interface TabIconProps {
  name: keyof typeof Ionicons.glyphMap;
  color: string;
  focused: boolean;
}

const TabIcon = ({ name, color, focused }: TabIconProps) => {
  return (
    <View style={[styles.iconWrapper, focused && styles.iconWrapperFocused]}>
      <Ionicons name={name} size={21} color={color} />
    </View>
  );
};

export const TabNavigator = () => {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, 8);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: '#2563eb',
        tabBarInactiveTintColor: '#64748b',
        tabBarStyle: Platform.OS === 'web'
          ? {
              backgroundColor: '#ffffff',
              borderTopColor: '#e2e8f0',
              borderWidth: 1,
              borderColor: '#e2e8f0',
              height: 64,
              paddingBottom: 8,
              paddingTop: 6,
              maxWidth: 680,
              width: '94%',
              marginHorizontal: 'auto',
              borderRadius: 20,
              marginBottom: 14,
              elevation: 4,
              shadowColor: '#0f172a',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.08,
              shadowRadius: 12,
            } as any
          : {
              backgroundColor: '#ffffff',
              borderTopColor: '#f1f5f9',
              borderTopWidth: 1,
              height: 58 + bottomInset,
              paddingBottom: bottomInset,
              paddingTop: 6,
              elevation: 4,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: -2 },
              shadowOpacity: 0.04,
              shadowRadius: 4,
            },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
        },
        tabBarIcon: ({ color, focused }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'cube-outline';

          if (route.name === 'Dashboard') {
            iconName = focused ? 'grid' : 'grid-outline';
          } else if (route.name === 'Invoices') {
            iconName = focused ? 'receipt' : 'receipt-outline';
          } else if (route.name === 'Inventory') {
            iconName = focused ? 'cube' : 'cube-outline';
          } else if (route.name === 'Parties') {
            iconName = focused ? 'people' : 'people-outline';
          }

          return <TabIcon name={iconName} color={color} focused={focused} />;
        },
      })}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{ tabBarLabel: 'Dashboard' }}
      />
      <Tab.Screen
        name="Invoices"
        component={InvoiceListScreen}
        options={{ tabBarLabel: 'Bills' }}
      />
      <Tab.Screen
        name="Inventory"
        component={InventoryListScreen}
        options={{ tabBarLabel: 'Inventory' }}
      />
      <Tab.Screen
        name="Parties"
        component={PartyListScreen}
        options={{ tabBarLabel: 'Khata' }}
      />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  iconWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  iconWrapperFocused: {
    backgroundColor: '#eff6ff',
  },
});