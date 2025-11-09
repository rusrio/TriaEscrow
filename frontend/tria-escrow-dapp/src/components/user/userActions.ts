'use server';

import { db } from '@/lib/db';

export async function syncUserAction(address: string) {
  try {
    const user = await db.user.upsert({
      where: { address },
      update: { 
        updatedAt: new Date() 
      },
      create: { 
        address,
      },
    });

    return { ok: true, user };
  } catch (error: any) {
    console.error('Error syncing user:', error);
    return { ok: false, error: error.message };
  }
}

export async function getUserByAddressAction(address: string) {
  try {
    const user = await db.user.findUnique({
      where: { address },
    });

    if (!user) {
      return { ok: false, error: 'Usuario no encontrado' };
    }

    return { ok: true, user };
  } catch (error: any) {
    return { ok: false, error: error.message };
  }
}

export async function getUserStatsAction(address: string) {
  try {
    const user = await db.user.findUnique({
      where: { address },
      include: {
        offers: {
          where: { status: 'PUBLISHED' },
        },
        orders: {
          where: { status: { in: ['CREATED', 'FIAT_PAID'] } },
        },
      },
    });

    if (!user) {
      return { ok: false, error: 'Usuario no encontrado' };
    }

    return {
      ok: true,
      stats: {
        totalOffers: user.offers.length,
        totalOrders: user.orders.length,
        joinedAt: user.createdAt,
        displayName: user.displayName,
      },
    };
  } catch (error: any) {
    return { ok: false, error: error.message };
  }
}
