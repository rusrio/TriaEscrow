export const ESCROW_CONTRACTS: Record<number, string> = {
  1: '0x...', // Ethereum Mainnet
  11155111: '0x...', // Sepolia
  137: '0x...', // Polygon
  56: '0x...', // Binance Smart Chain
  8453: '0x...', // Base
  84532: '0x...', // Base Sepolia
  42161: '0x...', // Arbitrum
  421614: '0x...', // Arbitrum Sepolia
  10: '0x...', // Optimism
  11155420: '0x...', // Optimism Sepolia
  31337: '0xA15BB66138824a1c7167f5E85b957d04Dd34E468', // Anvil/Localhost
};

export const CHAIN_NAMES: Record<number, string> = {
  1: 'Ethereum',
  11155111: 'Sepolia',
  137: 'Polygon',
  56: 'Binance Smart Chain',
  8453: 'Base',
  84532: 'Base Sepolia',
  42161: 'Arbitrum',
  421614: 'Arbitrum Sepolia',
  10: 'Optimism',
  11155420: 'Optimism Sepolia',
  31337: 'Anvil',
};

export const ADMIN_ADDRESSES: Record<number, string> = {
  1: '0x...', // Ethereum Mainnet
  11155111: '0x...', // Sepolia
  137: '0x...', // Polygon
  56: '0x...', // Binance Smart Chain
  8453: '0x...', // Base
  84532: '0x...', // Base Sepolia
  42161: '0x...', // Arbitrum
  421614: '0x...', // Arbitrum Sepolia
  10: '0x...', // Optimism
  11155420: '0x...', // Optimism Sepolia
  31337: '0x700b6A60ce7EaaEA56F065753d8dcB9653dbAD35', // Anvil/Localhost
};

export function getEscrowContractAddress(chainId: number): string {
  const address = ESCROW_CONTRACTS[chainId];
  if (!address) {
    throw new Error(`Escrow contract not deployed on chain ${chainId}`);
  }
  return address;
}

export function getAdminAddress(chainId: number): string {
  return ADMIN_ADDRESSES[chainId] || '0xa0Ee7A142d267C1f36714E4a8F75612F20a79720';
}

export const ESCROW_ABI = [
  {
    type: "function",
    name: "createNativeEscrow",
    inputs: [
      { name: "_recipient", type: "address", internalType: "address payable" },
      { name: "_amount", type: "uint256", internalType: "uint256" }
    ],
    outputs: [],
    stateMutability: "payable"
  },
  {
    type: "function",
    name: "createERC20Escrow",
    inputs: [
      { name: "_recipient", type: "address", internalType: "address payable" },
      { name: "_amount", type: "uint256", internalType: "uint256" },
      { name: "_currency", type: "address", internalType: "address" }
    ],
    outputs: [],
    stateMutability: "payable"
  },
  {
    type: "function",
    name: "createERC721Escrow",
    inputs: [
      { name: "_recipient", type: "address", internalType: "address payable" },
      {
        name: "nftData",
        type: "tuple",
        internalType: "struct PrismaEscrow.NFTData",
        components: [
          { name: "contractAddress", type: "address", internalType: "address" },
          { name: "tokenId", type: "uint256", internalType: "uint256" }
        ]
      }
    ],
    outputs: [],
    stateMutability: "payable"
  },
  {
    type: "function",
    name: "markEscrowAsPaid",
    inputs: [
      { name: "orderId", type: "uint256", internalType: "uint256" }
    ],
    outputs: [],
    stateMutability: "nonpayable"
  },
  {
    type: "function",
    name: "releaseEscrow",
    inputs: [
      { name: "orderId", type: "uint256", internalType: "uint256" }
    ],
    outputs: [],
    stateMutability: "nonpayable"
  },
  {
    type: "function",
    name: "appealEscrow",
    inputs: [
      { name: "orderId", type: "uint256", internalType: "uint256" }
    ],
    outputs: [],
    stateMutability: "nonpayable"
  },
  {
    type: "function",
    name: "cancelEscrow",
    inputs: [
      { name: "orderId", type: "uint256", internalType: "uint256" }
    ],
    outputs: [],
    stateMutability: "nonpayable"
  },
  {
    type: "function",
    name: "refundEscrow",
    inputs: [
      { name: "orderId", type: "uint256", internalType: "uint256" }
    ],
    outputs: [],
    stateMutability: "nonpayable"
  },
  {
    type: "function",
    name: "escrows",
    inputs: [
      { name: "orderId", type: "uint256", internalType: "uint256" }
    ],
    outputs: [
      { name: "orderId", type: "uint256", internalType: "uint256" },
      { name: "sender", type: "address", internalType: "address payable" },
      { name: "recipient", type: "address", internalType: "address payable" },
      { name: "assetType", type: "uint8", internalType: "enum PrismaEscrow.AssetType" },
      { name: "creationTime", type: "uint32", internalType: "uint32" },
      { name: "status", type: "uint8", internalType: "enum PrismaEscrow.EscrowStatus" },
      { name: "amount", type: "uint256", internalType: "uint256" },
      { name: "currency", type: "address", internalType: "address" },
      {
        name: "nftData",
        type: "tuple",
        internalType: "struct PrismaEscrow.NFTData",
        components: [
          { name: "contractAddress", type: "address", internalType: "address" },
          { name: "tokenId", type: "uint256", internalType: "uint256" }
        ]
      },
      { name: "recipientFee", type: "uint256", internalType: "uint256" },
      { name: "senderFee", type: "uint256", internalType: "uint256" }
    ],
    stateMutability: "view"
  },
  {
    type: "function",
    name: "orderIdSequencer",
    inputs: [],
    outputs: [{ name: "", type: "uint256", internalType: "uint256" }],
    stateMutability: "view"
  },
  {
    type: "event",
    name: "EscrowStatusChange",
    inputs: [
      { name: "orderId", type: "uint256", indexed: true, internalType: "uint256" },
      { name: "status", type: "uint8", indexed: true, internalType: "uint8" },
      { name: "timeStamp", type: "uint256", indexed: false, internalType: "uint256" }
    ],
    anonymous: false
  },
  {
    type: "error",
    name: "PrismaEscrow_AmountNotCorrect",
    inputs: []
  },
  {
    type: "error",
    name: "PrismaEscrow_AssetNotWhitelisted",
    inputs: []
  },
  {
    type: "error",
    name: "PrismaEscrow_InvalidRecipient",
    inputs: []
  },
  {
    type: "error",
    name: "PrismaEscrow_NotRecipient",
    inputs: []
  },
  {
    type: "error",
    name: "PrismaEscrow_NotSender",
    inputs: []
  },
  {
    type: "error",
    name: "PrismaEscrow_PaidStatusRequired",
    inputs: []
  },
  {
    type: "error",
    name: "PrismaEscrow_StatusMustBeAppeal",
    inputs: []
  },
  {
    type: "error",
    name: "PrismaEscrow_StatusMustBeCreated",
    inputs: []
  }
] as const;


export const SUPPORTED_CHAINS = Object.keys(ESCROW_CONTRACTS).map(Number);
