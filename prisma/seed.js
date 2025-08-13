require('dotenv').config()
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Change the mode to 'insert', 'update', or 'delete', or 'createOne'
const MODE = 'delete'

// Used when MODE === 'createOne'
const newDiscount = {
  productId: 9,       // Or null for total discount
  type: "quantity",   // or "total"
  threshold: 3,
  discountRate: 0.2
}

// Used when MODE === 'update'
const discountid_toUpdate = 19
const updatedDiscount = {
  threshold: 5,
  discountRate: 0.30
};

// Used when MODE === 'delete'
const discountid_toDelete = 19;

async function insertAllDiscounts() {
  await prisma.productDiscount.deleteMany()

  await prisma.productDiscount.createMany({
    data: [
      { productId: 1, type: "quantity", threshold: 3, discountRate: 0.10 },
      { productId: 1, type: "quantity", threshold: 5, discountRate: 0.15 },
      { productId: 2, type: "quantity", threshold: 2, discountRate: 0.05 },
      { productId: 2, type: "quantity", threshold: 6, discountRate: 0.12 },
      { productId: 3, type: "quantity", threshold: 4, discountRate: 0.2 },
    ],
  });

  await prisma.productDiscount.createMany({
    data: [
      { productId: null, type: "total", threshold: 100, discountRate: 0.05 },
      { productId: null, type: "total", threshold: 200, discountRate: 0.10 },
      { productId: null, type: "total", threshold: 300, discountRate: 0.15 },
    ],
  });

  console.log("All discounts inserted.")
}

async function createSingleDiscount(data) {
  try {
    const created = await prisma.productDiscount.create({ data })
    console.log("Created new discount:", created);
  } catch (error) {
    console.error("Failed to create discount:", error.message)
  }
}

async function updateDiscountById(id, data) {
  try {
    const updated = await prisma.productDiscount.update({
      where: { id },
      data,
    });
    console.log(`Updated discount with ID ${id}:`, updated)
  } catch (error) {
    console.error(`Failed to update discount with ID ${id}:`, error.message)
  }
}

async function deleteDiscountById(id) {
  try {
    const deleted = await prisma.productDiscount.delete({
      where: { id },
    });
    console.log(`Deleted discount with ID ${id}:`, deleted)
  } catch (error) {
    console.error(`Failed to delete discount with ID ${id}:`, error.message)
  }
}

async function main() {
  if (MODE === 'insert') {
    await insertAllDiscounts();
  } else if (MODE === 'update') {
    await updateDiscountById(discountid_toUpdate,updatedDiscount)
  } else if (MODE === 'delete') {
    await deleteDiscountById(discountid_toDelete)
  }
  else if (MODE === 'createOne') {
    await createSingleDiscount(newDiscount)
  }
  else {
    console.log("Invalid MODE. Use 'insert', 'update', or 'delete'.")
  }
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => {
    prisma.$disconnect()
  });
