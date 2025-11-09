"use client";

import { useState, useEffect } from "react";
import { getFilterOptionsAction, getAvailableChainsAction } from "./actions";
import { CHAIN_NAMES } from "@/config/contracts";

type Props = {
  type: 'BUY' | 'SELL';
  onFilterChange: (filters: any) => void;
};

export default function MarketplaceFilters({ type, onFilterChange }: Props) {
  const [options, setOptions] = useState<any>({ fiatCurrencies: [], methods: [] });
  const [availableChains, setAvailableChains] = useState<number[]>([]);
  const [filters, setFilters] = useState({
    chainId: 0,
    fiatCurrency: 'all',
    method: 'all',
    minRating: 0,
    sortBy: 'createdAt',
    sortOrder: 'desc',
  });

  useEffect(() => {
    loadOptions();
    loadAvailableChains();
  }, []);

  const loadOptions = async () => {
    const result = await getFilterOptionsAction();
    if (result.ok) {
      setOptions(result.options);
    }
  };

  const loadAvailableChains = async () => {
    const result = await getAvailableChainsAction();
    if (result.ok) {
      setAvailableChains(result.chains || []);
    }
  };

  const handleFilterChange = (key: string, value: any) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    onFilterChange(newFilters);
  };

  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-6 mb-6">
      <h3 className="text-lg font-bold text-white mb-4">Filters</h3>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-400 mb-2">Network</label>
          <select
            value={filters.chainId}
            onChange={(e) => handleFilterChange('chainId', Number(e.target.value))}
            className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-purple-500"
          >
            <option value={0}>All Networks</option>
            {availableChains.map((chainId) => (
              <option key={chainId} value={chainId}>
                {CHAIN_NAMES[chainId] || `Chain ${chainId}`}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-400 mb-2">Currency</label>
          <select
            value={filters.fiatCurrency}
            onChange={(e) => handleFilterChange('fiatCurrency', e.target.value)}
            className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-purple-500"
          >
            <option value="all">All Currencies</option>
            {options.fiatCurrencies.map((currency: string) => (
              <option key={currency} value={currency}>{currency}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-400 mb-2">Payment Method</label>
          <select
            value={filters.method}
            onChange={(e) => handleFilterChange('method', e.target.value)}
            className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-purple-500"
          >
            <option value="all">All Methods</option>
            {options.methods.map((method: string) => (
              <option key={method} value={method}>{method}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-400 mb-2">Min Rating</label>
          <select
            value={filters.minRating}
            onChange={(e) => handleFilterChange('minRating', parseFloat(e.target.value))}
            className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-purple-500"
          >
            <option value={0}>Any Rating</option>
            <option value={2}>2+ ⭐⭐</option>
            <option value={3}>3+ ⭐⭐⭐</option>
            <option value={4}>4+ ⭐⭐⭐⭐</option>
            <option value={5}>5 ⭐⭐⭐⭐⭐</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-400 mb-2">Sort By</label>
          <select
            value={filters.sortBy}
            onChange={(e) => handleFilterChange('sortBy', e.target.value)}
            className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:border-purple-500"
          >
            <option value="createdAt">Newest First</option>
            <option value="rating">Best Rating</option>
            <option value="trades">Most Trades</option>
          </select>
        </div>
      </div>

      {(filters.chainId !== 0 || filters.fiatCurrency !== 'all' || filters.method !== 'all' || filters.minRating > 0) && (
        <div className="mt-4 flex items-center gap-2 flex-wrap">
          <span className="text-sm text-gray-400">Active filters:</span>
          <div className="flex flex-wrap gap-2">
            {filters.chainId !== 0 && (
              <span className="px-3 py-1 bg-blue-500/20 text-blue-400 rounded-full text-xs border border-blue-500/30">
                {CHAIN_NAMES[filters.chainId] || `Chain ${filters.chainId}`}
              </span>
            )}
            {filters.fiatCurrency !== 'all' && (
              <span className="px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-xs border border-green-500/30">
                {filters.fiatCurrency}
              </span>
            )}
            {filters.method !== 'all' && (
              <span className="px-3 py-1 bg-purple-500/20 text-purple-400 rounded-full text-xs border border-purple-500/30">
                {filters.method}
              </span>
            )}
            {filters.minRating > 0 && (
              <span className="px-3 py-1 bg-yellow-500/20 text-yellow-400 rounded-full text-xs border border-yellow-500/30">
                {filters.minRating}+ ⭐
              </span>
            )}
            <button
              onClick={() => {
                const resetFilters = {
                  chainId: 0,
                  fiatCurrency: 'all',
                  method: 'all',
                  minRating: 0,
                  sortBy: 'createdAt',
                  sortOrder: 'desc',
                };
                setFilters(resetFilters);
                onFilterChange(resetFilters);
              }}
              className="px-3 py-1 bg-red-500/20 text-red-400 rounded-full text-xs hover:bg-red-500/30 transition-all border border-red-500/30"
            >
              Clear all
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
