"use server";

import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { OfferType, AssetType } from "@prisma/client";
import { createNotificationAction } from "@/components/notifications/actions";

const schema = z
  .object({
    merchantAddress: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
    assetType: z.enum(["NATIVE", "ERC20", "ERC721"]),
    amount: z.string().optional(),
    currency: z
      .string()
      .regex(/^0x[a-fA-F0-9]{40}$/)
      .optional(),
    nftContract: z
      .string()
      .regex(/^0x[a-fA-F0-9]{40}$/)
      .optional(),
    nftTokenId: z.string().optional(),
    description: z.string().max(500).optional(),
    method: z.string().max(40).optional(),
    minAmountFiat: z.string().optional(),
    maxAmountFiat: z.string().optional(),
    fiatCurrency: z.string().max(6).optional(),
    status: z.enum(["PUBLISHED", "PAUSED", "REMOVED"]).default("PUBLISHED"),
  })
  .refine(
    (d) => {
      if (d.assetType === "NATIVE") return !!d.amount;
      if (d.assetType === "ERC20") return !!d.amount && !!d.currency;
      if (d.assetType === "ERC721") return !!d.nftContract && !!d.nftTokenId;
      return false;
    },
    { message: "Campos requeridos por tipo de activo incompletos" }
  );

export async function createOfferAction(data: {
  merchantAddress: string;
  type: "BUY" | "SELL";
  chainId: number;
  assetType: string;
  tokenSymbol?: string;
  amount?: string;
  description?: string;
  method?: string;
  minAmountFiat?: string;
  maxAmountFiat?: string;
  fiatCurrency?: string;
}) {
  try {
    let user = await db.user.findFirst({
      where: {
        address: {
          equals: data.merchantAddress,
          mode: "insensitive",
        },
      },
    });

    if (!user) {
      user = await db.user.create({
        data: {
          address: data.merchantAddress,
          displayName: `User ${data.merchantAddress.slice(0, 6)}`,
        },
      });
    }

    const offer = await db.offer.create({
      data: {
        merchantId: user.id,
        chainId: data.chainId,
        type: data.type as OfferType,
        assetType: data.assetType as AssetType,
        tokenSymbol: data.tokenSymbol,
        amount: data.amount || null,
        currency: null,
        nftContract: null,
        nftTokenId: null,
        description: data.description || null,
        method: data.method || null,
        minAmountFiat: data.minAmountFiat || null,
        maxAmountFiat: data.maxAmountFiat || null,
        fiatCurrency: data.fiatCurrency || "USD",
        status: "PUBLISHED",
      },
    });

    revalidatePath("/marketplace");
    return { ok: true, offer };
  } catch (error: any) {
    console.error("Error creating offer:", error);
    return { ok: false, error: error.message };
  }
}

