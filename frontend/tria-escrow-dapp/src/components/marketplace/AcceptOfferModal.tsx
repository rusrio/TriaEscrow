"use client";

import { useState } from "react";
import { useAccount } from "wagmi";
import { useRouter } from "next/navigation";
import { createPendingOrderAction } from "./actions";
import toast from "react-hot-toast";

type Props = {
  offer: any;
  onClose: () => void;
};

export default function AcceptOfferModal({ offer, onClose }: Props) {
  const { address, chainId } = useAccount();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [tradeAmount, setTradeAmount] = useState("");
  const [tradeCurrency, setTradeCurrency] = useState(offer.fiatCurrency || "USD");

  const handleAccept = async () => {
    if (!address || !chainId) {
      toast.error("Please connect your wallet");
      return;
    }

    if (!tradeAmount || parseFloat(tradeAmount) <= 0) {
      toast.error("Please enter a valid amount");
      return;
    }

    const amount = parseFloat(tradeAmount);
    const min = parseFloat(offer.minAmountFiat || "0");
    const max = parseFloat(offer.maxAmountFiat || "999999999");

    if (amount < min || amount > max) {
      toast.error(`Amount must be between ${min} and ${max} ${tradeCurrency}`);
      return;
    }

    setLoading(true);

    try {
      const result = await createPendingOrderAction({
        offerId: offer.id,
        buyerAddress: address,
        merchantAddress: offer.merchant.address,
        chainId,
        assetType: offer.assetType,
        tradeAmount: offer.amount || "0",
        tradeCurrency,
        currency: offer.currency,
        nftContract: offer.nftContract,
        nftTokenId: offer.nftTokenId,
      });

      if (result.ok) {
        toast.success("Order created successfully!");
        router.push(`/orders/${result.order!.id}`);
      } else {
        toast.error(result.error || "Failed to create order");
      }
    } catch (error: any) {
      console.error("Error accepting offer:", error);
      toast.error("Failed to create order");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-[#0a1117] border border-white/10 rounded-2xl max-w-lg w-full p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-white">Confirm Trade</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="bg-white/5 rounded-xl p-4 mb-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-white font-bold text-lg">
              {offer.merchant.address.slice(2, 4).toUpperCase()}
            </div>
            <div>
              <p className="text-white font-semibold">
                {offer.merchant.displayName || `${offer.merchant.address.slice(0, 8)}...`}
              </p>
              <div className="flex items-center gap-2">
                <span className="text-sm text-yellow-400">
                  {offer.stats.avgRating.toFixed(1)} ⭐
                </span>
                <span className="text-gray-500 text-xs">
                  {offer.stats.completedTrades} trades
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-400">Type</span>
              <span className={`font-semibold ${
                offer.type === 'SELL' ? 'text-green-400' : 'text-blue-400'
              }`}>
                {offer.type}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Asset</span>
              <span className="text-white font-medium">
                {offer.amount} {offer.assetType}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Payment Method</span>
              <span className="text-purple-400 font-medium">{offer.method}</span>
            </div>
            {offer.minAmountFiat && offer.maxAmountFiat && (
              <div className="flex justify-between">
                <span className="text-gray-400">Limits</span>
                <span className="text-white">
                  {offer.minAmountFiat} - {offer.maxAmountFiat} {offer.fiatCurrency}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-400 mb-2">
            Trade Amount (Fiat)
          </label>
          <div className="relative">
            <input
              type="number"
              value={tradeAmount}
              onChange={(e) => setTradeAmount(e.target.value)}
              placeholder={`Min: ${offer.minAmountFiat || '0'}, Max: ${offer.maxAmountFiat || 'Unlimited'}`}
              className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 font-medium">
              {tradeCurrency}
            </span>
          </div>
          <p className="text-gray-500 text-xs mt-2">
            You will receive approximately {offer.amount} {offer.assetType}
          </p>
        </div>

        <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-4 mb-6">
          <div className="flex gap-3">
            <svg className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <div>
              <p className="text-yellow-400 font-semibold text-sm mb-1">Important</p>
              <p className="text-gray-400 text-xs">
                Make sure you can complete the payment via {offer.method}. 
                The merchant will fund the escrow after you accept.
              </p>
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onClose}
            disabled={loading}
            className="flex-1 px-6 py-3 bg-white/5 text-white rounded-xl font-semibold hover:bg-white/10 transition-all disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleAccept}
            disabled={loading || !tradeAmount}
            className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-xl font-semibold hover:from-purple-600 hover:to-blue-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <div className="flex items-center justify-center gap-2">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                Processing...
              </div>
            ) : (
              'Confirm Trade'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
