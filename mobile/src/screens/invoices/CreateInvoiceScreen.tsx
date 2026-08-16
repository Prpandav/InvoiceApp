import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Modal,
  FlatList,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../hooks/useAuth';
import { partyDao } from '../../database/dao/partyDao';
import { productDao } from '../../database/dao/productDao';
import { transactionDao } from '../../database/dao/transactionDao';
import { Party, Product, PaymentMode } from '../../types/models';
import { calculateItemTax } from '../../utils/taxCalculator';
import { getCurrentISODate } from '../../utils/dates';
import { formatRupees } from '../../utils/currency';
import { LineItemRow, InvoiceDraftItem } from '../../components/invoice/LineItemRow';
import { TaxSummaryCard } from '../../components/invoice/TaxSummaryCard';
import { PaymentSelector } from '../../components/invoice/PaymentSelector';
import { Button } from '../../components/common/Button';

export const CreateInvoiceScreen = ({ navigation }: any) => {
  const { activeBusiness } = useAuth();

  // Master lists loaded from local SQLite
  const [parties, setParties] = useState<Party[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  // Selected customer and item list state
  const [selectedParty, setSelectedParty] = useState<Party | null>(null);
  const [draftItems, setDraftItems] = useState<InvoiceDraftItem[]>([]);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('CASH');

  // Selector modal states
  const [partyModalVisible, setPartyModalVisible] = useState(false);
  const [productModalVisible, setProductModalVisible] = useState(false);

  useEffect(() => {
    if (activeBusiness?.id) {
      setParties(partyDao.getAll(activeBusiness.id));
      setProducts(productDao.getAll(activeBusiness.id));
    }
  }, [activeBusiness]);

  // Add product from catalog into the invoice draft
  const handleAddProduct = (prod: Product) => {
    setProductModalVisible(false);

    const existingIndex = draftItems.findIndex((i) => i.productId === prod.id);
    if (existingIndex > -1) {
      // If item already exists, increment quantity
      const updated = [...draftItems];
      updated[existingIndex].quantity += 1;
      recalcLineItem(updated[existingIndex]);
      setDraftItems(updated);
    } else {
      // Calculate initial tax for this item
      const taxCalc = calculateItemTax(
        prod.salePrice,
        1,
        0,
        prod.taxRate,
        activeBusiness?.stateCode || '24',
        selectedParty?.stateCode || activeBusiness?.stateCode || '24'
      );

      const newItem: InvoiceDraftItem = {
        productId: prod.id,
        name: prod.name,
        hsnSacCode: prod.hsnSacCode,
        unitPricePaise: prod.salePrice,
        quantity: 1,
        taxRate: prod.taxRate,
        taxAmountPaise: taxCalc.totalTaxPaise,
        totalPaise: taxCalc.grandTotalPaise,
      };
      setDraftItems([...draftItems, newItem]);
    }
  };

  // Recalculate line totals when quantities change
  const recalcLineItem = (item: InvoiceDraftItem) => {
    const taxCalc = calculateItemTax(
      item.unitPricePaise,
      item.quantity,
      0,
      item.taxRate,
      activeBusiness?.stateCode || '24',
      selectedParty?.stateCode || activeBusiness?.stateCode || '24'
    );
    item.taxAmountPaise = taxCalc.totalTaxPaise;
    item.totalPaise = taxCalc.grandTotalPaise;
  };

  const updateQuantity = (idx: number, delta: number) => {
    const updated = [...draftItems];
    const newQty = updated[idx].quantity + delta;
    if (newQty <= 0) {
      updated.splice(idx, 1);
    } else {
      updated[idx].quantity = newQty;
      recalcLineItem(updated[idx]);
    }
    setDraftItems(updated);
  };

  // Summarize bill totals across all line items
  const totals = useMemo(() => {
    let subtotal = 0;
    let cgst = 0;
    let sgst = 0;
    let igst = 0;
    let grand = 0;

    const isInterState =
      selectedParty?.stateCode &&
      activeBusiness?.stateCode &&
      selectedParty.stateCode !== activeBusiness.stateCode;

    draftItems.forEach((i) => {
      const lineTax = calculateItemTax(
        i.unitPricePaise,
        i.quantity,
        0,
        i.taxRate,
        activeBusiness?.stateCode || '24',
        selectedParty?.stateCode || '24'
      );
      subtotal += lineTax.taxableBasePaise;
      if (isInterState) {
        igst += lineTax.igstPaise;
      } else {
        cgst += lineTax.cgstPaise;
        sgst += lineTax.sgstPaise;
      }
      grand += lineTax.grandTotalPaise;
    });

    return { subtotal, cgst, sgst, igst, grand };
  }, [draftItems, selectedParty, activeBusiness]);

  // Commit invoice to SQLite database
  const handleSaveInvoice = () => {
    if (draftItems.length === 0) {
      Alert.alert('Empty Bill', 'Please add at least one product.');
      return;
    }
    if (!activeBusiness?.id) return;

    try {
      const invoiceNumber = `INV-${Date.now().toString().slice(-6)}`;
      const now = getCurrentISODate();

      const createdId = transactionDao.createSaleInvoice(
        {
          businessId: activeBusiness.id,
          transactionType: 'SALE',
          invoiceNumber,
          partyId: selectedParty?.id || null,
          placeOfSupplyStateCode: selectedParty?.stateCode || activeBusiness.stateCode || '24',
          date: now,
          subtotal: totals.subtotal,
          discountAmount: 0,
          cgstAmount: totals.cgst,
          sgstAmount: totals.sgst,
          igstAmount: totals.igst,
          roundOffAmount: 0,
          grandTotal: totals.grand,
          paidAmount: paymentMode === 'CREDIT' ? 0 : totals.grand,
          paymentMode,
          status: paymentMode === 'CREDIT' ? 'UNPAID' : 'PAID',
          isVoided: 0,
        },
        draftItems.map((d) => ({
          productId: d.productId,
          quantity: d.quantity,
          unitPrice: d.unitPricePaise,
          discountAmount: 0,
          taxAmount: d.taxAmountPaise,
          total: d.totalPaise,
        }))
      );

      // Navigate directly to the details/print view
      navigation.replace('InvoiceDetail', { transactionId: createdId });
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Could not record invoice.');
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-surface-canvas">
      {/* Top bar */}
      <View className="p-4 border-b border-slate-200 bg-white flex-row items-center justify-between">
        <TouchableOpacity onPress={() => navigation.goBack()} className="p-1">
          <Ionicons name="close" size={24} color="#0f172a" />
        </TouchableOpacity>
        <Text className="text-lg font-bold text-ink-primary">New Tax Invoice</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {/* Party Selector Card */}
        <TouchableOpacity
          onPress={() => setPartyModalVisible(true)}
          className="bg-white p-4 rounded-xl border border-slate-200 mb-4 flex-row justify-between items-center"
        >
          <View>
            <Text className="text-xs font-bold text-ink-secondary uppercase">Customer</Text>
            <Text className="text-base font-bold text-ink-primary mt-0.5">
              {selectedParty ? selectedParty.name : 'Walk-in Customer (Cash)'}
            </Text>
            {selectedParty?.gstin && (
              <Text className="text-xs text-ink-secondary">GSTIN: {selectedParty.gstin}</Text>
            )}
          </View>
          <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
        </TouchableOpacity>

        {/* Line Items List */}
        <View className="mb-2 flex-row justify-between items-center">
          <Text className="text-xs font-bold text-ink-secondary uppercase">Items Added</Text>
          <TouchableOpacity
            onPress={() => setProductModalVisible(true)}
            className="flex-row items-center bg-brand-50 border border-brand-200 px-3 py-1.5 rounded-lg"
          >
            <Ionicons name="add-circle" size={16} color="#2563eb" />
            <Text className="text-xs font-bold text-brand-700 ml-1">Add Product</Text>
          </TouchableOpacity>
        </View>

        {draftItems.length === 0 ? (
          <View className="p-8 border border-dashed border-slate-300 rounded-xl items-center mb-4 bg-slate-50">
            <Ionicons name="cart-outline" size={32} color="#94a3b8" />
            <Text className="text-xs text-ink-secondary mt-2">No items added to invoice.</Text>
          </View>
        ) : (
          draftItems.map((item, idx) => (
            <LineItemRow
              key={item.productId}
              item={item}
              onIncrement={() => updateQuantity(idx, 1)}
              onDecrement={() => updateQuantity(idx, -1)}
              onRemove={() => updateQuantity(idx, -item.quantity)}
              onUpdateSerial={(serial, warranty) => {
                const updated = [...draftItems];
                updated[idx].serialNumber = serial;
                updated[idx].warrantyPeriod = warranty;
                setDraftItems(updated);
              }}
            />
          ))
        )}

        {/* Payment and Financial Breakdown */}
        {draftItems.length > 0 && (
          <>
            <PaymentSelector selectedMode={paymentMode} onSelectMode={setPaymentMode} />
            <TaxSummaryCard
              subtotalPaise={totals.subtotal}
              cgstPaise={totals.cgst}
              sgstPaise={totals.sgst}
              igstPaise={totals.igst}
              discountPaise={0}
              grandTotalPaise={totals.grand}
            />
            <Button title="Save & Print Invoice" onPress={handleSaveInvoice} />
          </>
        )}
      </ScrollView>

      {/* Select Customer Modal */}
      <Modal visible={partyModalVisible} animationType="slide" transparent>
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white p-5 rounded-t-3xl max-h-[80%]">
            <View className="flex-row justify-between items-center mb-4">
              <Text className="text-lg font-bold text-ink-primary">Select Customer</Text>
              <TouchableOpacity onPress={() => setPartyModalVisible(false)}>
                <Ionicons name="close-circle" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              onPress={() => {
                setSelectedParty(null);
                setPartyModalVisible(false);
              }}
              className="p-3 mb-2 rounded-xl bg-slate-100 border border-slate-200"
            >
              <Text className="font-bold text-ink-primary">Walk-in Customer</Text>
            </TouchableOpacity>
            <FlatList
              data={parties}
              keyExtractor={(p) => p.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => {
                    setSelectedParty(item);
                    setPartyModalVisible(false);
                  }}
                  className="p-3 mb-2 rounded-xl border border-slate-200"
                >
                  <Text className="font-bold text-ink-primary">{item.name}</Text>
                  <Text className="text-xs text-ink-secondary">{item.phoneNumber || 'No phone'}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      {/* Select Product Modal */}
      <Modal visible={productModalVisible} animationType="slide" transparent>
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white p-5 rounded-t-3xl max-h-[80%]">
            <View className="flex-row justify-between items-center mb-4">
              <Text className="text-lg font-bold text-ink-primary">Choose Product</Text>
              <TouchableOpacity onPress={() => setProductModalVisible(false)}>
                <Ionicons name="close-circle" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={products}
              keyExtractor={(p) => p.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => handleAddProduct(item)}
                  className="p-3 mb-2 rounded-xl border border-slate-200 flex-row justify-between items-center"
                >
                  <View>
                    <Text className="font-bold text-ink-primary">{item.name}</Text>
                    <Text className="text-xs text-ink-secondary">
                      Stock: {item.stockQuantity} | Tax: {item.taxRate}%
                    </Text>
                  </View>
                  <Text className="font-bold text-brand-600">{formatRupees(item.salePrice)}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};