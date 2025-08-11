-- CreateTable
CREATE TABLE "product_discount" (
    "id" SERIAL NOT NULL,
    "productId" INTEGER,
    "type" TEXT NOT NULL,
    "threshold" DOUBLE PRECISION NOT NULL,
    "discountRate" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "product_discount_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "product_discount" ADD CONSTRAINT "product_discount_productId_fkey" FOREIGN KEY ("productId") REFERENCES "product"("id") ON DELETE CASCADE ON UPDATE CASCADE;
