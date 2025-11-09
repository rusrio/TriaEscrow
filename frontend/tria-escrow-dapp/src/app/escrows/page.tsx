// app/escrows/page.tsx
import { Suspense } from "react";
import { EscrowsTable } from "@/components/escrows/EscrowsTable";
import  EscrowsFilters  from "@/components/escrows/EscrowsFilters";

export default async function EscrowsPage() {
  // Aquí podrías traer datos del servidor o de una API/DB/chain
  return (
    <main className="mx-auto max-w-6xl p-6 space-y-6">
      <h1 className="text-3xl font-bold">Escrows</h1>
      <Suspense>
        <EscrowsFilters />
      </Suspense>
      <Suspense>
        <EscrowsTable />
      </Suspense>
    </main>
  );
}
