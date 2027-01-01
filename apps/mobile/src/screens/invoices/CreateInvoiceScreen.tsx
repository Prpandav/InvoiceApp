import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  FlatList,
  Alert,
  TextInput,
  BackHandler,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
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
import { PartyForm } from '../../components/forms/PartyForm';

export const CreateInvoiceScreen = ({ navigation, route }: any) => {
  const { activeBusiness } = useAuth();

  const [parties, setParties] = useState<Party[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedParty, setSelectedParty] = useState<Party | null>(null);
  const [draftItems, setDraftItems] = useState<InvoiceDraftItem[]>([]);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('CASH');

  // Partial Payment State
  const [paidInput, setPaidInput] = useState('');

  // Modals & Search States
  const [partyModalVisible, setPartyModalVisible] = useState(false);
  const [partyFormModalVisible, setPartyFormModalVisible] = useState(false);
  const [productModalVisible, setProductModalVisible] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const [partySearch, setPartySearch] = useState('');

  const handleBackPress = () => {
    if (draftItems.length > 0) {
      Alert.alert(
        'Discard Bill?',
        'You have items in your cart. Are you sure you want to discard this bill?',
        [
          { text: 'Keep Editing', style: 'cancel' },
          { text: 'Discard', style: 'destructive', onPress: () => navigation.goBack() },
        ]
      );
      return true;
    }
    navigation.goBack();
    return true;
  };

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', handleBackPress);
    return () => subscription.remove();
  }, [draftItems]);

  useEffect(() => {
    if (activeBusiness?.id) {
      const allParties = partyDao.getAll(activeBusiness.id);
      setParties(allParties);
      setProducts(productDao.getAll(activeBusiness.id));

      if (route?.params?.partyId) {
        const found = allParties.find((p) => p.id === route.params.partyId);
        if (found) setSelectedParty(found);
      } else if (route?.params?.party) {
        setSelectedParty(route.params.party);
      }
    }
  }, [activeBusiness, route?.params]);

  const executeAddProduct = (prod: Product) => {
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

  const handleAddProduct = (prod: Product) => {
    if (prod.stockQuantity <= 0) {
      Alert.alert(
        'Out of Stock',
        `"${prod.name}" has 0 stock available. Add to bill anyway?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Add Anyway', onPress: () => executeAddProduct(prod) },
        ]
      );
      return;
    }
    executeAddProduct(prod);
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
        selectedParty?.stateCode || activeBusiness?.stateCode || '24'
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

  const updateDefaultPaid = (items: InvoiceDraftItem[], mode = paymentMode) => {
    if (mode === 'CREDIT') {
      setPaidInput('0');
      return;
    }
    let grand = 0;
    items.forEach((i) => {
      const taxCalc = calculateItemTax(
        i.unitPricePaise,
        i.quantity,
        0,
        i.taxRate,
        activeBusiness?.stateCode || '24',
        selectedParty?.stateCode || activeBusiness?.stateCode || '24'
      );
      grand += taxCalc.grandTotalPaise || i.unitPricePaise * i.quantity;
    });
    setPaidInput((grand / 100).toString());
  };

  const handleSelectPaymentMode = (mode: PaymentMode) => {
    setPaymentMode(mode);
    if (mode === 'CREDIT') {
      setPaidInput('0');
    } else if (paidInput === '0' || !paidInput) {
      setPaidInput((totals.grand / 100).toString());
    }
  };

  const handleSaveInvoice = () => {
    if (!selectedParty) {
      Alert.alert('Customer Required', 'Please select or add a customer to generate this bill.');
      return;
    }

    if (draftItems.length === 0) {
      Alert.alert('Empty Bill', 'Please add at least one product.');
      return;
    }
    if (!activeBusiness?.id) return;

    const enteredPaidRupees = parseFloat(paidInput);
    const paidAmountPaise = isNaN(enteredPaidRupees)
      ? (paymentMode === 'CREDIT' ? 0 : totals.grand)
      : Math.round(enteredPaidRupees * 100);

    if (paidAmountPaise > totals.grand) {
      Alert.alert('Invalid Amount', `Paid amount cannot exceed grand total (${formatRupees(totals.grand)}).`);
      return;
    }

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
          partyId: selectedParty.id,
          placeOfSupplyStateCode: selectedParty.stateCode || activeBusiness.stateCode || '24',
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

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        Boolean(p.barcode && p.barcode.toLowerCase().includes(q)) ||
        Boolean(p.hsnSacCode && p.hsnSacCode.toLowerCase().includes(q))
    );
  }, [products, productSearch]);

  const filteredParties = useMemo(() => {
    if (!partySearch.trim()) return parties;
    const q = partySearch.toLowerCase();
    return parties.filter((p) => p.name.toLowerCase().includes(q) || (p.phoneNumber && p.phoneNumber.includes(q)));
  }, [parties, partySearch]);

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'left', 'right', 'bottom']}>
      {/* Top Header */}
      <View className="w-full bg-white border-b border-slate-200/70 shadow-xs">
        <View className="w-full max-w-6xl mx-auto px-4 md:px-6 py-3.5 flex-row items-center justify-between">
          <TouchableOpacity
            onPress={handleBackPress}
            activeOpacity={0.7}
            className="p-1.5 bg-slate-100 active:bg-slate-200 rounded-xl"
          >
            <Ionicons name="close" size={20} color="#0f172a" />
          </TouchableOpacity>
          <Text className="text-base font-black text-slate-900 tracking-tight">New Tax Invoice</Text>
          <View className="w-8" />
        </View>
      </View>

      <View className="flex-1 bg-surface-canvas items-center">
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingBottom: 110, width: '100%', alignItems: 'center' }}
          keyboardShouldPersistTaps="handled"
        >
          <View className="w-full max-w-6xl mx-auto">
            <View className="flex-col lg:flex-row lg:space-x-6 items-start">
              {/* Left Column: Customer & Items */}
              <View className="w-full lg:flex-1">
        {/* Customer Selector Card */}
        <TouchableOpacity
          onPress={() => {
            setPartySearch('');
            setPartyModalVisible(true);
          }}
          activeOpacity={0.75}
          className={`p-4 rounded-2xl border mb-4 flex-row justify-between items-center shadow-xs ${
            !selectedParty ? 'bg-amber-50/80 border-amber-300' : 'bg-white border-slate-200/80'
          }`}
        >
          <View className="flex-row items-center flex-1 mr-2">
            <View
              className={`w-10 h-10 rounded-xl items-center justify-center mr-3 border ${
                !selectedParty ? 'bg-amber-100 border-amber-200' : 'bg-blue-50 border-blue-100'
              }`}
            >
              <Ionicons name="person" size={18} color={!selectedParty ? '#d97706' : '#2563eb'} />
            </View>
            <View className="flex-1">
              <Text
                className={`text-[10px] font-bold uppercase tracking-wider ${
                  !selectedParty ? 'text-amber-700' : 'text-slate-400'
                }`}
              >
                Customer / Billed To *
              </Text>
              {selectedParty ? (
                <>
                  <Text className="text-sm font-bold text-slate-900 mt-0.5" numberOfLines={1}>
                    {selectedParty.name}
                  </Text>
                  {selectedParty.phoneNumber ? (
                    <Text className="text-xs text-slate-500 font-medium">{selectedParty.phoneNumber}</Text>
                  ) : selectedParty.gstin ? (
                    <Text className="text-xs text-slate-500 font-medium">GSTIN: {selectedParty.gstin}</Text>
                  ) : null}
                </>
              ) : (
                <Text className="text-sm font-bold text-amber-900 mt-0.5">
                  Select Customer (Required)
                </Text>
              )}
            </View>
          </View>
          <View className="flex-row items-center">
            <Text className={`text-xs font-bold mr-1 ${!selectedParty ? 'text-amber-700' : 'text-brand-600'}`}>
              {selectedParty ? 'Change' : '+ Select / Add'}
            </Text>
            <Ionicons name="chevron-forward" size={16} color={!selectedParty ? '#b45309' : '#2563eb'} />
          </View>
        </TouchableOpacity>

        {/* Quick Pick Products Horizontal Scroller */}
        {products.length > 0 && (
          <View className="mb-4">
            <View className="flex-row justify-between items-center mb-2 px-0.5">
              <Text className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Quick Add Items
              </Text>
              <TouchableOpacity onPress={() => setProductModalVisible(true)}>
                <Text className="text-xs font-bold text-brand-600">All Items →</Text>
              </TouchableOpacity>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="flex-row"
              keyboardShouldPersistTaps="handled"
            >
              {products.slice(0, 8).map((p) => (
                <TouchableOpacity
                  key={p.id}
                  onPress={() => handleAddProduct(p)}
                  activeOpacity={0.75}
                  className="bg-white border border-slate-200/80 mr-2 p-2.5 rounded-xl shadow-xs items-start min-w-[110px]"
                >
                  <View className="flex-row items-center justify-between w-full mb-1">
                    <Text className="text-xs font-bold text-slate-900 flex-1 mr-1" numberOfLines={1}>
                      {p.name}
                    </Text>
                    {p.stockQuantity <= 0 && (
                      <View className="bg-rose-50 border border-rose-200 px-1 py-0.5 rounded">
                        <Text className="text-[9px] font-black text-rose-600">0 Left</Text>
                      </View>
                    )}
                  </View>
                  <Text className="text-xs font-black text-brand-600 mt-0.5">
                    {formatRupees(p.salePrice)}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Line Items Header & Add Button */}
        <View className="mb-2.5 flex-row justify-between items-center px-0.5">
          <Text className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            Cart Items ({draftItems.length})
          </Text>
          <TouchableOpacity
            onPress={() => {
              setProductSearch('');
              setProductModalVisible(true);
            }}
            activeOpacity={0.75}
            className="flex-row items-center bg-brand-50 border border-brand-200/80 px-3 py-1.5 rounded-xl"
          >
            <Ionicons name="add-circle" size={16} color="#2563eb" />
            <Text className="text-xs font-bold text-brand-700 ml-1">+ Catalog Item</Text>
          </TouchableOpacity>
        </View>

        {draftItems.length === 0 ? (
          <TouchableOpacity
            onPress={() => {
              setProductSearch('');
              setProductModalVisible(true);
            }}
            activeOpacity={0.75}
            className="p-8 border border-dashed border-slate-300 rounded-2xl items-center mb-4 bg-white justify-center shadow-xs"
          >
            <View className="w-12 h-12 rounded-2xl bg-blue-50 items-center justify-center mb-2">
              <Ionicons name="cart-outline" size={24} color="#2563eb" />
            </View>
            <Text className="text-sm font-bold text-slate-800">Your Cart is Empty</Text>
            <Text className="text-xs text-slate-400 text-center mt-0.5">
              Tap here to browse inventory and add items.
            </Text>
          </TouchableOpacity>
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

              </View>

              {/* Right Column: Payment & Totals */}
              <View className="w-full lg:w-96 mt-4 lg:mt-0">
                {/* Payment and Financial Breakdown */}
                {draftItems.length > 0 && (
                  <View className="w-full">
                    <PaymentSelector selectedMode={paymentMode} onSelectMode={handleSelectPaymentMode} />

                    {/* Partial / Down-Payment Input */}
                    <View className="bg-white p-4 rounded-2xl border border-slate-200/80 mb-4 shadow-xs">
                      <Text className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                        Amount Received (₹)
                      </Text>
                      <TextInput
                        value={paidInput}
                        onChangeText={setPaidInput}
                        keyboardType="numeric"
                        placeholder="0.00"
                        className="border border-slate-200 rounded-xl p-3 text-lg font-black text-slate-900 bg-slate-50"
                      />
                      <Text className="text-[11px] text-slate-400 mt-1.5">
                        {paymentMode === 'CREDIT'
                          ? 'Default for Udhar is ₹0.00 (Customer pays later). Enter any downpayment received.'
                          : `Default is full payment (${formatRupees(totals.grand)}). Enter 0 for full Udhar/Credit.`}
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

                    {/* Desktop Dedicated Save & Print Button */}
                    <View className="hidden lg:flex mt-4">
                      <Button
                        title="Save & Print Bill"
                        size="lg"
                        onPress={handleSaveInvoice}
                        icon={<Ionicons name="checkmark-circle" size={18} color="#fff" />}
                      />
                    </View>
                  </View>
                )}
              </View>
            </View>
          </View>
        </ScrollView>

      {/* Floating Bottom Cart Dock (Mobile only) */}
      {draftItems.length > 0 && (
        <View className="absolute bottom-0 left-0 right-0 p-3.5 bg-white/95 border-t border-slate-200/80 shadow-2xl flex-row items-center justify-between lg:hidden">
          <View className="shrink-0 mr-3">
            <Text className="text-[10px] font-bold text-slate-400 uppercase" numberOfLines={1}>
              {draftItems.reduce((acc, it) => acc + it.quantity, 0)} Units • Total
            </Text>
            <Text
              className="text-lg font-black text-slate-900"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              {formatRupees(totals.grand)}
            </Text>
          </View>
          <View className="flex-1 min-w-0">
            <Button
              title="Save & Print Bill"
              size="md"
              onPress={handleSaveInvoice}
              icon={<Ionicons name="checkmark-circle" size={17} color="#fff" />}
            />
          </View>
        </View>
      )}
      </View>

      {/* Select Customer Modal with Search & Add Customer Shortcut */}
      <Modal visible={partyModalVisible} animationType="slide" transparent onRequestClose={() => setPartyModalVisible(false)}>
        <View className="flex-1 justify-end md:justify-center md:items-center bg-black/60 p-0 md:p-4">
          <View
            className="bg-white p-5 rounded-t-3xl md:rounded-3xl w-full md:max-w-lg shadow-2xl overflow-hidden flex-col"
            style={{ height: '85%', maxHeight: 680 }}
          >
            <View className="flex-row justify-between items-center mb-3 shrink-0">
              <Text className="text-lg font-black text-slate-900 tracking-tight">Select Customer *</Text>
              <View className="flex-row items-center">
                <TouchableOpacity
                  onPress={() => {
                    setPartyModalVisible(false);
                    setPartyFormModalVisible(true);
                  }}
                  activeOpacity={0.75}
                  className="bg-brand-50 border border-brand-200 px-3 py-1.5 rounded-xl flex-row items-center mr-2"
                >
                  <Ionicons name="person-add" size={14} color="#2563eb" />
                  <Text className="text-xs font-bold text-brand-600 ml-1">+ New Customer</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setPartyModalVisible(false)} className="p-1">
                  <Ionicons name="close-circle" size={24} color="#94a3b8" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Search Customer Input */}
            <View className="flex-row items-center bg-slate-100 rounded-xl px-3 h-11 mb-3 border border-slate-200/80 shrink-0">
              <Ionicons name="search" size={16} color="#64748B" />
              <TextInput
                value={partySearch}
                onChangeText={setPartySearch}
                placeholder="Search by name or phone..."
                placeholderTextColor="#94A3B8"
                className="flex-1 ml-2 text-sm text-slate-900 font-medium"
              />
            </View>

            <FlatList
              className="flex-1"
              style={{ flex: 1 }}
              data={filteredParties}
              keyExtractor={(p) => p.id}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={
                <View className="py-8 items-center">
                  <Text className="text-sm font-bold text-slate-700">No customer found</Text>
                  <TouchableOpacity
                    onPress={() => {
                      setPartyModalVisible(false);
                      setPartyFormModalVisible(true);
                    }}
                    className="mt-3 bg-brand-600 px-4 py-2 rounded-xl flex-row items-center"
                  >
                    <Ionicons name="add" size={16} color="#fff" />
                    <Text className="text-xs font-bold text-white ml-1">
                      {partySearch ? `Add "${partySearch}" as Customer` : 'Add New Customer'}
                    </Text>
                  </TouchableOpacity>
                </View>
              }
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => {
                    setSelectedParty(item);
                    setPartyModalVisible(false);
                  }}
                  activeOpacity={0.7}
                  className="p-3 mb-2 rounded-xl border border-slate-200/80 flex-row justify-between items-center active:bg-slate-50"
                >
                  <View>
                    <Text className="font-bold text-sm text-slate-900">{item.name}</Text>
                    <Text className="text-xs text-slate-500">{item.phoneNumber || 'No phone'}</Text>
                  </View>
                  {item.balance > 0 && (
                    <Text className="text-xs font-bold text-rose-600">
                      Udhar: {formatRupees(item.balance)}
                    </Text>
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      {/* Select Product Modal with Search */}
      <Modal visible={productModalVisible} animationType="slide" transparent onRequestClose={() => setProductModalVisible(false)}>
        <View className="flex-1 justify-end md:justify-center md:items-center bg-black/60 p-0 md:p-4">
          <View
            className="bg-white p-5 rounded-t-3xl md:rounded-3xl w-full md:max-w-xl shadow-2xl overflow-hidden flex-col"
            style={{ height: '85%', maxHeight: 680 }}
          >
            <View className="flex-row justify-between items-center mb-3 shrink-0">
              <Text className="text-lg font-black text-slate-900 tracking-tight">Choose Product</Text>
              <TouchableOpacity onPress={() => setProductModalVisible(false)} className="p-1">
                <Ionicons name="close-circle" size={24} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            {/* Search Product Input */}
            <View className="flex-row items-center bg-slate-100 rounded-xl px-3 h-11 mb-3 border border-slate-200/80 shrink-0">
              <Ionicons name="search" size={16} color="#64748B" />
              <TextInput
                value={productSearch}
                onChangeText={setProductSearch}
                placeholder="Search item name, barcode, or HSN..."
                placeholderTextColor="#94A3B8"
                className="flex-1 ml-2 text-sm text-slate-900 font-medium"
              />
            </View>

            <FlatList
              className="flex-1"
              style={{ flex: 1 }}
              data={filteredProducts}
              keyExtractor={(p) => p.id}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={
                <View className="py-12 items-center justify-center">
                  <Ionicons name="cube-outline" size={32} color="#94a3b8" />
                  <Text className="text-sm font-bold text-slate-700 mt-2">
                    No matching products
                  </Text>
                  <Text className="text-xs text-slate-500 mt-1 text-center">
                    Try a different name, barcode, or HSN code.
                  </Text>
                </View>
              }
              renderItem={({ item }) => {
                const isOutOfStock = item.stockQuantity <= 0;
                return (
                  <TouchableOpacity
                    onPress={() => handleAddProduct(item)}
                    activeOpacity={0.7}
                    className="p-3.5 mb-2 rounded-xl border border-slate-200/80 flex-row justify-between items-center active:bg-slate-50"
                  >
                    <View className="flex-1 mr-2">
                      <View className="flex-row items-center">
                        <Text className="font-bold text-sm text-slate-900">{item.name}</Text>
                        {isOutOfStock && (
                          <View className="ml-2 bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded">
                            <Text className="text-[10px] font-black text-rose-600">0 Left</Text>
                          </View>
                        )}
                      </View>
                      <Text className="text-xs text-slate-500 font-medium mt-0.5">
                        Stock: {item.stockQuantity} {item.unitOfMeasure} • Tax: {item.taxRate}%
                      </Text>
                    </View>
                    <Text className="text-sm font-black text-brand-600">{formatRupees(item.salePrice)}</Text>
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        </View>
      </Modal>

      {/* Quick Add Customer Modal */}
      <Modal visible={partyFormModalVisible} animationType="slide" transparent onRequestClose={() => setPartyFormModalVisible(false)}>
        <PartyForm
          defaultType="CUSTOMER"
          onClose={() => setPartyFormModalVisible(false)}
          onSuccess={(createdParty) => {
            setPartyFormModalVisible(false);
            if (activeBusiness?.id) {
              const updated = partyDao.getAll(activeBusiness.id);
              setParties(updated);
            }
            if (createdParty) {
              setSelectedParty(createdParty);
            }
          }}
        />
      </Modal>
    </SafeAreaView>
  );
};