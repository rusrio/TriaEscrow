"use client";

import { useEffect, useState } from "react";
import { useAccount, useReadContract, useWatchContractEvent } from "wagmi";
import { getTokensByChainId, type TokenInfo } from "@/config/tokens";
import { getEscrowContractAddress } from "@/config/contracts";

export function useAllowedTokens() {
  const { chainId } = useAccount();
  const [allowedTokens, setAllowedTokens] = useState<TokenInfo[]>([]);
  const [loading, setLoading] = useState(true);
  
  const currentChainId = chainId || 31337;
  const escrowAddress = getEscrowContractAddress(currentChainId);

  
  useEffect(() => {
    const checkAllowedTokens = async () => {
      setLoading(true);
      
      const configTokens = getTokensByChainId(currentChainId);
      
      setAllowedTokens(configTokens);
      
      setLoading(false);
    };
    
    checkAllowedTokens();
  }, [currentChainId]);
  
  useWatchContractEvent({
    address: escrowAddress as `0x${string}`,
    abi: [
      {
        type: "event",
        name: "EscrowAssetWhitelisted",
        inputs: [
          { name: "asset", type: "address", indexed: false },
          { name: "status", type: "bool", indexed: false },
          { name: "timeStamp", type: "uint256", indexed: false },
        ],
      },
    ],
    eventName: "EscrowAssetWhitelisted",
    onLogs(logs) {
      console.log("Asset whitelist changed:", logs);
    },
  });

  return {
    tokens: allowedTokens,
    loading,
    chainId: currentChainId,
  };
}
