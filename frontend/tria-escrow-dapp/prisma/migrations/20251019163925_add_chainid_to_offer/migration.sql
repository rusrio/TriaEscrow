-- AlterTable
ALTER TABLE "Offer" ADD COLUMN     "chainId" INTEGER NOT NULL DEFAULT 31337;

-- CreateIndex
CREATE INDEX "Offer_chainId_idx" ON "Offer"("chainId");
