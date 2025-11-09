/*
  Warnings:

  - You are about to drop the column `creator` on the `Offer` table. All the data in the column will be lost.
  - Added the required column `merchantAddress` to the `Offer` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "public"."Offer_creator_idx";

-- AlterTable
ALTER TABLE "Offer" DROP COLUMN "creator",
ADD COLUMN     "merchantAddress" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "Offer_merchantAddress_idx" ON "Offer"("merchantAddress");
