-- AlterTable
ALTER TABLE "sale_order" ADD COLUMN     "cart_discount" DECIMAL NOT NULL DEFAULT 0,
ADD COLUMN     "discount_breakdown" JSONB,
ADD COLUMN     "discount_total" DECIMAL NOT NULL DEFAULT 0,
ADD COLUMN     "product_discount" DECIMAL NOT NULL DEFAULT 0,
ADD COLUMN     "subtotal" DECIMAL NOT NULL DEFAULT 0,
ADD COLUMN     "total" DECIMAL NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "sale_order_item" ADD COLUMN     "line_discount" DECIMAL NOT NULL DEFAULT 0,
ADD COLUMN     "line_subtotal" DECIMAL NOT NULL DEFAULT 0,
ADD COLUMN     "unit_price_at_order" DECIMAL NOT NULL DEFAULT 0;
