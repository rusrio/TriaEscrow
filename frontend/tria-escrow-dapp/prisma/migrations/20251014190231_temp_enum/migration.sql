/*
  Warnings:

  - You are about to drop the column `createdAt` on the `Offer` table. All the data in the column will be lost.
  - You are about to drop the column `maxAmount` on the `Offer` table. All the data in the column will be lost.
  - You are about to drop the column `merchant` on the `Offer` table. All the data in the column will be lost.
  - You are about to drop the column `method` on the `Offer` table. All the data in the column will be lost.
  - You are about to drop the column `minAmount` on the `Offer` table. All the data in the column will be lost.
  - You are about to drop the column `recipient` on the `Offer` table. All the data in the column will be lost.
  - You are about to drop the column `title` on the `Offer` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `Offer` table. All the data in the column will be lost.
  - The `status` column on the `Offer` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - You are about to drop the column `chainId` on the `Order` table. All the data in the column will be lost.
  - You are about to drop the column `createdAt` on the `Order` table. All the data in the column will be lost.
  - You are about to drop the column `offerId` on the `Order` table. All the data in the column will be lost.
  - You are about to drop the column `recipient` on the `Order` table. All the data in the column will be lost.
  - You are about to drop the column `sender` on the `Order` table. All the data in the column will be lost.
  - You are about to drop the column `txHash` on the `Order` table. All the data in the column will be lost.
  - The `status` column on the `Order` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - Changed the type of `assetType` on the `Offer` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Added the required column `assetType` to the `Order` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "public"."Order" DROP CONSTRAINT "Order_offerId_fkey";

-- DropIndex
DROP INDEX "public"."Order_txHash_key";

-- AlterTable
ALTER TABLE "Offer" DROP COLUMN "createdAt",
DROP COLUMN "maxAmount",
DROP COLUMN "merchant",
DROP COLUMN "method",
DROP COLUMN "minAmount",
DROP COLUMN "recipient",
DROP COLUMN "title",
DROP COLUMN "updatedAt",
DROP COLUMN "assetType",
ADD COLUMN     "assetType" "AssetType" NOT NULL,
DROP COLUMN "status",
ADD COLUMN     "status" "OfferStatus" NOT NULL DEFAULT 'PUBLISHED';

-- AlterTable
ALTER TABLE "Order" DROP COLUMN "chainId",
DROP COLUMN "createdAt",
DROP COLUMN "offerId",
DROP COLUMN "recipient",
DROP COLUMN "sender",
DROP COLUMN "txHash",
ADD COLUMN     "assetType" "AssetType" NOT NULL,
DROP COLUMN "status",
ADD COLUMN     "status" "OrderStatus" NOT NULL DEFAULT 'PENDING';
