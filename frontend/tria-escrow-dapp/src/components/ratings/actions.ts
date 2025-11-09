'use server';

import { db } from '@/lib/db';
import { revalidatePath } from 'next/cache';
import { createNotificationAction } from '@/components/notifications/actions';

export async function createRatingAction(data: {
  orderId: string;
  fromUserAddress: string;
  toUserAddress: string;
  communicationScore: number;
  speedScore: number;
  trustScore: number;
  comment?: string;
  role: 'BUYER' | 'MERCHANT';
}) {
  try {
    const scores = [data.communicationScore, data.speedScore, data.trustScore];
    if (scores.some(s => s < 1 || s > 5)) {
      return { ok: false, error: 'Scores must be between 1 and 5' };
    }

    const order = await db.order.findUnique({
      where: { id: data.orderId },
      include: { rating: true },
    });

    if (!order) {
      return { ok: false, error: 'Order not found' };
    }

    if (order.status !== 'RELEASED') {
      return { ok: false, error: 'Can only rate completed orders' };
    }

    if (order.rating) {
      return { ok: false, error: 'Order already rated' };
    }

    const fromUser = await db.user.findFirst({
      where: {
        address: {
          equals: data.fromUserAddress,
          mode: 'insensitive',
        }
      }
    });

    const toUser = await db.user.findFirst({
      where: {
        address: {
          equals: data.toUserAddress,
          mode: 'insensitive',
        }
      }
    });

    if (!fromUser || !toUser) {
      return { ok: false, error: 'Users not found' };
    }

    const overallScore = (data.communicationScore + data.speedScore + data.trustScore) / 3;

    const rating = await db.rating.create({
      data: {
        orderId: data.orderId,
        fromUserId: fromUser.id,
        toUserId: toUser.id,
        communicationScore: data.communicationScore,
        speedScore: data.speedScore,
        trustScore: data.trustScore,
        overallScore,
        comment: data.comment,
        role: data.role,
      },
    });

    await updateUserStats(toUser.id, data.role);

    const ratingText = overallScore >= 4.5 ? 'excellent' : overallScore >= 4.0 ? 'great' : overallScore >= 3.5 ? 'good' : 'average';
    
    await createNotificationAction({
      userAddress: data.toUserAddress,
      type: 'NEW_REVIEW',
      title: 'New review received',
      message: `You received a ${ratingText} rating (${overallScore.toFixed(1)}/5.0) as ${data.role.toLowerCase()}${data.comment ? ' with a comment' : ''}.`,
      link: `/profile/${data.toUserAddress}`,
      metadata: {
        orderId: data.orderId,
        ratingId: rating.id,
        overallScore,
        role: data.role,
        fromUserAddress: data.fromUserAddress,
      },
    });

    revalidatePath('/orders');
    revalidatePath(`/orders/${data.orderId}`);
    revalidatePath(`/profile/${data.toUserAddress}`);

    return { ok: true, rating };
  } catch (error: any) {
    console.error('Error creating rating:', error);
    return { ok: false, error: error.message };
  }
}

async function updateUserStats(userId: string, role: 'BUYER' | 'MERCHANT') {
  const ratings = await db.rating.findMany({
    where: {
      toUserId: userId,
      role,
    },
  });

  if (ratings.length === 0) return;

  const avgScore = ratings.reduce((acc, r) => acc + r.overallScore, 0) / ratings.length;

  if (role === 'BUYER') {
    await db.user.update({
      where: { id: userId },
      data: {
        avgRatingAsBuyer: avgScore,
        totalRatingsAsBuyer: ratings.length,
      },
    });
  } else {
    await db.user.update({
      where: { id: userId },
      data: {
        avgRatingAsMerchant: avgScore,
        totalRatingsAsMerchant: ratings.length,
      },
    });
  }
}

