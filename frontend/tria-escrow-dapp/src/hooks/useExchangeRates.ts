"use client";

import { useEffect, useState } from "react";

export type ExchangeRates = {
  USD: number;
  EUR: number;
  GBP: number;
  JPY: number;
  CAD: number;
  AUD: number;
};

export function useExchangeRates() {
  const [rates, setRates] = useState<ExchangeRates | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchRates = async () => {
      try {
        const response = await fetch(
          "https://api.exchangerate-api.com/v4/latest/USD"
        );
        
        if (!response.ok) throw new Error("Failed to fetch exchange rates");
        
        const data = await response.json();
        
        setRates({
          USD: 1,
          EUR: data.rates.EUR || 0.92,
          GBP: data.rates.GBP || 0.79,
          JPY: data.rates.JPY || 149.50,
          CAD: data.rates.CAD || 1.36,
          AUD: data.rates.AUD || 1.53,
        });
        
        setError(null);
      } catch (err) {
        console.error("Error fetching exchange rates:", err);
        setError("Error fetching exchange rates:");
      } finally {
        setLoading(false);
      }
    };

    fetchRates();
    
    const interval = setInterval(fetchRates, 3600000);
    return () => clearInterval(interval);
  }, []);

  return { rates, loading, error };
}

export function convertCurrency(
  amount: number,
  fromCurrency: string,
  toCurrency: string,
  rates: ExchangeRates | null
): number {
  if (!rates) return amount;
  if (fromCurrency === toCurrency) return amount;

  const fromRate = rates[fromCurrency as keyof ExchangeRates] || 1;
  const toRate = rates[toCurrency as keyof ExchangeRates] || 1;

  const inUSD = amount / fromRate;
  return inUSD * toRate;
}
