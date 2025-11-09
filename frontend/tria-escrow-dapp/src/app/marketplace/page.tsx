// app/marketplace/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useAccount } from "wagmi";
import { getFilteredOffersAction } from "@/components/marketplace/actions";
import MarketplaceFilters from "@/components/marketplace/MarketplaceFilters";
import OfferCard from "@/components/marketplace/OfferCard";
import AcceptOfferModal from "@/components/marketplace/AcceptOfferModal";
import CreateOfferModal from "@/components/marketplace/CreateOfferModal";

export default function MarketplacePage() {
  const { address } = useAccount();
  const [activeTab, setActiveTab] = useState<'SELL' | 'BUY'>('SELL');
  const [offers, setOffers] = useState<any[]>([]);
  const [allOffers, setAllOffers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<any>({});
  const [selectedOffer, setSelectedOffer] = useState<any>(null);
  
  // ✅ Estado para controlar el modal de creación
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    loadAllOffersCount();
  }, []);

  useEffect(() => {
    loadOffers();
  }, [activeTab, filters]);

  const loadAllOffersCount = async () => {
    const sellResult = await getFilteredOffersAction({ type: 'SELL' });
    const buyResult = await getFilteredOffersAction({ type: 'BUY' });
    
    setAllOffers([
      ...(sellResult.ok ? sellResult.offers || [] : []),
      ...(buyResult.ok ? buyResult.offers || [] : []),
    ]);
  };

  const loadOffers = async () => {
    setLoading(true);
    const result = await getFilteredOffersAction({
      type: activeTab,
      ...filters,
    });

    if (result.ok) {
      setOffers(result.offers || []);
    }
    setLoading(false);
  };

  const handleFilterChange = (newFilters: any) => {
    setFilters(newFilters);
  };

  const sellOffersCount = allOffers.filter(o => o.type === 'SELL').length;
  const buyOffersCount = allOffers.filter(o => o.type === 'BUY').length;

  return (
    <div className="min-h-screen bg-[#0a0e12] text-white pt-24 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
            P2P Marketplace
          </h1>
          <p className="text-gray-400">
            Trade crypto securely with escrow protection
          </p>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mb-6">
          <button
            onClick={() => setActiveTab('SELL')}
            className={`relative flex-1 py-4 px-6 rounded-xl font-semibold transition-all ${
              activeTab === 'SELL'
                ? 'bg-gradient-to-r from-green-500/20 to-green-600/20 text-green-400 border-2 border-green-500/50 shadow-lg shadow-green-500/10'
                : 'bg-white/5 text-gray-400 hover:bg-white/10 border-2 border-transparent'
            }`}
          >
            {sellOffersCount > 0 && (
              <span className="absolute top-3 right-3 px-2.5 py-1 bg-green-500 text-white text-xs font-bold rounded-full shadow-lg">
                {sellOffersCount}
              </span>
            )}
            
            <div className="flex items-center justify-center gap-3">
              <div className="text-center">
                <p className="font-bold text-lg">Buy Crypto</p>
              </div>
            </div>
          </button>

          <button
            onClick={() => setActiveTab('BUY')}
            className={`relative flex-1 py-4 px-6 rounded-xl font-semibold transition-all ${
              activeTab === 'BUY'
                ? 'bg-gradient-to-r from-blue-500/20 to-blue-600/20 text-blue-400 border-2 border-blue-500/50 shadow-lg shadow-blue-500/10'
                : 'bg-white/5 text-gray-400 hover:bg-white/10 border-2 border-transparent'
            }`}
          >
            {buyOffersCount > 0 && (
              <span className="absolute top-3 right-3 px-2.5 py-1 bg-blue-500 text-white text-xs font-bold rounded-full shadow-lg">
                {buyOffersCount}
              </span>
            )}
            
            <div className="flex items-center justify-center gap-3">
              <div className="text-center">
                <p className="font-bold text-lg">Sell Crypto</p>
              </div>
            </div>
          </button>
        </div>

        {/* Descripción explicativa */}
        <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4 mb-6">
          <div className="flex items-start gap-3">
            <svg className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div className="text-sm">
              {activeTab === 'SELL' ? (
                <>
                  <p className="text-blue-400 font-semibold mb-1">Buying Crypto</p>
                  <p className="text-gray-400">
                    Browse sellers offering crypto. You pay with fiat (bank transfer, cash, etc.) and receive crypto to your wallet.
                  </p>
                </>
              ) : (
                <>
                  <p className="text-blue-400 font-semibold mb-1">Selling Crypto</p>
                  <p className="text-gray-400">
                    Find buyers looking for crypto. You send crypto via escrow and receive fiat payment.
                  </p>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Filters */}
        <MarketplaceFilters
          type={activeTab}
          onFilterChange={handleFilterChange}
        />

        {/* Results Count */}
        <div className="mb-6 flex items-center justify-between">
          <p className="text-gray-400">
            Found <span className="text-white font-semibold">{offers.length}</span> {offers.length === 1 ? 'offer' : 'offers'}
          </p>
          
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <span>🔒 Escrow Protected</span>
            <span>•</span>
            <span>⚡ Instant Matching</span>
          </div>
        </div>

        {/* Offers Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="bg-white/5 border border-white/10 rounded-2xl p-6 animate-pulse"
              >
                <div className="h-12 bg-white/10 rounded-lg mb-4"></div>
                <div className="h-4 bg-white/10 rounded w-3/4 mb-2"></div>
                <div className="h-4 bg-white/10 rounded w-1/2"></div>
              </div>
            ))}
          </div>
        ) : offers.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-24 h-24 rounded-full bg-gray-500/10 flex items-center justify-center mx-auto mb-4">
              <svg
                className="w-12 h-12 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
                />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-white mb-2">
              No offers found
            </h3>
            <p className="text-gray-400 mb-6">
              {activeTab === 'SELL' 
                ? 'No sellers available at the moment. Try adjusting your filters or check back later.'
                : 'No buyers available at the moment. Try adjusting your filters or be the first to create a buy offer.'
              }
            </p>
            {address && (
              <button
                className="px-6 py-3 bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-xl font-semibold hover:from-purple-600 hover:to-blue-600 transition-all shadow-lg shadow-purple-500/20"
                onClick={() => setShowCreateModal(true)}
              >
                Create Offer
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {offers.map((offer) => (
              <OfferCard
                key={offer.id}
                offer={offer}
                onAccept={setSelectedOffer}
              />
            ))}
          </div>
        )}
      </div>

      {/* ✅ Floating Action Button (FAB) */}
      {address && (
        <button
          onClick={() => setShowCreateModal(true)}
          className="fixed bottom-8 right-8 w-16 h-16 bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-full shadow-2xl hover:scale-110 transition-all duration-300 flex items-center justify-center group z-40"
          aria-label="Create new offer"
        >
          <svg
            className="w-8 h-8 group-hover:rotate-90 transition-transform duration-300"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
          </svg>
          
          {/* Tooltip */}
          <span className="absolute right-full mr-3 px-3 py-2 bg-gray-900 text-white text-sm font-medium rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-xl">
            Create Offer
          </span>
        </button>
      )}

      {/* Accept Offer Modal */}
      {selectedOffer && (
        <AcceptOfferModal
          offer={selectedOffer}
          onClose={() => setSelectedOffer(null)}
        />
      )}

      {/* ✅ Create Offer Modal */}
      {showCreateModal && (
        <CreateOfferModal
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setShowCreateModal(false);
            loadOffers();
            loadAllOffersCount();
          }}
        />
      )}
    </div>
  );
}
