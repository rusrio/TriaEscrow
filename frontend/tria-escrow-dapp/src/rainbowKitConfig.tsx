"use client";

import { getDefaultConfig } from '@rainbow-me/rainbowkit';
import { anvil, zksync, sepolia, mainnet } from 'wagmi/chains';

export default getDefaultConfig({
    appName: "Tria Escrow DApp",
    projectId: "4194cf91d341d80708dc64db8e75d404",
    chains: [anvil, sepolia, mainnet],
    ssr: true,
});
