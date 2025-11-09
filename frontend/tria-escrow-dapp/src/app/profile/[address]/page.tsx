// app/profile/[address]/page.tsx
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { Metadata } from "next";
import UserStatsCard from "@/components/ratings/UserStatsCard";
import RatingsList from "@/components/ratings/RatingsList";
import ReviewsTabs from "./ReviewsTabs";

type Props = {
  params: Promise<{
    address: string;
  }>;
};

async function getUserProfile(address: string) {
  const user = await db.user.findFirst({
    // ✅ Cambiar de findUnique a findFirst
    where: {
      address: {
        equals: address,
        mode: "insensitive", // ✅ Búsqueda case-insensitive
      },
    },
    include: {
      offers: {
        where: { status: "PUBLISHED" },
        take: 5,
        orderBy: { createdAt: "desc" },
      },
      _count: {
        select: {
          ratingsReceived: true,
          offers: true,
        },
      },
    },
  });

  if (!user) return null;

  // Calcular estadísticas adicionales
  const completedAsBuyer = await db.order.count({
    where: {
      recipient: {
        equals: address,
        mode: "insensitive", // ✅ También aquí
      },
      status: "RELEASED",
    },
  });

  const completedAsMerchant = await db.order.count({
    where: {
      sender: {
        equals: address,
        mode: "insensitive", // ✅ Y aquí
      },
      status: "RELEASED",
    },
  });

  return {
    ...user,
    completedAsBuyer,
    completedAsMerchant,
  };
}

// ✅ Metadata generation también necesita await params
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { address } = await params; // ✅ Await params
  const user = await getUserProfile(address);

  if (!user) {
    return {
      title: "User Not Found - TriaEscrow",
    };
  }

  return {
    title: `${user.displayName || address.slice(0, 8)} - TriaEscrow Profile`,
    description: `View ${
      user.displayName || "trader"
    }'s reputation, stats, and reviews on TriaEscrow. ${
      user.totalRatingsAsBuyer + user.totalRatingsAsMerchant
    } reviews, ${
      user.completedAsBuyer + user.completedAsMerchant
    } completed trades.`,
    openGraph: {
      title: `${user.displayName || "Trader"} on TriaEscrow`,
      description: `Reputation score: ${(
        (user.avgRatingAsBuyer + user.avgRatingAsMerchant) /
        2
      ).toFixed(1)}/5.0`,
    },
  };
}

export default async function ProfilePage({ params }: Props) {
  const { address } = await params; // ✅ Await params antes de usar
  const user = await getUserProfile(address);

  if (!user) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-[#0a0e12] text-white pt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Header con info básica */}
        <div className="bg-gradient-to-br from-purple-500/10 to-blue-500/10 border border-white/10 rounded-2xl p-8 mb-8">
          <div className="flex items-start gap-6">
            {/* Avatar */}
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center flex-shrink-0 text-3xl font-bold">
              {user.address.slice(2, 4).toUpperCase()}
            </div>

            {/* Info */}
            <div className="flex-1">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h1 className="text-3xl font-bold mb-2">
                    {user.displayName || `Trader ${user.address.slice(0, 6)}`}
                  </h1>
                  <p className="text-gray-400 font-mono text-sm">
                    {user.address}
                  </p>
                </div>
              </div>
              {/* Bio */}
              {user.bio && (
                <p className="text-gray-300 text-sm leading-relaxed">
                  {user.bio}
                </p>
              )}
              {/* Member since */}
              <p className="text-xs text-gray-500 mt-4">
                Member since{" "}
                {new Date(user.createdAt).toLocaleDateString("en-US", {
                  month: "long",
                  year: "numeric",
                })}
              </p>
            </div>
          </div>
        </div>

        {/* Stats y Reviews */}
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Columna Izquierda - Stats */}
          <div className="lg:col-span-1">
            <UserStatsCard userAddress={user.address} />

            {/* Active Offers */}
            {user.offers.length > 0 && (
              <div className="bg-white/5 border border-white/10 rounded-2xl p-6 mt-6">
                <h3 className="text-xl font-bold text-white mb-4">
                  Active Offers
                </h3>
                <div className="space-y-3">
                  {user.offers.map((offer) => (
                    <a
                      key={offer.id}
                      href={`/marketplace?offerId=${offer.id}`}
                      className="block bg-white/5 rounded-lg p-3 hover:bg-white/10 transition-all border border-white/10"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span
                          className={`text-xs font-medium px-2 py-1 rounded ${
                            offer.type === "SELL"
                              ? "bg-green-500/20 text-green-400"
                              : "bg-blue-500/20 text-blue-400"
                          }`}
                        >
                          {offer.type}
                        </span>
                        <span className="text-white font-semibold text-sm">
                          {offer.amount} {offer.assetType}
                        </span>
                      </div>
                      <p className="text-xs text-gray-400 line-clamp-2">
                        {offer.description || "No description"}
                      </p>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Columna Derecha - Reviews */}
          <div className="lg:col-span-2">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
              {/* Tabs para filtrar reviews */}
              <ReviewsTabs userAddress={user.address} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