export async function getUserRatingsAction(userAddress: string, role?: 'BUYER' | 'MERCHANT') {
  try {
    const user = await db.user.findFirst({
      where: {
        address: {
          equals: userAddress,
          mode: 'insensitive',
        }
      }
    });

    if (!user) {
      return { ok: false, error: 'User not found' };
    }

    const where: any = { toUserId: user.id };
    if (role) where.role = role;

    const ratings = await db.rating.findMany({
      where,
      include: {
        fromUser: {
          select: {
            address: true,
            displayName: true,
          },
        },
        order: {
          select: {
            id: true,
            amount: true,
            assetType: true,
            createdAt: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return { ok: true, ratings };
  } catch (error: any) {
    console.error('Error fetching ratings:', error);
    return { ok: false, error: error.message };
  }
}

export async function checkIfOrderCanBeRatedAction(orderId: string, userAddress: string) {
  try {
    const order = await db.order.findUnique({
      where: { id: orderId },
      include: { rating: true },
    });

    if (!order) {
      return { ok: false, canRate: false, reason: 'Order not found' };
    }

    if (order.status !== 'RELEASED') {
      return { ok: true, canRate: false, reason: 'Order must be completed' };
    }

    if (order.rating) {
      return { ok: true, canRate: false, reason: 'Already rated' };
    }

    const isParticipant = 
      order.sender.toLowerCase() === userAddress.toLowerCase() ||
      order.recipient.toLowerCase() === userAddress.toLowerCase();

    if (!isParticipant) {
      return { ok: true, canRate: false, reason: 'Not authorized' };
    }

    const isMerchant = order.sender.toLowerCase() === userAddress.toLowerCase();
    const targetAddress = isMerchant ? order.recipient : order.sender;
    const role = isMerchant ? 'BUYER' : 'MERCHANT';

    return {
      ok: true,
      canRate: true,
      targetAddress,
      role,
    };
  } catch (error: any) {
    console.error('Error checking rating eligibility:', error);
    return { ok: false, canRate: false, error: error.message };
  }
}

export async function getUserStatsAction(userAddress: string) {
  try {
    const user = await db.user.findFirst({
      where: {
        address: {
          equals: userAddress,
          mode: 'insensitive',
        }
      },
    });

    if (!user) {
      return { ok: false, error: 'User not found' };
    }

    const completedAsBuyer = await db.order.count({
      where: {
        recipient: {
          equals: userAddress,
          mode: 'insensitive',
        },
        status: 'RELEASED',
      },
    });

    const completedAsMerchant = await db.order.count({
      where: {
        sender: {
          equals: userAddress,
          mode: 'insensitive',
        },
        status: 'RELEASED',
      },
    });

    const totalCompleted = completedAsBuyer + completedAsMerchant;

    const avgResponseTime = await calculateAverageResponseTime(userAddress);

    return {
      ok: true,
      stats: {
        avgRatingAsBuyer: user.avgRatingAsBuyer,
        avgRatingAsMerchant: user.avgRatingAsMerchant,
        totalRatingsAsBuyer: user.totalRatingsAsBuyer,
        totalRatingsAsMerchant: user.totalRatingsAsMerchant,
        completedAsBuyer,
        completedAsMerchant,
        totalCompleted,
        avgResponseTime,
      },
    };
  } catch (error: any) {
    console.error('Error fetching user stats:', error);
    return { ok: false, error: error.message };
  }
}

async function calculateAverageResponseTime(userAddress: string): Promise<string> {
  try {
    const orders = await db.order.findMany({
      where: {
        OR: [
          {
            sender: {
              equals: userAddress,
              mode: 'insensitive',
            }
          },
          {
            recipient: {
              equals: userAddress,
              mode: 'insensitive',
            }
          }
        ],
        status: 'RELEASED',
      },
      include: {
        messages: {
          orderBy: {
            createdAt: 'asc',
          },
        },
        user: {
          select: {
            id: true,
            address: true,
          }
        }
      },
    });

    if (orders.length === 0) {
      return 'No data';
    }

    let totalResponseTimes: number[] = [];

    for (const order of orders) {
      const messages = order.messages;
      
      if (messages.length < 2) continue;

      const currentUser = await db.user.findFirst({
        where: {
          address: {
            equals: userAddress,
            mode: 'insensitive',
          }
        }
      });

      if (!currentUser) continue;

      for (let i = 0; i < messages.length - 1; i++) {
        const currentMsg = messages[i];
        const nextMsg = messages[i + 1];

        if (nextMsg.senderId === currentUser.id && currentMsg.senderId !== currentUser.id) {
          const responseTime = nextMsg.createdAt.getTime() - currentMsg.createdAt.getTime();
          
          if (responseTime < 24 * 60 * 60 * 1000) {
            totalResponseTimes.push(responseTime);
          }
        }
      }
    }

    if (totalResponseTimes.length === 0) {
      return 'No data';
    }

    const avgMilliseconds = totalResponseTimes.reduce((a, b) => a + b, 0) / totalResponseTimes.length;

    return formatResponseTime(avgMilliseconds);
  } catch (error) {
    console.error('Error calculating response time:', error);
    return 'Error';
  }
}

function formatResponseTime(milliseconds: number): string {
  const minutes = Math.floor(milliseconds / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) {
    return `~${days} day${days > 1 ? 's' : ''}`;
  } else if (hours > 0) {
    return `~${hours} hour${hours > 1 ? 's' : ''}`;
  } else if (minutes > 0) {
    return `~${minutes} min${minutes > 1 ? 's' : ''}`;
  } else {
    return '< 1 min';
  }
}
