// // hooks/useTokenApproval.ts
// import { useState } from 'react';
// import { useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
// import { parseEther, maxUint256 } from 'viem';
// import ERC20ABI from '@/contracts/abis/ERC20.json';
// import ERC721ABI from '@/contracts/abis/ERC721.json';

// export function useTokenApproval() {
//   const { writeContractAsync } = useWriteContract();
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState('');

//   const approveERC20 = async (
//     tokenAddress: string,
//     spenderAddress: string,
//     amount?: string
//   ) => {
//     setLoading(true);
//     setError('');

//     try {
//       const approveAmount = amount ? parseEther(amount) : maxUint256;

//       const hash = await writeContractAsync({
//         address: tokenAddress as `0x${string}`,
//         abi: ERC20ABI,
//         functionName: 'approve',
//         args: [spenderAddress as `0x${string}`, approveAmount],
//       });

//       setLoading(false);
//       return hash;
//     } catch (err: any) {
//       console.error('Error approving ERC20:', err);
//       setError(err.message || 'Approval failed');
//       setLoading(false);
//       throw err;
//     }
//   };

//   const approveERC721 = async (
//     nftAddress: string,
//     spenderAddress: string,
//     tokenId: string
//   ) => {
//     setLoading(true);
//     setError('');

//     try {
//       const hash = await writeContractAsync({
//         address: nftAddress as `0x${string}`,
//         abi: ERC721ABI,
//         functionName: 'approve',
//         args: [spenderAddress as `0x${string}`, BigInt(tokenId)],
//       });

//       setLoading(false);
//       return hash;
//     } catch (err: any) {
//       console.error('Error approving ERC721:', err);
//       setError(err.message || 'Approval failed');
//       setLoading(false);
//       throw err;
//     }
//   };

//   return { approveERC20, approveERC721, loading, error };
// }
