import React, { createContext, useContext, useState, useEffect } from 'react';

// Live approximate conversion rates relative to USD (1.00 USD base)
export const CURRENCIES = {
  USD: { code: 'USD', symbol: '$', name: 'US Dollar', flag: '🇺🇸', rate: 1.0, locale: 'en-US' },
  INR: { code: 'INR', symbol: '₹', name: 'Indian Rupee', flag: '🇮🇳', rate: 86.5, locale: 'en-IN' },
  EUR: { code: 'EUR', symbol: '€', name: 'Euro', flag: '🇪🇺', rate: 0.92, locale: 'de-DE' },
  GBP: { code: 'GBP', symbol: '£', name: 'British Pound', flag: '🇬🇧', rate: 0.78, locale: 'en-GB' },
  CAD: { code: 'CAD', symbol: 'CA$', name: 'Canadian Dollar', flag: '🇨🇦', rate: 1.38, locale: 'en-CA' },
  AUD: { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', flag: '🇦🇺', rate: 1.54, locale: 'en-AU' },
  JPY: { code: 'JPY', symbol: '¥', name: 'Japanese Yen', flag: '🇯🇵', rate: 152.0, locale: 'ja-JP' },
  AED: { code: 'AED', symbol: 'AED', name: 'UAE Dirham', flag: '🇦🇪', rate: 3.67, locale: 'ar-AE' },
  SGD: { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', flag: '🇸🇬', rate: 1.35, locale: 'en-SG' },
  CHF: { code: 'CHF', symbol: 'CHF', name: 'Swiss Franc', flag: '🇨🇭', rate: 0.89, locale: 'de-CH' }
};

const CurrencyContext = createContext();

export function CurrencyProvider({ children }) {
  const [currency, setCurrencyState] = useState(() => {
    return localStorage.getItem('globetrotter_currency') || 'USD';
  });

  const setCurrency = (newCurrency) => {
    if (CURRENCIES[newCurrency]) {
      setCurrencyState(newCurrency);
      localStorage.setItem('globetrotter_currency', newCurrency);
    }
  };

  const activeCurrency = CURRENCIES[currency] || CURRENCIES.USD;

  // Convert USD base amount to selected currency amount
  const convertFromUSD = (usdAmount, targetCurrency = currency) => {
    if (usdAmount === null || usdAmount === undefined || isNaN(usdAmount)) return 0;
    const curr = CURRENCIES[targetCurrency] || CURRENCIES.USD;
    return Number(usdAmount) * curr.rate;
  };

  // Convert amount from selected currency back to USD base (for saving to backend)
  const convertToUSD = (amountInCurrency, sourceCurrency = currency) => {
    if (amountInCurrency === null || amountInCurrency === undefined || isNaN(amountInCurrency)) return 0;
    const curr = CURRENCIES[sourceCurrency] || CURRENCIES.USD;
    return Number(amountInCurrency) / curr.rate;
  };

  // Convert between any two currencies
  const convertBetween = (amount, fromCurr, toCurr) => {
    const fromRate = (CURRENCIES[fromCurr] || CURRENCIES.USD).rate;
    const toRate = (CURRENCIES[toCurr] || CURRENCIES.USD).rate;
    const usd = Number(amount) / fromRate;
    return usd * toRate;
  };

  // Format a USD base amount directly into localized string with active currency symbol
  const formatCurrency = (usdAmount, options = {}) => {
    const { targetCurrency = currency, hideSymbol = false, showCode = false } = options;
    const curr = CURRENCIES[targetCurrency] || CURRENCIES.USD;
    const converted = convertFromUSD(usdAmount, targetCurrency);
    
    // Formatting with commas / localization
    const rounded = curr.rate >= 50 ? Math.round(converted) : Math.round(converted * 100) / 100;
    const formattedNumber = new Intl.NumberFormat(curr.locale, {
      minimumFractionDigits: curr.rate >= 50 ? 0 : 0,
      maximumFractionDigits: 2
    }).format(rounded);

    if (hideSymbol) return formattedNumber;
    if (showCode) return `${curr.symbol}${formattedNumber} ${curr.code}`;
    return `${curr.symbol}${formattedNumber}`;
  };

  return (
    <CurrencyContext.Provider value={{
      currency,
      setCurrency,
      activeCurrency,
      currencies: CURRENCIES,
      convertFromUSD,
      convertToUSD,
      convertBetween,
      formatCurrency
    }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return context;
}
