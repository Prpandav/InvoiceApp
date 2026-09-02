import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import * as SecureStore from 'expo-secure-store';
import { User, BusinessProfile } from '../types/models';
import { apiClient } from '../api/client';
import { db } from '../database/sqlite';

interface AuthContextType {
    user: User | null;
    activeBusiness: BusinessProfile | null;
    loading: boolean;
    login: (token: string, userData: User, businessData?: BusinessProfile | null) => Promise<void>;
    setBusiness: (business: BusinessProfile) => void;
    logout: () => Promise<void>;
    refreshBusiness: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [activeBusiness, setActiveBusiness] = useState<BusinessProfile | null>(null);
    const [loading, setLoading] = useState<boolean>(true);

    const loadLocalBusiness = useCallback(() => {
        try {
            const row = db.getFirstSync<any>(
                'SELECT * FROM business_profile ORDER BY updated_at DESC LIMIT 1'
            );
            if (row) {
                setActiveBusiness({
                    id: row.id,
                    userId: row.user_id,
                    businessName: row.business_name,
                    phone: row.phone,
                    email: row.email,
                    gstin: row.gstin,
                    stateCode: row.state_code || '24',
                    upiId: row.upi_id,
                    bankName: row.bank_name,
                    bankAccountNo: row.bank_account_no,
                    bankIfsc: row.bank_ifsc,
                    address: row.address,
                    logoUri: row.logo_uri,
                    invoiceFooterNote: row.invoice_footer_note,
                });
            } else {
                setActiveBusiness(null);
            }
        } catch (err) {
            console.error('Failed to load local business profile:', err);
        }
    }, []);

    const checkAuthSession = useCallback(async () => {
        try {
            setLoading(true);
            const storedUser = await SecureStore.getItemAsync('user_data');
            const storedToken = await SecureStore.getItemAsync('auth_token');

            if (storedUser && storedToken) {
                setUser(JSON.parse(storedUser));
                loadLocalBusiness();
            } else {
                setUser(null);
                setActiveBusiness(null);
            }
        } catch (e) {
            console.error('Failed to load auth session:', e);
        } finally {
            setLoading(false);
        }
    }, [loadLocalBusiness]);

    useEffect(() => {
        checkAuthSession();
    }, [checkAuthSession]);

    const login = async (token: string, userData: User, businessData?: BusinessProfile | null) => {
        await SecureStore.setItemAsync('auth_token', token);
        await SecureStore.setItemAsync('user_data', JSON.stringify(userData));
        setUser(userData);

        if (businessData && businessData.id) {
            setBusiness(businessData);
            return;
        }

        try {
            const res = await apiClient.get('/business');
            const b = res.data?.businesses && Array.isArray(res.data.businesses) 
                ? res.data.businesses[0] 
                : res.data;

            if (b && b.id) {
                db.runSync(
                    `INSERT OR REPLACE INTO business_profile 
           (id, user_id, business_name, phone, email, gstin, state_code, upi_id, bank_name, bank_account_no, bank_ifsc, address, logo_uri, invoice_footer_note, is_synced)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
                    [
                        b.id,
                        userData.id,
                        b.businessName,
                        b.phone,
                        b.email,
                        b.gstin || null,
                        b.stateCode || '24',
                        b.upiId || null,
                        b.bankName || null,
                        b.bankAccountNo || null,
                        b.bankIfsc || null,
                        b.address || null,
                        b.logoUri || null,
                        b.invoiceFooterNote || 'Thank you for your business!',
                    ]
                );
                loadLocalBusiness();
            }
        } catch (e) {
            console.warn('Could not sync business profile on login:', e);
            loadLocalBusiness();
        }
    };

    const setBusiness = (business: BusinessProfile) => {
        db.runSync(
            `INSERT OR REPLACE INTO business_profile 
       (id, user_id, business_name, phone, email, gstin, state_code, upi_id, bank_name, bank_account_no, bank_ifsc, address, logo_uri, invoice_footer_note, is_synced)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
            [
                business.id,
                business.userId,
                business.businessName,
                business.phone,
                business.email,
                business.gstin || null,
                business.stateCode || '24',
                business.upiId || null,
                business.bankName || null,
                business.bankAccountNo || null,
                business.bankIfsc || null,
                business.address || null,
                business.logoUri || null,
                business.invoiceFooterNote || 'Thank you for your business!',
            ]
        );
        // Triggers instant navigation update across the app
        setActiveBusiness(business);
    };

    const logout = async () => {
        await SecureStore.deleteItemAsync('auth_token');
        await SecureStore.deleteItemAsync('user_data');
        setUser(null);
        setActiveBusiness(null);
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                activeBusiness,
                loading,
                login,
                setBusiness,
                logout,
                refreshBusiness: loadLocalBusiness,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};