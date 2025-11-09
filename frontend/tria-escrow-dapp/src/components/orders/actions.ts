'use server';

import { db } from '@/lib/db';
import { revalidatePath } from 'next/cache';
import { OrderStatus } from '@prisma/client';
import { createNotificationAction } from '@/components/notifications/actions';
import { getAdminAddress } from '@/config/contracts';

export async function getMerchantPendingOrdersAction(merchantAddress: string) {
  try {
    const orders = await db.order.findMany({
      where: {
        sender: {
          equals: merchantAddress,
          mode: 'insensitive',
        },
        status: 'PENDING',
      },
      include: {
        offer: {
          select: {
            type: true,
            assetType: true,
            method: true,
            description: true,
          },
        },
        user: {
          select: {
            address: true,
            displayName: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return { ok: true, orders };
  } catch (error: any) {
    console.error('Error fetching merchant pending orders:', error);
    return { ok: false, error: error.message };
  }
}

export async function getMerchantActiveOrdersAction(merchantAddress: string) {
  try {
    const orders = await db.order.findMany({
      where: {
        sender: {
          equals: merchantAddress,
          mode: 'insensitive',
        },
        status: {
          in: ['CREATED', 'FIAT_PAID'],
        },
      },
      include: {
        offer: {
          include: {
            merchant: true,
          },
        },
        user: {
          select: {
            address: true,
            displayName: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return { ok: true, orders };
  } catch (error: any) {
    console.error('Error fetching merchant active orders:', error);
    return { ok: false, error: error.message, orders: [] };
  }
}

export async function getMerchantCompletedOrdersAction(merchantAddress: string) {
  try {
    const orders = await db.order.findMany({
      where: {
        sender: {
          equals: merchantAddress,
          mode: 'insensitive',
        },
        status: {
          in: ['RELEASED', 'REFUNDED', 'CANCELLED'],
        },
      },
      include: {
        offer: {
          include: {
            merchant: true,
          },
        },
        user: {
          select: {
            address: true,
            displayName: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return { ok: true, orders };
  } catch (error: any) {
    console.error('Error fetching merchant completed orders:', error);
    return { ok: false, error: error.message, orders: [] };
  }
}

export async function getMerchantAppealsAction(merchantAddress: string) {
  try {
    const orders = await db.order.findMany({
      where: {
        sender: {
          equals: merchantAddress,
          mode: 'insensitive',
        },
        status: 'APPEAL',
      },
      include: {
        offer: {
          include: {
            merchant: true,
          },
        },
        user: {
          select: {
            address: true,
            displayName: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    console.log(`[getMerchantAppeals] Found ${orders.length} appeals for ${merchantAddress}`);
    return { ok: true, orders };
  } catch (error: any) {
    console.error('Error fetching merchant appeals:', error);
    return { ok: false, error: error.message, orders: [] };
  }
}

export async function getBuyerActiveOrdersAction(buyerAddress: string) {
  try {
    const orders = await db.order.findMany({
      where: {
        recipient: {
          equals: buyerAddress,
          mode: 'insensitive',
        },
        status: {
          in: ['CREATED', 'FIAT_PAID'],
        },
      },
      include: {
        offer: {
          select: {
            type: true,
            assetType: true,
            method: true,
            description: true,
            merchant: {
              select: {
                address: true,
                displayName: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return { ok: true, orders };
  } catch (error: any) {
    console.error('Error fetching buyer active orders:', error);
    return { ok: false, error: error.message };
  }
}

export async function getBuyerCompletedOrdersAction(userAddress: string) {
  try {
    const orders = await db.order.findMany({
      where: {
        recipient: {
          equals: userAddress,
          mode: 'insensitive',
        },
        status: {
          in: ['RELEASED', 'REFUNDED', 'CANCELLED'],
        },
      },
      include: {
        offer: {
          include: {
            merchant: true,
          },
        },
        user: {
          select: {
            address: true,
            displayName: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    console.log(`[getBuyerCompletedOrders] Found ${orders.length} orders for ${userAddress}`);
    return { ok: true, orders };
  } catch (error: any) {
    console.error('Error fetching buyer completed orders:', error);
    return { ok: false, error: error.message, orders: [] };
  }
}

export async function getBuyerAppealsAction(userAddress: string) {
  try {
    const orders = await db.order.findMany({
      where: {
        recipient: {
          equals: userAddress,
          mode: 'insensitive',
        },
        status: 'APPEAL',
      },
      include: {
        offer: {
          include: {
            merchant: true,
          },
        },
        user: {
          select: {
            address: true,
            displayName: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    console.log(`[getBuyerAppeals] Found ${orders.length} appeals for ${userAddress}`);
    return { ok: true, orders };
  } catch (error: any) {
    console.error('Error fetching buyer appeals:', error);
    return { ok: false, error: error.message, orders: [] };
  }
}

export async function updateOrderWithTxAction(data: {
  orderId: string;
  txHash: string;
  contractAddr: string;
  status: string;
}) {
  try {
    const order = await db.order.update({
      where: { id: data.orderId },
      data: {
        txHash: data.txHash,
        contractAddr: data.contractAddr,
        status: data.status as OrderStatus,
        updatedAt: new Date(),
      },
    });

    revalidatePath('/orders');
    return { ok: true, order };
  } catch (error: any) {
    console.error('Error updating order:', error);
    return { ok: false, error: error.message };
  }
}

export async function markOrderAsPaidAction(orderId: string) {
  try {
    const order = await db.order.update({
      where: { id: orderId },
      data: { status: 'FIAT_PAID' },
    });

    await createNotificationAction({
      userAddress: order.sender,
      type: 'PAYMENT_MARKED',
      title: 'Payment confirmed',
      message: `The buyer has marked the payment as sent for order ${orderId.slice(0, 8)}. Please verify and release the escrow.`,
      link: `/orders/${orderId}`,
      metadata: {
        orderId,
        status: 'FIAT_PAID',
      },
    });

    return { ok: true, order };
  } catch (error: any) {
    console.error('Error marking order as paid:', error);
    return { ok: false, error: error.message };
  }
}

export async function releaseEscrowAction(orderId: string) {
  try {
    const order = await db.order.update({
      where: { id: orderId },
      data: { status: 'RELEASED' },
    });

    await createNotificationAction({
      userAddress: order.recipient,
      type: 'ESCROW_RELEASED',
      title: 'Escrow released!',
      message: `The merchant has released the escrow for order ${orderId.slice(0, 8)}. The trade is complete!`,
      link: `/orders/${orderId}`,
      metadata: {
        orderId,
        status: 'RELEASED',
      },
    });

    await createNotificationAction({
      userAddress: order.sender,
      type: 'ORDER_COMPLETED',
      title: 'Order completed',
      message: `Order ${orderId.slice(0, 8)} has been completed successfully.`,
      link: `/orders/${orderId}`,
      metadata: {
        orderId,
        status: 'RELEASED',
      },
    });

    return { ok: true, order };
  } catch (error: any) {
    console.error('Error releasing escrow:', error);
    return { ok: false, error: error.message };
  }
}

export async function appealOrderAction(data: {
  orderId: string;
  appealedBy: string;
  reason: string;
}) {
  try {
    const order = await db.order.findUnique({
      where: { id: data.orderId },
      include: {
        offer: {
          include: {
            merchant: true,
          }
        }
      }
    });

    if (!order) {
      return { ok: false, error: 'Order not found' };
    }

    const updatedOrder = await db.order.update({
      where: { id: data.orderId },
      data: {
        status: 'APPEAL',
        updatedAt: new Date(),
      },
    });

    const user = await db.user.findFirst({
      where: {
        address: {
          equals: data.appealedBy,
          mode: 'insensitive',
        }
      }
    });

    if (user) {
      await db.chatMessage.create({
        data: {
          orderId: data.orderId,
          senderId: user.id,
          content: `Appeal opened by ${user.displayName || data.appealedBy.slice(0, 8)}. Reason: ${data.reason}`,
          type: 'SYSTEM',
        },
      });
    }

    const otherPartyAddress = 
      data.appealedBy.toLowerCase() === order.sender.toLowerCase()
        ? order.recipient
        : order.sender;

    const appealedByRole = 
      data.appealedBy.toLowerCase() === order.sender.toLowerCase()
        ? 'Merchant'
        : 'Buyer';

    await createNotificationAction({
      userAddress: otherPartyAddress,
      type: 'APPEAL_OPENED',
      title: 'Dispute opened',
      message: `The ${appealedByRole.toLowerCase()} has opened a dispute for order ${data.orderId.slice(0, 8)}. Reason: ${data.reason}`,
      link: `/orders/${data.orderId}`,
      metadata: {
        orderId: data.orderId,
        appealedBy: data.appealedBy,
        reason: data.reason,
      },
    });

    const adminAddress = getAdminAddress(order.chainId);
    await createNotificationAction({
      userAddress: adminAddress,
      type: 'APPEAL_OPENED',
      title: 'New dispute to review',
      message: `A dispute has been opened by ${appealedByRole} for order ${data.orderId.slice(0, 8)}. Reason: ${data.reason}`,
      link: `/admin/appeals`,
      metadata: {
        orderId: data.orderId,
        appealedBy: data.appealedBy,
        appealedByRole,
        reason: data.reason,
      },
    });

    revalidatePath('/orders');
    revalidatePath(`/orders/${data.orderId}`);
    revalidatePath('/admin/appeals');
    
    return { ok: true, order: updatedOrder };
  } catch (error: any) {
    console.error('Error appealing order:', error);
    return { ok: false, error: error.message };
  }
}

export async function getOrdersSummaryAction(userAddress: string) {
  try {
    const activeBuyOrders = await db.order.count({
      where: {
        recipient: {
          equals: userAddress,
          mode: 'insensitive',
        },
        status: {
          in: ['CREATED', 'FIAT_PAID'],
        },
      },
    });

    const pendingMerchantOrders = await db.order.count({
      where: {
        sender: {
          equals: userAddress,
          mode: 'insensitive',
        },
        status: 'PENDING',
      },
    });

    const activeMerchantOrders = await db.order.count({
      where: {
        sender: {
          equals: userAddress,
          mode: 'insensitive',
        },
        status: {
          in: ['CREATED', 'FIAT_PAID'],
        },
      },
    });

    const buyerAppeals = await db.order.count({
      where: {
        recipient: {
          equals: userAddress,
          mode: 'insensitive',
        },
        status: 'APPEAL',
      },
    });

    const merchantAppeals = await db.order.count({
      where: {
        sender: {
          equals: userAddress,
          mode: 'insensitive',
        },
        status: 'APPEAL',
      },
    });

    const needsAttention = activeBuyOrders + pendingMerchantOrders + buyerAppeals + merchantAppeals;

    return {
      ok: true,
      summary: {
        activeBuyOrders,
        pendingMerchantOrders,
        activeMerchantOrders,
        buyerAppeals,
        merchantAppeals,
        needsAttention,
      },
    };
  } catch (error: any) {
    return { ok: false, error: error.message, summary: null };
  }
}

export async function getOrdersStatsAction(userAddress: string) {
  try {
    const buyerStats = await db.order.aggregate({
      where: {
        recipient: {
          equals: userAddress,
          mode: 'insensitive',
        },
      },
      _count: {
        _all: true,
      },
    });

    const buyerActive = await db.order.count({
      where: {
        recipient: {
          equals: userAddress,
          mode: 'insensitive',
        },
        status: { in: ['CREATED', 'FIAT_PAID'] },
      },
    });

    const buyerAppeals = await db.order.count({
      where: {
        recipient: {
          equals: userAddress,
          mode: 'insensitive',
        },
        status: 'APPEAL',
      },
    });

    const buyerCompleted = await db.order.count({
      where: {
        recipient: {
          equals: userAddress,
          mode: 'insensitive',
        },
        status: 'RELEASED',
      },
    });

    const merchantPending = await db.order.count({
      where: {
        sender: {
          equals: userAddress,
          mode: 'insensitive',
        },
        status: 'PENDING',
      },
    });

    const merchantActive = await db.order.count({
      where: {
        sender: {
          equals: userAddress,
          mode: 'insensitive',
        },
        status: { in: ['CREATED', 'FIAT_PAID'] },
      },
    });

    const merchantAppeals = await db.order.count({
      where: {
        sender: {
          equals: userAddress,
          mode: 'insensitive',
        },
        status: 'APPEAL',
      },
    });

    const merchantCompleted = await db.order.count({
      where: {
        sender: {
          equals: userAddress,
          mode: 'insensitive',
        },
        status: 'RELEASED',
      },
    });

    const buyerNeedsAttention = await db.order.findMany({
      where: {
        recipient: {
          equals: userAddress,
          mode: 'insensitive',
        },
        status: 'CREATED',
      },
      select: {
        id: true,
        status: true,
        amount: true,
        assetType: true,
        orderIdOnChain: true,
      },
      take: 5,
    });

    const merchantNeedsAttention = await db.order.findMany({
      where: {
        sender: {
          equals: userAddress,
          mode: 'insensitive',
        },
        status: { in: ['PENDING', 'FIAT_PAID'] },
      },
      select: {
        id: true,
        status: true,
        amount: true,
        assetType: true,
        orderIdOnChain: true,
      },
      take: 5,
    });

    return {
      ok: true,
      stats: {
        buyer: {
          total: buyerStats._count._all,
          active: buyerActive,
          appeals: buyerAppeals,
          completed: buyerCompleted,
          needsAttention: buyerNeedsAttention,
        },
        merchant: {
          pending: merchantPending,
          active: merchantActive,
          appeals: merchantAppeals,
          completed: merchantCompleted,
          needsAttention: merchantNeedsAttention,
        },
      },
    };
  } catch (error: any) {
    console.error('Error fetching orders stats:', error);
    return { ok: false, error: error.message };
  }
}
