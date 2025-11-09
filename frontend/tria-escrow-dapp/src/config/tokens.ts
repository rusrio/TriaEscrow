export type TokenInfo = {
  symbol: string;
  name: string;
  address: string;
  decimals: number;
  logo?: string;
};

export const TOKENS_BY_CHAIN: Record<number, TokenInfo[]> = {
  // Ethereum Mainnet
  1: [
    { 
      symbol: 'USDT', 
      name: 'Tether USD', 
      address: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
      decimals: 6,
    },
    { 
      symbol: 'USDC', 
      name: 'USD Coin', 
      address: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
      decimals: 6,
    },
    { 
      symbol: 'DAI', 
      name: 'Dai Stablecoin', 
      address: '0x6B175474E89094C44Da98b954EedeAC495271d0F',
      decimals: 18,
    },
  ],
  
  // Sepolia Testnet
  11155111: [
    { 
      symbol: 'USDT', 
      name: 'Tether USD (Test)', 
      address: '0x7169D38820dfd117C3FA1f22a697dBA58d90BA06',
      decimals: 6,
    },
    { 
      symbol: 'USDC', 
      name: 'USD Coin (Test)', 
      address: '0x94a9D9AC8a22534E3FaCa9F4e7F2E2cf85d5E4C8',
      decimals: 6,
    },
  ],
  
  // Polygon
  137: [
    { 
      symbol: 'USDT', 
      name: 'Tether USD', 
      address: '0xc2132D05D31c914a87C6611C10748AEb04B58e8F',
      decimals: 6,
    },
    { 
      symbol: 'USDC', 
      name: 'USD Coin', 
      address: '0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359',
      decimals: 6,
    },
    { 
      symbol: 'DAI', 
      name: 'Dai Stablecoin', 
      address: '0x8f3Cf7ad23Cd3CaDbD9735AFf958023239c6A063',
      decimals: 18,
    },
  ],
  
  // BSC (Binance Smart Chain)
  56: [
    { 
      symbol: 'USDT', 
      name: 'Tether USD', 
      address: '0x55d398326f99059fF775485246999027B3197955',
      decimals: 18,
    },
    { 
      symbol: 'USDC', 
      name: 'USD Coin', 
      address: '0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d',
      decimals: 18,
    },
    { 
      symbol: 'BUSD', 
      name: 'Binance USD', 
      address: '0xe9e7CEA3DedcA5984780Bafc599bD69ADd087D56',
      decimals: 18,
    },
  ],
  
  // Arbitrum
  42161: [
    { 
      symbol: 'USDT', 
      name: 'Tether USD', 
      address: '0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9',
      decimals: 6,
    },
    { 
      symbol: 'USDC', 
      name: 'USD Coin', 
      address: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831',
      decimals: 6,
    },
  ],
  
  // Optimism
  10: [
    { 
      symbol: 'USDT', 
      name: 'Tether USD', 
      address: '0x94b008aA00579c1307B0EF2c499aD98a8ce58e58',
      decimals: 6,
    },
    { 
      symbol: 'USDC', 
      name: 'USD Coin', 
      address: '0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85',
      decimals: 6,
    },
  ],

  31337: [
    { 
      symbol: 'USDT', 
      name: 'Mock USDT', 
      address: '0x5FbDB2315678afecb367f032d93F642f64180aa3',
      decimals: 6,
    },
    { 
      symbol: 'USDC', 
      name: 'Mock USDC', 
      address: '0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512',
      decimals: 6,
    },
    { 
      symbol: 'DAI', 
      name: 'Mock DAI', 
      address: '0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0',
      decimals: 18,
    },
  ],
};

export function getTokensByChainId(chainId: number): TokenInfo[] {
  return TOKENS_BY_CHAIN[chainId] || [];
}

export function getTokenInfo(chainId: number, address: string): TokenInfo | undefined {
  const tokens = getTokensByChainId(chainId);
  return tokens.find(t => t.address.toLowerCase() === address.toLowerCase());
}


export function isTokenAllowed(chainId: number, address: string): boolean {
  const tokens = getTokensByChainId(chainId);
  return tokens.some(t => t.address.toLowerCase() === address.toLowerCase());
}
