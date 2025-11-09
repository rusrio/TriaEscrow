import { db } from "@/lib/db";

export async function getUserProfile(address: string) {
  try {
    const user = await db.user.findUnique({
      where: { address: address.toLowerCase() },
      select: {
        id: true,
        address: true,
        displayName: true,
        orders: {
          where: { status: { in: ["RELEASED", "REFUNDED", "CANCELLED"] } },
          select: { id: true }
        }
      }
    });

    const sales = await db.order.findMany({
      where: {
        offer: {
          merchant: { address: address.toLowerCase() }
        },
        status: { in: ["RELEASED", "REFUNDED", "CANCELLED"] }
      },
      select: { id: true }
    });

    return { ok: true, user: { ...user, ordersAsMerchant: sales } };
  } catch (error: any) {
    return { ok: false, error: error.message };
  }
}



export async function updateDisplayName(address: string, displayName: string) {
  try {
    const user = await db.user.update({
      where: { address: address.toLowerCase() },
      data: { displayName }
    });
    return { ok: true, displayName: user.displayName };
  } catch (error: any) {
    return { ok: false, error: error.message };
  }
}
