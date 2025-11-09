-- CreateEnum
CREATE TYPE "OfferStatus" AS ENUM ('PUBLISHED', 'PAUSED', 'REMOVED');

-- CreateEnum
CREATE TYPE "OrderStatus" AS ENUM ('PENDING', 'CREATED', 'FIAT_PAID', 'APPEAL', 'REFUNDED', 'CANCELLED', 'RELEASED');

-- CreateEnum
CREATE TYPE "AssetType" AS ENUM ('NATIVE', 'ERC20', 'ERC721');

-- CreateTable
CREATE TABLE "Offer" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "merchant" TEXT NOT NULL,
    "recipient" TEXT NOT NULL,
    "assetType" TEXT NOT NULL,
    "amount" TEXT,
    "currency" TEXT,
    "nftContract" TEXT,
    "nftTokenId" TEXT,
    "title" TEXT,
    "method" TEXT,
    "minAmount" TEXT,
    "maxAmount" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PUBLISHED',

    CONSTRAINT "Offer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Order" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "offerId" TEXT NOT NULL,
    "chainId" INTEGER NOT NULL,
    "orderIdOnChain" TEXT,
    "sender" TEXT NOT NULL,
    "recipient" TEXT NOT NULL,
    "txHash" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',

    CONSTRAINT "Order_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Order_txHash_key" ON "Order"("txHash");

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_offerId_fkey" FOREIGN KEY ("offerId") REFERENCES "Offer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
