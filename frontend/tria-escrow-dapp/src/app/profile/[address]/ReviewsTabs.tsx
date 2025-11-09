// app/profile/[address]/ReviewsTabs.tsx
"use client";

import { useState } from "react";
import RatingsList from "@/components/ratings/RatingsList";

type Props = {
  userAddress: string;
};

export default function ReviewsTabs({ userAddress }: Props) {
  const [activeTab, setActiveTab] = useState<"all" | "buyer" | "merchant">("all");

  return (
    <div>
      {/* Tabs */}
      <div className="flex gap-2 mb-6 border-b border-white/10">
        <button
          onClick={() => setActiveTab("all")}
          className={`px-4 py-2 font-semibold transition-all border-b-2 ${
            activeTab === "all"
              ? "text-white border-purple-500"
              : "text-gray-400 border-transparent hover:text-white"
          }`}
        >
          All Reviews
        </button>
        <button
          onClick={() => setActiveTab("buyer")}
          className={`px-4 py-2 font-semibold transition-all border-b-2 ${
            activeTab === "buyer"
              ? "text-white border-purple-500"
              : "text-gray-400 border-transparent hover:text-white"
          }`}
        >
          As Buyer
        </button>
        <button
          onClick={() => setActiveTab("merchant")}
          className={`px-4 py-2 font-semibold transition-all border-b-2 ${
            activeTab === "merchant"
              ? "text-white border-purple-500"
              : "text-gray-400 border-transparent hover:text-white"
          }`}
        >
          As Merchant
        </button>
      </div>

      {/* Reviews Content */}
      <div>
        {activeTab === "all" && <RatingsList userAddress={userAddress} />}
        {activeTab === "buyer" && <RatingsList userAddress={userAddress} role="BUYER" />}
        {activeTab === "merchant" && <RatingsList userAddress={userAddress} role="MERCHANT" />}
      </div>
    </div>
  );
}
