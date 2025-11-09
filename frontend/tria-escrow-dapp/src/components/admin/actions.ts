'use server';

import { db } from '@/lib/db';
import { revalidatePath } from 'next/cache';

export async function getAdminAppealsAction() {
  try {
    const appeals = await db.order.findMany({
      where: {
        status: 'APPEAL',
      },
      include: {
        offer: {
          include: {
            merchant: true,
          },
        },
        user: true,
      },
      orderBy: {
        updatedAt: 'desc',
      },
    });

    return { ok: true, appeals };
  } catch (error: any) {
    console.error('Error fetching appeals:', error);
    return { ok: false, error: error.message, appeals: [] };
  }
}

export async function resolveAppealAction(data: {
  orderId: string;
  resolution: 'REFUNDED' | 'RELEASED';
  resolvedBy: string;
}) {
  try {
    const order = await db.order.update({
      where: { id: data.orderId },
      data: {
        status: data.resolution,
        updatedAt: new Date(),
      },
      include: {
        user: true,
      },
    });

    await db.chatMessage.create({
      data: {
        orderId: data.orderId,
        senderId: order.userId,
        content: `Admin resolved the appeal: ${data.resolution}. ${
          data.resolution === 'REFUNDED' 
            ? 'Funds returned to merchant.' 
            : 'Funds released to buyer.'
        }`,
        type: 'SYSTEM',
      },
    });

    revalidatePath('/orders');
    revalidatePath('/admin');
    revalidatePath(`/orders/${data.orderId}`);
    
    return { ok: true };
  } catch (error: any) {
    console.error('Error resolving appeal:', error);
    return { ok: false, error: error.message };
  }
}
