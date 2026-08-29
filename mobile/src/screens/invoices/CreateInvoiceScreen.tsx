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
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { partyDao } from '../../database/dao/partyDao';
import { productDao } from '../../database/dao/productDao';
import { transactionDao } from '../../database/dao/transactionDao';
import { Party, Product, PaymentMode, TransactionStatus } from '../../types/models';
import { calculateItemTax } from '../../utils/taxCalculator';
import { getCurrentISODate } from '../../utils/dates';
import { formatRupees } from '../../utils/currency';
import { LineItemRow, InvoiceDraftItem } from '../../components/invoice/LineItemRow';
import { TaxSummaryCard } from '../../components/invoice/TaxSummaryCard';
import { PaymentSelector } from '../../components/invoice/PaymentSelector';
import { Button } from '../../components/common/Button';

export const CreateInvoiceScreen = ({ navigation }: any) => {
  const { activeBusiness } = useAuth();

  const [parties, setParties] = useState<Party[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedParty, setSelectedParty] = useState<Party | null>(null);
  const [draftItems, setDraftItems] = useState<InvoiceDraftItem[]>([]);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('CASH');

  // Partial Payment State
  const [paidInput, setPaidInput] = useState('');

  const [partyModalVisible, setPartyModalVisible] = useState(false);
  const [productModalVisible, setProductModalVisible] = useState(false);

  useEffect(() => {
    if (activeBusiness?.id) {
      setParties(partyDao.getAll(activeBusiness.id));
      setProducts(productDao.getAll(activeBusiness.id));
    }
  }, [activeBusiness]);

  const handleAddProduct = (prod: Product) => {
    setProductModalVisible(false);

    const price = Number(prod.salePrice) || 0;
    const taxRate = Number(prod.taxRate) || 0;

    const existingIndex = draftItems.findIndex((i) => i.productId === prod.id);
    let newDrafts;
    if (existingIndex > -1) {
      newDrafts = [...draftItems];
      newDrafts[existingIndex].quantity += 1;
      recalcLineItem(newDrafts[existingIndex]);
    } else {
      const taxCalc = calculateItemTax(
        price,
        1,
        0,
        taxRate,
        activeBusiness?.stateCode || '24',
        selectedParty?.stateCode || activeBusiness?.stateCode || '24'
      );

      const newItem: InvoiceDraftItem = {
        productId: prod.id,
        name: prod.name,
        hsnSacCode: prod.hsnSacCode || 'N/A',
        unitPricePaise: price,
        quantity: 1,
        taxRate: taxRate,
        taxAmountPaise: taxCalc.totalTaxPaise || 0,
        totalPaise: taxCalc.grandTotalPaise || price,
      };
      newDrafts = [...draftItems, newItem];
    }
    setDraftItems(newDrafts);
    updateDefaultPaid(newDrafts);
  };

  const recalcLineItem = (item: InvoiceDraftItem) => {
    const price = Number(item.unitPricePaise) || 0;
    const qty = Number(item.quantity) || 1;
    const taxRate = Number(item.taxRate) || 0;

    const taxCalc = calculateItemTax(
      price,
      qty,
      0,
      taxRate,
      activeBusiness?.stateCode || '24',
      selectedParty?.stateCode || activeBusiness?.stateCode || '24'
    );
    item.taxAmountPaise = taxCalc.totalTaxPaise || 0;
    item.totalPaise = taxCalc.grandTotalPaise || price * qty;
  };

  const updateQuantity = (idx: number, delta: number) => {
    const updated = [...draftItems];
    const newQty = (updated[idx].quantity || 0) + delta;
    if (newQty <= 0) {
      updated.splice(idx, 1);
    } else {
      updated[idx].quantity = newQty;
      recalcLineItem(updated[idx]);
    }
    setDraftItems(updated);
    updateDefaultPaid(updated);
  };

  const totals = useMemo(() => {
    let subtotal = 0;
    let cgst = 0;
    let sgst = 0;
    let igst = 0;
    let grand = 0;

    const isInterState = Boolean(
      selectedParty?.stateCode &&
      activeBusiness?.stateCode &&
      selectedParty.stateCode !== activeBusiness.stateCode
    );

    draftItems.forEach((i) => {
      const price = Number(i.unitPricePaise) || 0;
      const qty = Number(i.quantity) || 1;
      const taxRate = Number(i.taxRate) || 0;

      const lineTax = calculateItemTax(
        price,
        qty,
        0,
        taxRate,
        activeBusiness?.stateCode || '24',
        selectedParty?.stateCode || '24'
      );
      subtotal += lineTax.taxableBasePaise || 0;
      if (isInterState) {
        igst += lineTax.igstPaise || 0;
      } else {
        cgst += lineTax.cgstPaise || 0;
        sgst += lineTax.sgstPaise || 0;
      }
      grand += lineTax.grandTotalPaise || price * qty;
    });

    return {
      subtotal: Math.round(subtotal) || 0,
      cgst: Math.round(cgst) || 0,
      sgst: Math.round(sgst) || 0,
      igst: Math.round(igst) || 0,
      grand: Math.round(grand) || 0,
    };
  }, [draftItems, selectedParty, activeBusiness]);

  // Automatically update default paid input when grand total changes
  const updateDefaultPaid = (items: InvoiceDraftItem[]) => {
    // Calculate temp grand total
    let grand = 0;
    items.forEach((i) => {
      const taxCalc = calculateItemTax(
        i.unitPricePaise,
        i.quantity,
        0,
        i.taxRate,
        activeBusiness?.stateCode || '24',
        selectedParty?.stateCode || '24'
      );
      grand += taxCalc.grandTotalPaise || i.unitPricePaise * i.quantity;
    });
    setPaidInput((grand / 100).toString());
  };

  const handleSaveInvoice = () => {
    if (draftItems.length === 0) {
      Alert.alert('Empty Bill', 'Please add at least one product.');
      return;
    }
    if (!activeBusiness?.id) return;

    const enteredPaidRupees = parseFloat(paidInput);
    const paidAmountPaise = isNaN(enteredPaidRupees) ? totals.grand : Math.round(enteredPaidRupees * 100);

    if (paidAmountPaise > totals.grand) {
      Alert.alert('Invalid Amount', `Paid amount cannot exceed grand total (${formatRupees(totals.grand)}).`);
      return;
    }

    // Determine status based on paid amount vs grand total
    let status: TransactionStatus = 'PAID';
    if (paidAmountPaise === 0) {
      status = 'UNPAID';
    } else if (paidAmountPaise < totals.grand) {
      status = 'PARTIAL';
    }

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
          subtotal: totals.subtotal || 0,
          discountAmount: 0,
          cgstAmount: totals.cgst || 0,
          sgstAmount: totals.sgst || 0,
          igstAmount: totals.igst || 0,
          roundOffAmount: 0,
          grandTotal: totals.grand || 0,
          paidAmount: paidAmountPaise,
          paymentMode,
          status,
          isVoided: 0,
        },
        draftItems.map((d) => ({
          productId: d.productId,
          serialNumber: d.serialNumber || null,
          warrantyPeriod: d.warrantyPeriod || null,
          quantity: Number(d.quantity) || 1,
          unitPrice: Number(d.unitPricePaise) || 0,
          discountAmount: 0,
          taxAmount: Number(d.taxAmountPaise) || 0,
          total: Number(d.totalPaise) || 0,
        }))
      );

      navigation.replace('InvoiceDetail', { transactionId: createdId });
    } catch (err) {
      console.error('Invoice commit error:', err);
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

            {/* Partial / Down-Payment Input */}
            <View className="bg-white p-4 rounded-xl border border-slate-200 mb-4">
              <Text className="text-xs font-bold text-ink-secondary uppercase mb-1">
                Amount Paid Now (₹)
              </Text>
              <TextInput
                value={paidInput}
                onChangeText={setPaidInput}
                keyboardType="numeric"
                placeholder="0.00"
                className="border border-slate-300 rounded-xl p-3 text-base font-bold text-ink-primary bg-slate-50"
              />
              <Text className="text-[11px] text-ink-secondary mt-1">
                Leave equal to grand total for full payment, or set to 0 for full Udhar.
              </Text>
            </View>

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
                  <Text className="text-xs font-bold text-brand-600">{formatRupees(item.salePrice)}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};