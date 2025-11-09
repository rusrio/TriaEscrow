"use client";

import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useAccount } from "wagmi";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { getAdminAddress } from "@/config/contracts";
import NotificationBell from "@/components/notifications/NotificationBell";

export default function Header() {
  const pathname = usePathname();
  const { address, chainId } = useAccount();

  const currentChainId = chainId || 31337;
  const adminAddress = getAdminAddress(currentChainId);
  const isAdmin = address?.toLowerCase() === adminAddress.toLowerCase();

  return (
    <div className="fixed top-0 left-0 right-0 z-50 pt-6 px-6">
      <div className="max-w-[1200px] mx-auto bg-black/90 backdrop-blur-xl border border-white/10 rounded-full px-6 py-3 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
            <span className="text-white font-bold text-sm">T</span>
          </div>
          <span className="text-white font-semibold text-base">Tria</span>
        </Link>

        {/* Navegación */}
        {pathname !== "/" && (
          <nav className="hidden md:flex items-center gap-6">
            <Link
              href="/marketplace"
              className={`text-sm font-medium transition-colors ${
                pathname === "/marketplace"
                  ? "text-white"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              Marketplace
            </Link>
            <Link
              href="/orders"
              className={`text-sm font-medium transition-colors ${
                pathname === "/orders"
                  ? "text-white"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              My Orders
            </Link>

            {address && (
              <Link
                href={`/profile/${address}`}
                className={`text-sm font-medium transition-colors flex items-center gap-1 ${
                  pathname.startsWith('/profile')
                    ? "text-white"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                  />
                </svg>
                Profile
              </Link>
            )}

            {isAdmin && (
              <Link
                href="/admin"
                className={`text-sm font-medium transition-colors flex items-center gap-1 ${
                  pathname === "/admin"
                    ? "text-purple-400"
                    : "text-gray-400 hover:text-purple-400"
                }`}
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                  />
                </svg>
                Admin
              </Link>
            )}
          </nav>
        )}

        <div className="flex items-center gap-3">
          <NotificationBell />
          <ConnectButton />
        </div>
      </div>
    </div>
  );
}
