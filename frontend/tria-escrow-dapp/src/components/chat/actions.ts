'use server';

import { db } from '@/lib/db';
import { pusherServer } from '@/lib/pusher';
import { revalidatePath } from 'next/cache';
import cloudinary from '@/lib/cloudinary';
import { createNotificationAction } from '@/components/notifications/actions';

export async function sendMessageAction(data: {
  orderId: string;
  senderAddress: string;
  content: string;
  type?: 'TEXT' | 'SYSTEM' | 'IMAGE';
}) {
  try {
    let sender = await db.user.findFirst({
      where: {
        address: {
          equals: data.senderAddress,
          mode: 'insensitive',
        }
      }
    });

    if (!sender) {
      sender = await db.user.create({
        data: {
          address: data.senderAddress,
          displayName: `User ${data.senderAddress.slice(0, 6)}`,
        },
      });
    }

    const message = await db.chatMessage.create({
      data: {
        orderId: data.orderId,
        senderId: sender.id,
        content: data.content,
        type: data.type || 'TEXT',
      },
      include: {
        sender: {
          select: {
            address: true,
            displayName: true,
          },
        },
      },
    });

    await pusherServer.trigger(
      `order-${data.orderId}`,
      'new-message',
      {
        id: message.id,
        content: message.content,
        type: message.type,
        createdAt: message.createdAt,
        sender: message.sender,
      }
    );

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

    if (order && data.type !== 'SYSTEM') {
      const recipientAddress = 
        data.senderAddress.toLowerCase() === order.sender.toLowerCase()
          ? order.recipient
          : order.sender;    

      const senderRole = 
        data.senderAddress.toLowerCase() === order.sender.toLowerCase()
          ? 'Merchant'
          : 'Buyer';

      const truncatedContent = data.content.length > 50 
        ? `${data.content.slice(0, 50)}...` 
        : data.content;

      await createNotificationAction({
        userAddress: recipientAddress,
        type: 'NEW_MESSAGE',
        title: 'New message',
        message: `${senderRole} sent you a message: "${truncatedContent}"`,
        link: `/orders/${data.orderId}`,
        metadata: {
          orderId: data.orderId,
          messageId: message.id,
          senderAddress: data.senderAddress,
          senderRole,
        },
      });
    }

    revalidatePath(`/orders/${data.orderId}`);
    return { ok: true, message };
  } catch (error: any) {
    console.error('Error sending message:', error);
    return { ok: false, error: error.message };
  }
}

export async function getOrderMessagesAction(orderId: string) {
  try {
    const messages = await db.chatMessage.findMany({
      where: { orderId },
      include: {
        sender: {
          select: {
            address: true,
            displayName: true,
          },
        },
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    return { ok: true, messages };
  } catch (error: any) {
    console.error('Error fetching messages:', error);
    return { ok: false, error: error.message };
  }
}

export async function markMessagesAsReadAction(data: {
  orderId: string;
  userAddress: string;
}) {
  try {
    const messagesToUpdate = await db.chatMessage.findMany({
      where: {
        orderId: data.orderId,
        NOT: {
          readBy: {
            has: data.userAddress,
          },
        },
      },
      select: {
        id: true,
        readBy: true,
      },
    });

    await Promise.all(
      messagesToUpdate.map((message) =>
        db.chatMessage.update({
          where: { id: message.id },
          data: {
            readBy: {
              push: data.userAddress,
            },
          },
        })
      )
    );

    return { ok: true };
  } catch (error: any) {
    console.error('Error marking messages as read:', error);
    return { ok: false, error: error.message };
  }
}

export async function uploadImageAction(formData: FormData) {
  try {
    const file = formData.get('image') as File;
    const orderId = formData.get('orderId') as string;
    const senderAddress = formData.get('senderAddress') as string;

    if (!file || !orderId || !senderAddress) {
      return { ok: false, error: 'Missing required fields' };
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      return { ok: false, error: 'Invalid file type. Only images are allowed.' };
    }

    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      return { ok: false, error: 'File too large. Max size is 5MB.' };
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const uploadResult = await new Promise<any>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: `tria-escrow/order-${orderId}`,
          resource_type: 'image',
          transformation: [
            { width: 1200, height: 1200, crop: 'limit' },
            { quality: 'auto', fetch_format: 'auto' },
          ],
        },
        (error, result) => {
          if (error) {
            console.error('Cloudinary upload error:', error);
            reject(error);
          } else {
            resolve(result);
          }
        }
      );
      
      uploadStream.end(buffer);
    });

    let sender = await db.user.findFirst({
      where: {
        address: {
          equals: senderAddress,
          mode: 'insensitive',
        }
      }
    });

    if (!sender) {
      sender = await db.user.create({
        data: {
          address: senderAddress,
          displayName: `User ${senderAddress.slice(0, 6)}`,
        },
      });
    }

    const message = await db.chatMessage.create({
      data: {
        orderId,
        senderId: sender.id,
        content: file.name,
        type: 'IMAGE',
        imageUrl: uploadResult.secure_url,
      },
      include: {
        sender: {
          select: {
            address: true,
            displayName: true,
          },
        },
      },
    });

    await pusherServer.trigger(
      `order-${orderId}`,
      'new-message',
      {
        id: message.id,
        content: message.content,
        type: message.type,
        imageUrl: message.imageUrl,
        createdAt: message.createdAt,
        sender: message.sender,
      }
    );

    const order = await db.order.findUnique({
      where: { id: orderId },
    });

    if (order) {
      const recipientAddress = 
        senderAddress.toLowerCase() === order.sender.toLowerCase()
          ? order.recipient
          : order.sender;

      const senderRole = 
        senderAddress.toLowerCase() === order.sender.toLowerCase()
          ? 'Merchant'
          : 'Buyer';

      await createNotificationAction({
        userAddress: recipientAddress,
        type: 'NEW_MESSAGE',
        title: 'New image',
        message: `${senderRole} sent you an image`,
        link: `/orders/${orderId}`,
        metadata: {
          orderId,
          messageId: message.id,
          senderAddress,
          senderRole,
          messageType: 'IMAGE',
        },
      });
    }

    revalidatePath(`/orders/${orderId}`);
    return { ok: true, message };
  } catch (error: any) {
    console.error('Error uploading image:', error);
    return { ok: false, error: error.message || 'Upload failed' };
  }
}
