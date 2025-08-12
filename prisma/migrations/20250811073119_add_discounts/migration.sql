-- CreateTable
CREATE TABLE "product_discount_tier" (
    "id" SERIAL NOT NULL,
    "product_id" INTEGER NOT NULL,
    "min_qty" DECIMAL(10,2) NOT NULL,
    "percent_off" DECIMAL(5,2) NOT NULL,
    "starts_at" TIMESTAMP(3),
    "ends_at" TIMESTAMP(3),
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "product_discount_tier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cart_value_discount" (
    "id" SERIAL NOT NULL,
    "min_cart_total" DECIMAL(10,2) NOT NULL,
    "percent_off" DECIMAL(5,2) NOT NULL,
    "starts_at" TIMESTAMP(3),
    "ends_at" TIMESTAMP(3),
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "cart_value_discount_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "product_discount_tier_product_id_is_active_starts_at_ends_a_idx" ON "product_discount_tier"("product_id", "is_active", "starts_at", "ends_at", "min_qty");

-- CreateIndex
CREATE UNIQUE INDEX "product_discount_tier_product_id_min_qty_key" ON "product_discount_tier"("product_id", "min_qty");

-- CreateIndex
CREATE INDEX "cart_value_discount_is_active_starts_at_ends_at_min_cart_to_idx" ON "cart_value_discount"("is_active", "starts_at", "ends_at", "min_cart_total");

-- AddForeignKey
ALTER TABLE "product_discount_tier" ADD CONSTRAINT "product_discount_tier_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
