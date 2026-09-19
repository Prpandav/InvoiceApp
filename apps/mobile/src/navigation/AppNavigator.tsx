import React from 'react';
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../hooks/useAuth';
import { AuthNavigator } from './AuthNavigator';
import { TabNavigator } from './TabNavigator';
import { SetupBusinessScreen } from '../screens/auth/SetupBusinessScreen';
import { PartyLedgerScreen } from '../screens/parties/PartyLedgerScreen';
import { ProductDetailScreen } from '../screens/inventory/ProductDetailScreen';
import { CreateInvoiceScreen } from '../screens/invoices/CreateInvoiceScreen';
import { InvoiceDetailScreen } from '../screens/invoices/InvoiceDetailScreen';
import { PrintPreviewScreen } from '../screens/invoices/PrintPreviewScreen';
import { BusinessProfileScreen } from '../screens/settings/BusinessProfileScreen';
import { SyncSettingsScreen } from '../screens/settings/SyncSettingsScreen';

export type RootStackParamList = {
  Auth: undefined;
  SetupBusiness: undefined;
  Main: undefined;
  PartyLedger: { partyId: string };
  ProductDetail: { productId: string };
  CreateInvoice: { partyId?: string } | undefined;
  InvoiceDetail: { transactionId: string };
  PrintPreview: { transactionId: string };
  BusinessProfile: undefined;
  SyncSettings: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export const AppNavigator = () => {
  const { user, activeBusiness, loading } = useAuth();

  if (loading) {
    return (
      <View className="flex-1 justify-center items-center bg-surface-canvas">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!user ? (
          <Stack.Screen name="Auth" component={AuthNavigator} />
        ) : !activeBusiness ? (
          <Stack.Screen name="SetupBusiness" component={SetupBusinessScreen} />
        ) : (
          <>
            <Stack.Screen name="Main" component={TabNavigator} />
            <Stack.Screen name="PartyLedger" component={PartyLedgerScreen} />
            <Stack.Screen name="ProductDetail" component={ProductDetailScreen} />
            <Stack.Screen name="CreateInvoice" component={CreateInvoiceScreen} />
            <Stack.Screen name="InvoiceDetail" component={InvoiceDetailScreen} />
            <Stack.Screen name="PrintPreview" component={PrintPreviewScreen} />
            <Stack.Screen name="BusinessProfile" component={BusinessProfileScreen} />
            <Stack.Screen name="SyncSettings" component={SyncSettingsScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};