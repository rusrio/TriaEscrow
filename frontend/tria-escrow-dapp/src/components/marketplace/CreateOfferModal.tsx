"use client";

import { useState, useEffect } from "react";
import { useAccount } from "wagmi";
import { createOfferAction } from "./actions";
import { SUPPORTED_CHAINS, CHAIN_NAMES } from "@/config/contracts";
import { useAllowedTokens } from "@/hooks/useAllowedTokens";
import { useExchangeRates, convertCurrency } from "@/hooks/useExchangeRates";
import toast from "react-hot-toast";

type Props = {
  onClose: () => void;
  onSuccess: () => void;
};

export default function CreateOfferModal({ onClose, onSuccess }: Props) {
  const { address, chainId } = useAccount();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [step, setStep] = useState<"form" | "preview">("form");

  const { tokens: allowedTokens, loading: tokensLoading } = useAllowedTokens();
  const { rates: exchangeRates } = useExchangeRates();

  const [formData, setFormData] = useState({
    type: "SELL" as "BUY" | "SELL",
    chainId: chainId || 11155111,
    assetType: "ERC20",
    tokenSymbol: "",
    tokenAddress: "",
    tokenDecimals: 6,
    amount: "",
    description: "",
    method: "",
    minAmountFiat: "",
    maxAmountFiat: "",
    fiatCurrency: "USD",
  });

  const getTotalFiatValue = () => {
    const cryptoAmount = parseFloat(formData.amount) || 0;
    if (cryptoAmount <= 0) return 0;

    const valueInUSD = cryptoAmount * 1;

    if (formData.fiatCurrency === "USD") {
      return valueInUSD;
    }

    return convertCurrency(
      valueInUSD,
      "USD",
      formData.fiatCurrency,
      exchangeRates
    );
  };

  const handlePreview = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.tokenSymbol || !formData.tokenAddress) {
      toast.error("Please select a token");
      return;
    }

    const cryptoAmount = parseFloat(formData.amount);
    if (cryptoAmount <= 0) {
      toast.error("Amount must be greater than 0");
      return;
    }

    const min = parseFloat(formData.minAmountFiat);
    const max = parseFloat(formData.maxAmountFiat);

    if (min <= 0) {
      toast.error("Min amount must be greater than 0");
      return;
    }

    if (max <= 0) {
      toast.error("Max amount must be greater than 0");
      return;
    }

    if (min >= max) {
      toast.error("Min amount must be less than max amount");
      return;
    }

    const totalFiatValue = getTotalFiatValue();

    if (min > totalFiatValue) {
      toast.error(
        `Min amount (${min.toFixed(2)} ${
          formData.fiatCurrency
        }) cannot exceed total value (${totalFiatValue.toFixed(2)} ${
          formData.fiatCurrency
        })`
      );
      return;
    }

    if (max > totalFiatValue) {
      toast.error(
        `Max amount (${max.toFixed(2)} ${
          formData.fiatCurrency
        }) cannot exceed total value (${totalFiatValue.toFixed(2)} ${
          formData.fiatCurrency
        })`
      );
      return;
    }

    setStep("preview");
  };

  const handleConfirm = async () => {
    if (!address) {
      toast.error("Please connect your wallet");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const result = await createOfferAction({
        merchantAddress: address,
        type: formData.type,
        chainId: formData.chainId,
        assetType: "ERC20",
        tokenSymbol: formData.tokenSymbol,
        amount: formData.amount,
        description: formData.description,
        method: formData.method,
        minAmountFiat: formData.minAmountFiat,
        maxAmountFiat: formData.maxAmountFiat,
        fiatCurrency: formData.fiatCurrency,
      });

      if (result.ok) {
        toast.success("Offer created successfully! 🎉");
        onSuccess();
      } else {
        setError(result.error || "Failed to create offer");
        toast.error(result.error || "Failed to create offer");
        setStep("form");
      }
    } catch (err: any) {
      console.error("Error creating offer:", err);
      setError("An unexpected error occurred");
      toast.error("An unexpected error occurred");
      setStep("form");
    } finally {
      setLoading(false);
    }
  };

  const selectToken = (token: any) => {
    setFormData({
      ...formData,
      tokenSymbol: token.symbol,
      tokenAddress: token.address,
      tokenDecimals: token.decimals,
    });
  };

  const totalFiatValue = getTotalFiatValue();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#0a1117] border border-white/10 rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/10">
          <div>
            <h2 className="text-2xl font-bold text-white">
              {step === "form" ? "Create Offer" : "Confirm Your Offer"}
            </h2>
            {chainId && (
              <p className="text-gray-400 text-sm mt-1">
                Network: {CHAIN_NAMES[chainId] || `Chain ${chainId}`}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors hover:bg-white/10 rounded-lg p-2"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {step === "form" && (
          <form onSubmit={handlePreview} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">
                Offer Type
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, type: "SELL" })}
                  className={`px-4 py-4 rounded-xl font-semibold transition-all ${
                    formData.type === "SELL"
                      ? "bg-gradient-to-r from-green-500 to-emerald-500 text-white scale-105 shadow-lg shadow-green-500/20"
                      : "bg-white/5 text-gray-400 hover:bg-white/10 hover:cursor-pointer"
                  }`}
                >
                  <div className="text-2xl mb-1">💰</div>
                  Sell Crypto
                </button>
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, type: "BUY" })}
                  className={`px-4 py-4 rounded-xl font-semibold transition-all ${
                    formData.type === "BUY"
                      ? "bg-gradient-to-r from-blue-500 to-cyan-500 text-white scale-105 shadow-lg shadow-blue-500/20"
                      : "bg-white/5 text-gray-400 hover:bg-white/10 hover:cursor-pointer"
                  }`}
                >
                  <div className="text-2xl mb-1">💸</div>
                  Buy Crypto
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">
                Select Token (Stablecoin)
              </label>

              {tokensLoading ? (
                <div className="grid grid-cols-2 gap-3">
                  {[1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className="p-4 rounded-xl bg-white/5 animate-pulse"
                    >
                      <div className="h-6 bg-white/10 rounded w-16 mb-2"></div>
                      <div className="h-4 bg-white/10 rounded w-24"></div>
                    </div>
                  ))}
                </div>
              ) : allowedTokens.length === 0 ? (
                <div className="bg-orange-500/10 border border-orange-500/20 rounded-xl p-4 text-center">
                  <p className="text-orange-400 text-sm">
                    No tokens available for this network
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {allowedTokens.map((token: any) => (
                    <button
                      key={token.address}
                      type="button"
                      onClick={() => selectToken(token)}
                      className={`p-4 rounded-xl border-2 transition-all hover:scale-105 ${
                        formData.tokenAddress.toLowerCase() ===
                        token.address.toLowerCase()
                          ? "bg-purple-500/20 border-purple-500 text-purple-400 scale-105"
                          : "bg-white/5 border-white/10 text-gray-400 hover:border-white/30"
                      }`}
                    >
                      <p className="font-bold text-lg">{token.symbol}</p>
                      <p className="text-xs opacity-70 truncate">
                        {token.name}
                      </p>
                    </button>
                  ))}
                </div>
              )}

              {formData.tokenSymbol && (
                <p className="text-gray-500 text-xs mt-2">
                  Selected: {formData.tokenSymbol}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">
                Amount {formData.tokenSymbol && `(${formData.tokenSymbol})`}
              </label>
              <input
                type="number"
                step="0.01"
                value={formData.amount}
                onChange={(e) =>
                  setFormData({ ...formData, amount: e.target.value })
                }
                placeholder="e.g., 100.00"
                disabled={!formData.tokenSymbol}
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
                required
              />
              <p className="text-gray-500 text-xs mt-1">
                {formData.tokenSymbol
                  ? `Amount of ${
                      formData.tokenSymbol
                    } you want to ${formData.type.toLowerCase()}`
                  : "Select a token first"}
              </p>

              {totalFiatValue > 0 && (
                <div className="mt-3 p-3 bg-green-500/10 border border-green-500/20 rounded-lg">
                  <p className="text-green-400 text-xs">
                    ≈ {totalFiatValue.toFixed(2)} {formData.fiatCurrency}
                  </p>
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">
                Fiat Currency
              </label>
              <select
                value={formData.fiatCurrency}
                onChange={(e) =>
                  setFormData({ ...formData, fiatCurrency: e.target.value })
                }
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-purple-500"
                required
              >
                <option value="USD">🇺🇸 USD - US Dollar</option>
                <option value="EUR">🇪🇺 EUR - Euro</option>
                <option value="GBP">🇬🇧 GBP - British Pound</option>
                <option value="JPY">🇯🇵 JPY - Japanese Yen</option>
                <option value="CAD">🇨🇦 CAD - Canadian Dollar</option>
                <option value="AUD">🇦🇺 AUD - Australian Dollar</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">
                  Min Amount
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="1"
                    value={formData.minAmountFiat}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        minAmountFiat: e.target.value,
                      })
                    }
                    placeholder="50"
                    className="w-full px-4 py-3 pr-14 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
                    required
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 font-medium text-sm">
                    {formData.fiatCurrency}
                  </span>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">
                  Max Amount
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="1"
                    value={formData.maxAmountFiat}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        maxAmountFiat: e.target.value,
                      })
                    }
                    placeholder="10000"
                    className="w-full px-4 py-3 pr-14 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
                    required
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 font-medium text-sm">
                    {formData.fiatCurrency}
                  </span>
                </div>
              </div>
            </div>

            {totalFiatValue && totalFiatValue > 0 ? (
              <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
                <p className="text-blue-400 text-xs font-semibold mb-2">
                  Fiat Range Validation:
                </p>
                <ul className="text-blue-400/80 text-xs space-y-1">
                  <li>
                    ✓ Min must be: 0 &lt; min &lt;{" "}
                    {Number(totalFiatValue).toFixed(2)} {formData.fiatCurrency}
                  </li>
                  <li>
                    ✓ Max must be: min &lt; max ≤{" "}
                    {Number(totalFiatValue).toFixed(2)} {formData.fiatCurrency}
                  </li>
                </ul>
              </div>
            ) : null}

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">
                Payment Method
              </label>
              <select
                value={formData.method}
                onChange={(e) =>
                  setFormData({ ...formData, method: e.target.value })
                }
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-purple-500"
                required
              >
                <option value="">Select payment method</option>
                <option value="Bank Transfer">🏦 Bank Transfer</option>
                <option value="PayPal">💳 PayPal</option>
                <option value="Venmo">💰 Venmo</option>
                <option value="Zelle">⚡ Zelle</option>
                <option value="Cash App">💵 Cash App</option>
                <option value="Wise">🌍 Wise (TransferWise)</option>
                <option value="Revolut">🔵 Revolut</option>
                <option value="Skrill">💎 Skrill</option>
                <option value="Cash in Person">💵 Cash in Person</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">
                Description <span className="text-gray-600">(optional)</span>
              </label>
              <textarea
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder="Add any additional details about your offer..."
                rows={3}
                maxLength={500}
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 resize-none"
              />
              <p className="text-gray-500 text-xs mt-1 text-right">
                {formData.description.length}/500
              </p>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-6 py-3 bg-white/5 text-white rounded-xl font-semibold hover:bg-white/10 transition-all"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!formData.tokenSymbol}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-xl font-semibold hover:from-purple-600 hover:to-blue-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Review Offer →
              </button>
            </div>
          </form>
        )}

        {step === "preview" && (
          <div className="space-y-6">
            <div className="bg-gradient-to-br from-white/5 to-white/[0.02] border border-white/10 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <span className="text-sm text-gray-400">Offer Type</span>
                <span
                  className={`px-4 py-2 rounded-lg font-bold text-sm ${
                    formData.type === "SELL"
                      ? "bg-green-500/20 text-green-400 border border-green-500/30"
                      : "bg-blue-500/20 text-blue-400 border border-blue-500/30"
                  }`}
                >
                  {formData.type === "SELL"
                    ? "Sell Crypto"
                    : "Buy Crypto"}
                </span>
              </div>

              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <span className="text-sm text-gray-400">Network</span>
                <span className="text-white font-medium">
                  {CHAIN_NAMES[formData.chainId] || `Chain ${formData.chainId}`}
                </span>
              </div>

              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <span className="text-sm text-gray-400">Token</span>
                <div className="text-right">
                  <p className="text-white font-bold">
                    {formData.amount} {formData.tokenSymbol}
                  </p>
                  <p className="text-gray-500 text-xs">
                    ≈ {totalFiatValue.toFixed(2)} {formData.fiatCurrency}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <span className="text-sm text-gray-400">Trading Limits</span>
                <div className="text-right">
                  <p className="text-white font-medium">
                    {formData.minAmountFiat} - {formData.maxAmountFiat}
                  </p>
                  <p className="text-gray-500 text-xs">
                    {formData.fiatCurrency}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <span className="text-sm text-gray-400">Payment Method</span>
                <span className="text-purple-400 font-medium">
                  {formData.method}
                </span>
              </div>

              {formData.description && (
                <div className="pt-2">
                  <span className="block text-sm text-gray-400 mb-2">
                    Description
                  </span>
                  <p className="text-white text-sm leading-relaxed bg-white/5 rounded-lg p-3">
                    {formData.description}
                  </p>
                </div>
              )}
            </div>

            <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
              <div className="flex gap-3">
                <svg
                  className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <div>
                  <p className="text-sm text-blue-400 font-semibold mb-1">
                    Ready to publish
                  </p>
                  <p className="text-xs text-gray-400">
                    Your offer will be visible to all traders. Make sure you can
                    fulfill the trade terms and have sufficient funds.
                  </p>
                </div>
              </div>
            </div>

            {error && (
              <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
                <p className="text-sm text-red-400">{error}</p>
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep("form")}
                disabled={loading}
                className="flex-1 px-6 py-3 bg-white/5 text-white rounded-xl font-semibold hover:bg-white/10 transition-all disabled:opacity-50"
              >
                ← Edit
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={loading}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-xl font-semibold hover:from-green-600 hover:to-emerald-600 transition-all disabled:opacity-50 shadow-lg shadow-green-500/20"
              >
                {loading ? (
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Creating...
                  </div>
                ) : (
                  <div className="flex items-center justify-center gap-2">
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                    Confirm & Publish
                  </div>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