export async function getBuyOffersAction() {
  try {
    const offers = await db.offer.findMany({
      where: {
        type: "BUY",
        status: "PUBLISHED",
      },
      include: {
        merchant: {
          select: {
            displayName: true,
            address: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return { ok: true, offers };
  } catch (error: any) {
    console.error("Error fetching buy offers:", error);
    return { ok: false, error: error.message };
  }
}

export async function getSellOffersAction() {
  try {
    const offers = await db.offer.findMany({
      where: {
        type: "SELL",
        status: "PUBLISHED",
      },
      include: {
        merchant: {
          select: {
            displayName: true,
            address: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return { ok: true, offers };
  } catch (error: any) {
    console.error("Error fetching sell offers:", error);
    return { ok: false, error: error.message };
  }
}

export async function createOrderAction(data: {
  offerId: string;
  userAddress: string;
  merchantAddress: string;
  chainId: number;
  contractAddr: string;
  txHash: string;
  assetType: string;
  amount?: string;
  currency?: string;
  nftContract?: string;
  nftTokenId?: string;
}) {
  try {
    let user = await db.user.findFirst({
      where: {
        address: {
          equals: data.userAddress,
          mode: "insensitive",
        },
      },
    });

    if (!user) {
      user = await db.user.create({
        data: {
          address: data.userAddress,
          displayName: `User ${data.userAddress.slice(0, 6)}`,
        },
      });
    }

    const order = await db.order.create({
      data: {
        offerId: data.offerId,
        userId: user.id,
        chainId: data.chainId,
        contractAddr: data.contractAddr,
        sender: data.userAddress,
        recipient: data.merchantAddress,
        txHash: data.txHash,
        status: "PENDING",
        assetType: data.assetType as AssetType,
        amount: data.amount || null,
        currency: data.currency || null,
        nftContract: data.nftContract || null,
        nftTokenId: data.nftTokenId || null,
      },
    });

    await createNotificationAction({
      userAddress: data.merchantAddress,
      type: "ORDER_STATUS_CHANGED",
      title: "New order received",
      message: `You have a new order for ${data.amount || "NFT"} ${
        data.assetType
      }. Please review and fund the escrow.`,
      link: `/orders/${order.id}`,
      metadata: {
        orderId: order.id,
        amount: data.amount,
        assetType: data.assetType,
        buyerAddress: data.userAddress,
      },
    });

    revalidatePath("/orders");
    return { ok: true, order };
  } catch (error: any) {
    console.error("Error creating order:", error);
    return { ok: false, error: error.message };
  }
}

export async function createPendingOrderAction(data: {
  offerId: string;
  buyerAddress: string;
  merchantAddress: string;
  chainId: number;
  assetType: string;
  tradeAmount: string;
  tradeCurrency: string;
  currency?: string;
  nftContract?: string;
  nftTokenId?: string;
}) {
  try {
    let buyer = await db.user.findFirst({
      where: {
        address: {
          equals: data.buyerAddress,
          mode: "insensitive",
        },
      },
    });

    if (!buyer) {
      buyer = await db.user.create({
        data: {
          address: data.buyerAddress,
          displayName: `User ${data.buyerAddress.slice(0, 6)}`,
        },
      });
    }

    const order = await db.order.create({
      data: {
        offerId: data.offerId,
        userId: buyer.id,
        chainId: data.chainId,
        contractAddr: "",
        sender: data.merchantAddress,
        recipient: data.buyerAddress,
        txHash: null,
        orderIdOnChain: null,
        status: "PENDING",
        assetType: data.assetType as AssetType,
        amount: data.tradeAmount,
        currency: data.currency || null,
        nftContract: data.nftContract || null,
        nftTokenId: data.nftTokenId || null,
      },
    });

    await createNotificationAction({
      userAddress: data.merchantAddress,
      type: "ORDER_STATUS_CHANGED",
      title: "New pending order",
      message: `A buyer wants to purchase ${data.tradeAmount} ${data.tradeCurrency}. Please fund the escrow to proceed.`,
      link: `/orders/${order.id}`,
      metadata: {
        orderId: order.id,
        amount: data.tradeAmount,
        currency: data.tradeCurrency,
        buyerAddress: data.buyerAddress,
        status: "PENDING",
      },
    });

    await createNotificationAction({
      userAddress: data.buyerAddress,
      type: "ORDER_STATUS_CHANGED",
      title: "Order request sent",
      message: `Your order for ${data.tradeAmount} ${data.tradeCurrency} has been created. Waiting for the merchant to fund the escrow.`,
      link: `/orders/${order.id}`,
      metadata: {
        orderId: order.id,
        amount: data.tradeAmount,
        currency: data.tradeCurrency,
        merchantAddress: data.merchantAddress,
        status: "PENDING",
      },
    });

    revalidatePath("/orders");
    revalidatePath("/marketplace");
    return { ok: true, order };
  } catch (error: any) {
    console.error("Error creating pending order:", error);
    return { ok: false, error: error.message };
  }
}

export async function getFilteredOffersAction(filters: {
  type: 'BUY' | 'SELL';
  chainId?: number;
  fiatCurrency?: string;
  method?: string;
  minRating?: number;
  sortBy?: 'createdAt' | 'rating' | 'trades' | 'responseTime';
  sortOrder?: 'asc' | 'desc';
  search?: string;
}) {
  try {
    const where: any = {
      type: filters.type,
      status: 'PUBLISHED',
    };

    if (filters.chainId && filters.chainId !== 0) {
      where.chainId = filters.chainId;
    }

    if (filters.fiatCurrency && filters.fiatCurrency !== 'all') {
      where.fiatCurrency = filters.fiatCurrency;
    }

    if (filters.method && filters.method !== 'all') {
      where.method = {
        contains: filters.method,
        mode: 'insensitive',
      };
    }

    if (filters.search) {
      where.OR = [
        {
          description: {
            contains: filters.search,
            mode: 'insensitive',
          },
        },
        {
          merchant: {
            displayName: {
              contains: filters.search,
              mode: 'insensitive',
            },
          },
        },
      ];
    }

    let offers = await db.offer.findMany({
      where,
      select: {
        id: true,
        type: true,
        assetType: true,
        tokenSymbol: true,
        amount: true,
        description: true,
        method: true,
        minAmountFiat: true,
        maxAmountFiat: true,
        fiatCurrency: true,
        chainId: true,
        createdAt: true,
        merchant: {
          select: {
            address: true,
            displayName: true,
            avgRatingAsBuyer: true,
            avgRatingAsMerchant: true,
            totalRatingsAsBuyer: true,
            totalRatingsAsMerchant: true,
          },
        },
        _count: {
          select: {
            orders: true,
          },
        },
      },
    });

    const minRating = filters.minRating ?? 0;
    if (minRating > 0) {
      offers = offers.filter((offer) => {
        const avgRating = 
          filters.type === 'SELL'
            ? offer.merchant.avgRatingAsMerchant
            : offer.merchant.avgRatingAsBuyer;
        return avgRating >= minRating;
      });
    }

    const offersWithStats = await Promise.all(
      offers.map(async (offer) => {
        const completedTrades = await db.order.count({
          where: {
            sender: offer.merchant.address,
            status: 'RELEASED',
          },
        });

        const avgResponseTime = 'N/A';

        const relevantRating = 
          filters.type === 'SELL'
            ? offer.merchant.avgRatingAsMerchant
            : offer.merchant.avgRatingAsBuyer;

        const relevantRatingCount = 
          filters.type === 'SELL'
            ? offer.merchant.totalRatingsAsMerchant
            : offer.merchant.totalRatingsAsBuyer;

        return {
          ...offer,
          stats: {
            completedTrades,
            avgRating: relevantRating,
            totalRatings: relevantRatingCount,
            avgResponseTime,
          },
        };
      })
    );

    if (filters.sortBy) {
      offersWithStats.sort((a, b) => {
        let comparison = 0;

        switch (filters.sortBy) {
          case 'rating':
            comparison = (b.stats.avgRating || 0) - (a.stats.avgRating || 0);
            break;
          case 'trades':
            comparison = b.stats.completedTrades - a.stats.completedTrades;
            break;
          case 'createdAt':
            comparison = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
            break;
          default:
            comparison = 0;
        }

        return filters.sortOrder === 'asc' ? -comparison : comparison;
      });
    }

    return { ok: true, offers: offersWithStats };
  } catch (error: any) {
    console.error('Error fetching filtered offers:', error);
    return { ok: false, error: error.message };
  }
}

export async function getFilterOptionsAction() {
  try {
    const assetTypes = await db.offer.findMany({
      where: { status: "PUBLISHED" },
      select: { assetType: true },
      distinct: ["assetType"],
    });

    const fiatCurrencies = await db.offer.findMany({
      where: { status: "PUBLISHED", fiatCurrency: { not: null } },
      select: { fiatCurrency: true },
      distinct: ["fiatCurrency"],
    });

    const methods = await db.offer.findMany({
      where: { status: "PUBLISHED", method: { not: null } },
      select: { method: true },
      distinct: ["method"],
    });

    return {
      ok: true,
      options: {
        assetTypes: assetTypes.map((o) => o.assetType),
        fiatCurrencies: fiatCurrencies
          .map((o) => o.fiatCurrency)
          .filter(Boolean),
        methods: methods.map((o) => o.method).filter(Boolean),
      },
    };
  } catch (error: any) {
    console.error("Error fetching filter options:", error);
    return { ok: false, error: error.message };
  }
}

export async function getAvailableChainsAction() {
  try {
    const chains = await db.offer.findMany({
      where: { status: 'PUBLISHED' },
      select: { chainId: true },
      distinct: ['chainId'],
    });

    return {
      ok: true,
      chains: chains.map(c => c.chainId),
    };
  } catch (error: any) {
    console.error('Error fetching available chains:', error);
    return { ok: false, error: error.message };
  }
}
