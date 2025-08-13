window.addEventListener('DOMContentLoaded', function () {
  const token = localStorage.getItem("token");
  let cartSummaryGlobal = null;

  if (!token) {
    alert("Please login to access checkout page")
    return;
  }

  const cartDiv = document.getElementById("cart-items")
  const summaryDiv = document.getElementById("summary")
  const tipsDiv = document.getElementById("tips")
  const msgDiv = document.getElementById("orderMessage")

  function loadCartSummary() {
    fetch("/carts/summary", {
      headers: {
        "Authorization": `Bearer ${token}`
      }
    })
      .then(res => res.json())
      .then(data => {
        const cartSummary = data.cartSummary;
        cartSummaryGlobal = cartSummary;
        //Display cart items or empty message
        if (cartSummary.items && cartSummary.items.length > 0) {
          cartDiv.innerHTML = "<h3>Cart Items:</h3><ul>" +
            cartSummary.items.map(item =>
              `<li>${item.product.name} x ${item.quantity} = $${item.subtotal}</li>`
            ).join("") + "</ul>";
        } else {
          cartDiv.innerHTML = "<p><em>Your cart is empty!</em></p>"
        }
        //display order summary
        summaryDiv.innerHTML = `
          <h3>💰 Order Summary</h3>
          <p><strong>Total Quantity:</strong> ${cartSummary.totalQuantity}</p>
          <p><strong>Original Price:</strong> $${cartSummary.originalTotalPrice}</p>
          <p><strong>Discount Applied:</strong> -$${cartSummary.discountApplied}</p>
          <p><strong>Total Price After Discount:</strong> <strong style="color:green">$${cartSummary.totalPrice}</strong></p>
        `;
        //show applied discounts
        if (cartSummary.appliedDiscounts && cartSummary.appliedDiscounts.length > 0) {
          summaryDiv.innerHTML += "<p><strong>Discounts Applied:</strong><ul>" +
            cartSummary.appliedDiscounts.map(d => `<li>${d}</li>`).join("") + "</ul></p>"
        }
        //shows discount tips if any
        if (cartSummary.discountTips && cartSummary.discountTips.length > 0) {
          tipsDiv.innerHTML = "<strong>💡 Discount Tips:</strong><ul>" +
            cartSummary.discountTips.map(tip => `<li>${tip}</li>`).join('') + "</ul>"
        }
      })
      .catch(err => {
        console.error("Error loading cart summary:", err)
        cartDiv.innerHTML = "<p>Start shopping!</p>"
      });
  }


  loadCartSummary();
  //event handler for placing order button
  document.getElementById('place-order-btn').addEventListener('click', async function () {
    if (!token) {
      alert("Please login to place order");
      return;
    }

    if (!cartSummaryGlobal || cartSummaryGlobal.totalQuantity === 0) {
      msgDiv.style.color = "red";
      msgDiv.textContent = "Your cart is empty. Add items before placing an order."
      return;
    }

    if (!confirm("Are you sure you want to place your order?")) return
    try {
      const response = await fetch("/carts/place", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`
        }
      })

      const data = await response.json()
      //handle partial success (some items skipped due to stock limits)
      if (!response.ok) {
        msgDiv.style.color = "orange"
        msgDiv.textContent = data.error || data.message || "Order placed partially."

        if (data.skippedProducts && data.skippedProducts.length > 0) {
          const skippedList = data.skippedProducts.map(p => p.name || `Product ID ${p.productId}`).join(", ")
          msgDiv.textContent += ` Skipped due to insufficient stock: ${skippedList}`
        }

        
        loadCartSummary();
      } else {
        msgDiv.style.color = "green"
        msgDiv.textContent = data.message || "Order placed successfully."

        setTimeout(() => location.reload(), 2000)
      }
    } catch (err) {
      msgDiv.style.color = "red"
      msgDiv.textContent = "Failed to place order. Please try again."
      console.error(err)
    }
  });
});
