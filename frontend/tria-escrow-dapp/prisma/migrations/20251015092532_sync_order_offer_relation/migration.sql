/*
  Warnings:

  - A unique constraint covering the columns `[txHash]` on the table `Order` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `merchantAddr` to the `Offer` table without a default value. This is not possible if the table is not empty.
  - Added the required column `recipient` to the `Offer` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `Offer` table without a default value. This is not possible if the table is not empty.
  - Added the required column `chainId` to the `Order` table without a default value. This is not possible if the table is not empty.
  - Added the required column `contractAddr` to the `Order` table without a default value. This is not possible if the table is not empty.
  - Added the required column `offerId` to the `Order` table without a default value. This is not possible if the table is not empty.
  - Added the required column `recipient` to the `Order` table without a default value. This is not possible if the table is not empty.
  - Added the required column `sender` to the `Order` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `Order` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Offer" ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "description" TEXT,
ADD COLUMN     "fiatCurrency" TEXT,
ADD COLUMN     "maxAmountFiat" TEXT,
ADD COLUMN     "merchantAddr" TEXT NOT NULL,
ADD COLUMN     "merchantId" TEXT,
ADD COLUMN     "method" TEXT,
ADD COLUMN     "minAmountFiat" TEXT,
ADD COLUMN     "recipient" TEXT NOT NULL,
ADD COLUMN     "title" TEXT,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "amount" TEXT,
ADD COLUMN     "chainId" INTEGER NOT NULL,
ADD COLUMN     "contractAddr" TEXT NOT NULL,
ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "currency" TEXT,
ADD COLUMN     "nftContract" TEXT,
ADD COLUMN     "nftTokenId" TEXT,
ADD COLUMN     "offerId" TEXT NOT NULL,
ADD COLUMN     "recipient" TEXT NOT NULL,
ADD COLUMN     "sender" TEXT NOT NULL,
ADD COLUMN     "txHash" TEXT,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "userId" TEXT;

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "address" TEXT NOT NULL,
    "displayName" TEXT,
    "bio" TEXT,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IndexCheckpoint" (
    "id" TEXT NOT NULL,
    "chainId" INTEGER NOT NULL,
    "contractAddr" TEXT NOT NULL,
    "lastBlock" BIGINT NOT NULL DEFAULT 0,

    CONSTRAINT "IndexCheckpoint_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_address_key" ON "User"("address");

-- CreateIndex
CREATE INDEX "User_address_idx" ON "User"("address");

-- CreateIndex
CREATE UNIQUE INDEX "IndexCheckpoint_chainId_contractAddr_key" ON "IndexCheckpoint"("chainId", "contractAddr");

-- CreateIndex
CREATE INDEX "Offer_status_assetType_idx" ON "Offer"("status", "assetType");

-- CreateIndex
CREATE INDEX "Offer_merchantAddr_idx" ON "Offer"("merchantAddr");

-- CreateIndex
CREATE INDEX "Offer_currency_idx" ON "Offer"("currency");

-- CreateIndex
CREATE INDEX "Offer_nftContract_idx" ON "Offer"("nftContract");

-- CreateIndex
CREATE UNIQUE INDEX "Order_txHash_key" ON "Order"("txHash");

-- CreateIndex
CREATE INDEX "Order_chainId_contractAddr_idx" ON "Order"("chainId", "contractAddr");

-- CreateIndex
CREATE INDEX "Order_status_createdAt_idx" ON "Order"("status", "createdAt");

-- CreateIndex
CREATE INDEX "Order_orderIdOnChain_idx" ON "Order"("orderIdOnChain");

-- CreateIndex
CREATE INDEX "Order_sender_idx" ON "Order"("sender");

-- CreateIndex
CREATE INDEX "Order_recipient_idx" ON "Order"("recipient");

-- AddForeignKey
ALTER TABLE "Offer" ADD CONSTRAINT "Offer_merchantId_fkey" FOREIGN KEY ("merchantId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_offerId_fkey" FOREIGN KEY ("offerId") REFERENCES "Offer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
