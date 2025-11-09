// app/admin/page.tsx
import { Suspense } from "react";
import AdminAppealPanel from "@/components/admin/AdminAppealPanel";

export default function AdminPage() {
  return (
    <div className="min-h-screen bg-[#0a0e12] text-white pt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Admin Panel</h1>
          <p className="text-gray-400">Manage disputes and appeals</p>
        </div>

        <Suspense fallback={<LoadingSkeleton />}>
          <AdminAppealPanel />
        </Suspense>
      </div>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-4">
      {[1, 2, 3].map((i) => (
        <div key={i} className="bg-[#0a1117] border border-white/10 rounded-2xl p-6 animate-pulse">
          <div className="h-4 bg-white/10 rounded w-1/4 mb-4"></div>
          <div className="h-4 bg-white/10 rounded w-1/2 mb-2"></div>
          <div className="h-4 bg-white/10 rounded w-3/4"></div>
        </div>
      ))}
    </div>
  );
}
