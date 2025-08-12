/*
  Warnings:

  - A unique constraint covering the columns `[min_cart_total]` on the table `cart_value_discount` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "cart_value_discount_min_cart_total_key" ON "cart_value_discount"("min_cart_total");
