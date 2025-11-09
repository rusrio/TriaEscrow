/*
  Warnings:

  - You are about to drop the column `merchantAddr` on the `Offer` table. All the data in the column will be lost.
  - You are about to drop the column `recipient` on the `Offer` table. All the data in the column will be lost.
  - Added the required column `creator` to the `Offer` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "public"."Offer_merchantAddr_idx";

-- AlterTable
ALTER TABLE "Offer" DROP COLUMN "merchantAddr",
DROP COLUMN "recipient",
ADD COLUMN     "creator" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "Offer_creator_idx" ON "Offer"("creator");
