// app/orders/[id]/page.tsx
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import OrderChat from "@/components/chat/OrderChat";
import OrderDetails from "@/components/orders/OrderDetails";
import AccessValidator from "@/components/orders/AccessValidator";
import { getAdminAddress } from "@/config/contracts";

async function getOrder(orderId: string) {
  const order = await db.order.findUnique({
    where: { id: orderId },
    include: {
      offer: {
        include: {
          merchant: true,
        },
      },
      user: true,
      messages: {
        include: {
          sender: true,
        },
        orderBy: {
          createdAt: 'asc',
        },
      },
    },
  });

  return order;
}

export default async function OrderDetailPage({ 
  params 
}: { 
  params: Promise<{ id: string }> // ✅ Ahora es Promise (Next.js 15)
}) {
  const { id } = await params; // ✅ Await params
  const order = await getOrder(id);

  if (!order) {
    notFound();
  }

  // Obtener admin address basado en el chainId de la orden
  const adminAddress = getAdminAddress(order.chainId);

  return (
    <div className="min-h-screen bg-[#0a0e12] text-white pt-24">
      {/* ✅ AccessValidator envuelve todo y recibe el objeto order completo */}
      <AccessValidator 
        order={order}
        adminAddress={adminAddress}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-4xl font-bold mb-2">Order Details</h1>
              <p className="text-gray-400">
                Order ID: <span className="font-mono text-sm">{order.id}</span>
              </p>
            </div>
            <a
              href="/orders"
              className="px-4 py-2 bg-white/5 text-white rounded-lg hover:bg-white/10 transition-all flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back to Orders
            </a>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Order Details - Columna Izquierda */}
            <div>
              <OrderDetails order={order} />
            </div>

            {/* Chat - Columna Derecha */}
            <div>
              <Suspense fallback={<ChatSkeleton />}>
                <OrderChat
                  orderId={order.id}
                  merchantAddress={order.sender}
                  buyerAddress={order.recipient}
                  adminAddress={adminAddress}
                />
              </Suspense>
            </div>
          </div>
        </div>
      </AccessValidator>
    </div>
  );
}

function ChatSkeleton() {
  return (
    <div className="bg-[#0a1117] border border-white/10 rounded-2xl h-[600px] animate-pulse">
      <div className="h-16 bg-white/5 border-b border-white/10"></div>
      <div className="p-4 space-y-4">
        <div className="h-12 bg-white/10 rounded-xl w-2/3"></div>
        <div className="h-12 bg-white/10 rounded-xl w-1/2 ml-auto"></div>
        <div className="h-12 bg-white/10 rounded-xl w-3/4"></div>
        <div className="h-12 bg-white/10 rounded-xl w-1/2 ml-auto"></div>
      </div>
    </div>
  );
}
