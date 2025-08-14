// you can modify the code below to suit your needs
const { EMPTY_RESULT_ERROR, UNIQUE_VIOLATION_ERROR } = require('../errors');
const cartModel = require('../models/carts');


module.exports.createCartItems = function(req, res) {
  const memberId = req.user.memberId  
  const productId = req.body.productId
  const quantity = req.body.quantity

  if(quantity<1){
    return res.status(400).json({error:"The quantity must be greater than 0!"})
  }

  cartModel.create(memberId, productId, quantity)
    .then(result => res.json({ message: "Item added to cart", data: result }))
    .catch(error=>{
      console.log(error)
      res.status(500).json({error:error.message})
    })
}

module.exports.updateCartItems = function(req, res) {
  const memberId = req.user.memberId
  const productId =req.body.productId
  const quantity=req.body.quantity

  if(quantity<1){
    return res.status(400).json({error:"The quantity must be greater than 0!"})
  }

  cartModel.updateQuantity(memberId, productId, quantity)
    .then(result => res.json({ message: "Cart updated successfully", data: result }))
    .catch(error=>{
      console.log(error)
      res.status(500).json({error:error.message})
    })
}

module.exports.deleteCartItems = function(req, res) {
  const memberId = req.user.memberId
  const productId = parseInt(req.params.productId)

  cartModel.delete(memberId, productId)
    .then(() => res.json({ message: "Item deleted from cart" }))
    .catch(error => res.status(500).json({ error: error.message }));
}

module.exports.retrieveCartItems = function(req, res) {
  const memberId = req.user.memberId

  cartModel.retrieveAll(memberId)
    .then(cartItems => res.json({cartItems}))
    .catch(error=>{
      console.log(error)
      res.status(500).json({error:error.message})
    });
}

module.exports.getCartSummary = function(req, res) {
  const memberId = req.user.memberId

  cartModel.getSummary(memberId)
    .then(summary =>res.json({ cartSummary: summary }) )
    .catch(error=>{
      console.log(error)
      res.status(500).json({error:error.message})
    });
}


module.exports.placeOrder = function(req, res) {
  const memberId = req.user.memberId
  

   return cartModel.placeOrder(memberId)
        .then(result => {
            const success = result.success
            const skippedProducts = result.skippedProducts

            if (success) {
                res.json({ message: 'Order placed successfully' })
            }
            else {                 
              res.status(400).json({
                    message: 'Order placed with some items skipped due to insufficient stock.',
                    skippedProducts: skippedProducts
                });
            }

        })
        .catch(error => {
            console.error(error);
           res.status(500).json({ error: error.message })
       });
}
