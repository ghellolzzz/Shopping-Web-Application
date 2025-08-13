const { query } = require('../database');
const { EMPTY_RESULT_ERROR, SQL_ERROR_CODE, UNIQUE_VIOLATION_ERROR } = require('../errors');
//PRISMA
const { PrismaClient, Prisma } = require('@prisma/client');
const prisma = new PrismaClient();


module.exports.create = function create(memberId, productId, quantity) {
  return prisma.cart.findUnique({
    where: { memberId: parseInt(memberId) }
  }).then(cart => {
    //create a new cart if member dont have
    if (!cart) {
      return prisma.cart.create({
        data: { memberId: parseInt(memberId) }
      })
    }
    return cart;
  }).then(cart => {
    //add product to the cart
    return prisma.cartItem.create({
      data: {
        cartId: cart.id,
        productId: parseInt(productId),
        quantity: parseInt(quantity)
      }
    });
  }).catch(error => {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        throw new Error("The item is already in the cart")
      }
    }
    throw error
  })
}

module.exports.updateQuantity = function updateQuantity(memberId, productId, quantity) {
  return prisma.cart.findUnique({
    where: { memberId: parseInt(memberId) }
  }).then(cart => {
    if (!cart) throw new Error("Cart not found for member")

    return prisma.cartItem.update({
      where: {
        cartId_productId: {
          cartId: cart.id,
          productId: parseInt(productId)
        }
      },
      data: {
        quantity: parseInt(quantity)
      }
    });
  }).catch(error => {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2025") {
        throw new Error("Cart item not found")
      }
    }
    throw error
  })
}

module.exports.delete = function deleteItem(memberId, productId) {
  return prisma.cart.findUnique({
    where: { memberId: parseInt(memberId) }
  }).then(cart => {
    if (!cart) throw new Error("Cart not found for member")

    return prisma.cartItem.delete({
      where: {
        cartId_productId: {
          cartId: cart.id,
          productId: parseInt(productId)
        }
      }
    });
  }).catch(error => {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2025") {
        throw new Error("Cart item not found")
      }
      throw error
    }
  })
}

module.exports.retrieveAll = function retrieveAll(memberId) {
  return prisma.cart.findUnique({
    where: { memberId: parseInt(memberId) }
  }).then(cart => {
    //if cart doesnt exist, empty array will be returned
    if (!cart) return []
    console.log

    return prisma.cartItem.findMany({
      where: { cartId: cart.id },
      include: { product: true }
    })
  })
}

module.exports.getSummary = function getSummary(memberId) {
  memberId = parseInt(memberId)

  return prisma.cart.findUnique({
    where: { memberId: memberId }
  }).then(cart => {
    if (!cart) return null;
    //getting all the items in the cart with its own corresponding product details
    return prisma.cartItem.findMany({
      where: { cartId: cart.id },
      include: { product: true }
    })
  }).then(items => {
    //get all product-level( quantity discounts)
    return prisma.productDiscount.findMany({ where: { type: 'quantity' } })
      .then(quantityDiscounts => {
        //get all cart-level(total discounts)
        return prisma.productDiscount.findMany({ where: { type: 'total' } })
          .then(totalDiscounts => {
            let totalPrice = 0;
            let totalQuantity = 0;
            let discountAmount = 0;
            let discountTips = [];
            let appliedDiscounts = [];
            let originalTotalPrice = 0;
            //calculating original total price
            for (let item of items) {
              const basePrice = parseFloat(item.product.unitPrice);
              const quantity = item.quantity;
              const subtotal = basePrice * quantity;
              originalTotalPrice += subtotal;
            }
            //applying product-level quantity discounts
            for (let item of items) {
              const basePrice = parseFloat(item.product.unitPrice);
              const quantity = item.quantity;
              const subtotal = basePrice * quantity;

              const productDiscounts = quantityDiscounts
                .filter(d => d.productId === item.productId)
                .sort((a, b) => a.threshold - b.threshold);

              let appliedDiscount = 0;
              let bestDiscount = null;
              for (const d of productDiscounts) {
                if (quantity >= d.threshold) {
                  appliedDiscount = d.discountRate;
                  bestDiscount = d;
                } else {
                  //discount tips
                  const needed = d.threshold - quantity;
                  discountTips.push(
                    `Buy ${needed} more of "${item.product.name}" to get ${d.discountRate * 100}% off`
                  );
                  break;
                }
              }
              //recording applied discount
              if (bestDiscount) {
                appliedDiscounts.push(
                  `Product "${item.product.name}": ${bestDiscount.discountRate * 100}% off for buying ${bestDiscount.threshold}+`
                );
              }
              //applying the discount to subtotal
              const discountedSubtotal = subtotal * (1 - appliedDiscount)
              totalPrice += discountedSubtotal;
              discountAmount += subtotal - discountedSubtotal
              totalQuantity += quantity
            }

            const eligibleCartDiscounts = totalDiscounts
              .filter(d => totalPrice >= d.threshold)
              .sort((a, b) => b.threshold - a.threshold)

            const cartDiscountRate = eligibleCartDiscounts.length > 0 ? eligibleCartDiscounts[0].discountRate : 0

            if (cartDiscountRate > 0) {
              appliedDiscounts.push(` ${cartDiscountRate * 100}% off on total price`)
            }
            const cartLevelDiscount = totalPrice * cartDiscountRate;
            totalPrice -= cartLevelDiscount
            discountAmount += cartLevelDiscount
            //suggesting next-cart level discounts
            const nextCartDiscount = totalDiscounts
              .filter(d => totalPrice < d.threshold)
              .sort((a, b) => a.threshold - b.threshold)[0];

            if (nextCartDiscount) {
              const diff = nextCartDiscount.threshold - totalPrice;
              discountTips.push(`Spend $${diff.toFixed(2)} more to get ${nextCartDiscount.discountRate * 100}% off your cart`);
            }

            return {
              totalQuantity,
              originalTotalPrice,
              appliedDiscounts,
              totalPrice: totalPrice.toFixed(2),
              discountApplied: discountAmount.toFixed(2),
              discountTips,
              items: items.map(item => ({
                product: { name: item.product.name },
                quantity: item.quantity,
                subtotal: (parseFloat(item.product.unitPrice) * item.quantity).toFixed(2)
              }))
            };
          });
      });
  }).catch(err => {
    console.error(err)
    throw err
  });
};


module.exports.placeOrder = function placeOrder(memberId) {
    return prisma.$executeRaw`CALL place_orders(${parseInt(memberId)}::integer)`
        .then(() => {
            return prisma.cart.findUnique({
                where: { memberId: parseInt(memberId) }
            });
        })
        .then(cart => {
            if (!cart) return [];
            //finding all the remaining items in the cart(items that couldnt be ordered)
            return prisma.cartItem.findMany({
                where: { cartId: cart.id },
                select: {
                    productId: true, 
                    quantity: true,
                    product: {
                        select: { name: true }
                    }
                }
            });
        })
        .then((remainingItems) => {
            const skippedProducts = remainingItems.map(item => ({
                product: item.productId,  
                quantity: item.quantity,
                name: item.product.name
            }));
            
            return {
                skippedProducts,
                success: skippedProducts.length === 0
            };
        });
};

