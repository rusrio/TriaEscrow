/*
  Warnings:

  - You are about to drop the column `merchantAddress` on the `Offer` table. All the data in the column will be lost.
  - Added the required column `type` to the `Offer` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "OfferType" AS ENUM ('BUY', 'SELL');

-- DropIndex
DROP INDEX "public"."Offer_merchantAddress_idx";

-- AlterTable
ALTER TABLE "Offer" DROP COLUMN "merchantAddress",
ADD COLUMN     "type" "OfferType" NOT NULL;
