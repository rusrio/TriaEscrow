interface ContractsConfig {
    [chainId: number]: {
        usdc: string
        prismaEscrow: string
    }
}

export const chainsToContracts: ContractsConfig = {
    31337: {
        usdc: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
        prismaEscrow: "0xa15bb66138824a1c7167f5e85b957d04dd34e468"
    },
}

export type Address = `0x${string}`;
export type Uint256 = bigint;
export type Uint96 = bigint;
export type Uint32 = number;

export type AssetType = number;
export type EscrowStatus = number;


export interface NFTData {
  contractAddress: Address;
  tokenId: Uint256;
}

export interface PrismaEscrowEntry {
  orderId: Uint256;
  sender: Address;            // address payable
  recipient: Address;         // address payable
  assetType: AssetType;       // uint8 enum
  creationTime: Uint32;       // uint32
  status: EscrowStatus;       // uint8 enum
  amount: Uint256;            // uint256
  currency: Address;          // address
  nftData: NFTData;           // tuple
  recipientFee: Uint256;      // uint256
  senderFee: Uint256;         // uint256
}

export interface EscrowStatusChangeLog {
  orderId: Uint256;
  status: EscrowStatus;
  timeStamp: Uint256;
}

export interface EscrowAssetWhitelistedLog {
  asset: Address;
  status: boolean;
  timeStamp: Uint256;
}

export interface OwnershipTransferredLog {
  previousOwner: Address;
  newOwner: Address;
}


export const prismaEscrowAbi = [
  { type: "constructor", inputs: [], stateMutability: "nonpayable" },
  {
    type: "function",
    name: "appealEscrow",
    inputs: [{ name: "orderId", type: "uint256", internalType: "uint256" }],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "cancelEscrow",
    inputs: [{ name: "orderId", type: "uint256", internalType: "uint256" }],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "createERC20Escrow",
    inputs: [
      { name: "_recipient", type: "address", internalType: "address payable" },
      { name: "_amount", type: "uint256", internalType: "uint256" },
      { name: "_currency", type: "address", internalType: "address" },
    ],
    outputs: [],
    stateMutability: "payable",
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
          { name: "tokenId", type: "uint256", internalType: "uint256" },
        ],
      },
    ],
    outputs: [],
    stateMutability: "payable",
  },
  {
    type: "function",
    name: "createNativeEscrow",
    inputs: [
      { name: "_recipient", type: "address", internalType: "address payable" },
      { name: "_amount", type: "uint256", internalType: "uint256" },
    ],
    outputs: [],
    stateMutability: "payable",
  },
  {
    type: "function",
    name: "escrows",
    inputs: [{ name: "orderId", type: "uint256", internalType: "uint256" }],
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
          { name: "tokenId", type: "uint256", internalType: "uint256" },
        ],
      },
      { name: "recipientFee", type: "uint256", internalType: "uint256" },
      { name: "senderFee", type: "uint256", internalType: "uint256" },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "markEscrowAsPaid",
    inputs: [{ name: "orderId", type: "uint256", internalType: "uint256" }],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "orderIdSequencer",
    inputs: [],
    outputs: [{ name: "", type: "uint256", internalType: "uint256" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "owner",
    inputs: [],
    outputs: [{ name: "", type: "address", internalType: "address" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "protocolFeeBps",
    inputs: [],
    outputs: [{ name: "", type: "uint96", internalType: "uint96" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "refundEscrow",
    inputs: [{ name: "orderId", type: "uint256", internalType: "uint256" }],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "releaseEscrow",
    inputs: [{ name: "orderId", type: "uint256", internalType: "uint256" }],
    outputs: [],
    stateMutability: "nonpayable",
  },
  { type: "function", name: "renounceOwnership", inputs: [], outputs: [], stateMutability: "nonpayable" },
  {
    type: "function",
    name: "setAssetWhitelist",
    inputs: [
      { name: "assetContract", type: "address", internalType: "address" },
      { name: "status", type: "bool", internalType: "bool" },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "transferOwnership",
    inputs: [{ name: "newOwner", type: "address", internalType: "address" }],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "event",
    name: "EscrowAssetWhitelisted",
    inputs: [
      { name: "asset", type: "address", indexed: false, internalType: "address" },
      { name: "status", type: "bool", indexed: false, internalType: "bool" },
      { name: "timeStamp", type: "uint256", indexed: false, internalType: "uint256" },
    ],
    anonymous: false,
  },
  {
    type: "event",
    name: "EscrowStatusChange",
    inputs: [
      { name: "orderId", type: "uint256", indexed: true, internalType: "uint256" },
      { name: "status", type: "uint8", indexed: true, internalType: "uint8" },
      { name: "timeStamp", type: "uint256", indexed: false, internalType: "uint256" },
    ],
    anonymous: false,
  },
  {
    type: "event",
    name: "OwnershipTransferred",
    inputs: [
      { name: "previousOwner", type: "address", indexed: true, internalType: "address" },
      { name: "newOwner", type: "address", indexed: true, internalType: "address" },
    ],
    anonymous: false,
  },
  {
    type: "error",
    name: "OwnableInvalidOwner",
    inputs: [{ name: "owner", type: "address", internalType: "address" }],
  },
  {
    type: "error",
    name: "OwnableUnauthorizedAccount",
    inputs: [{ name: "account", type: "address", internalType: "address" }],
  },
  { type: "error", name: "PrismaEscrow_AmountNotCorrect", inputs: [] },
  { type: "error", name: "PrismaEscrow_AssetNotWhitelisted", inputs: [] },
  { type: "error", name: "PrismaEscrow_AssetTypeNotSupported", inputs: [] },
  { type: "error", name: "PrismaEscrow_InvalidRecipient", inputs: [] },
  { type: "error", name: "PrismaEscrow_NotOwner", inputs: [] },
  { type: "error", name: "PrismaEscrow_NotRecipient", inputs: [] },
  { type: "error", name: "PrismaEscrow_NotSender", inputs: [] },
  { type: "error", name: "PrismaEscrow_PaidStatusRequired", inputs: [] },
  { type: "error", name: "PrismaEscrow_StatusMustBeAppeal", inputs: [] },
  { type: "error", name: "PrismaEscrow_StatusMustBeCreated", inputs: [] },
  { type: "error", name: "ReentrancyGuardReentrantCall", inputs: [] },
  {
    type: "error",
    name: "SafeERC20FailedOperation",
    inputs: [{ name: "token", type: "address", internalType: "address" }],
  },
] as const;
