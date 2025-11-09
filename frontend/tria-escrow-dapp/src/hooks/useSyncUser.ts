'use client';

import { useEffect, useRef } from 'react';
import { useAccount } from 'wagmi';
import { syncUserAction } from '@/components/user/userActions';

export function useSyncUser() {
  const { address, isConnected } = useAccount();
  const lastSyncedAddress = useRef<string | null>(null);

  useEffect(() => {
    if (isConnected && address && address !== lastSyncedAddress.current) {
      syncUser(address);
    }
    
    if (!isConnected) {
      lastSyncedAddress.current = null;
    }
  }, [address, isConnected]);

  const syncUser = async (userAddress: string) => {
    try {
      const result = await syncUserAction(userAddress);
      if (result.ok) {
        lastSyncedAddress.current = userAddress;
        console.log('Synced user:', userAddress);
      } else {
        console.error('Error syncing user:', result.error);
      }
    } catch (error) {
      console.error('Error syncing:', error);
    }
  };
}
