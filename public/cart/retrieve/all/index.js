
window.addEventListener('DOMContentLoaded', function () {
    const token = localStorage.getItem("token");

    const checkoutButton = document.getElementById("checkout-button");
    checkoutButton.addEventListener("click", function () {
        window.location.href = "/checkout";
    });

    fetchCartItems(token)
        .then(function () {
            return fetchCartSummary(token);
        });
});

function fetchCartItems(token) {
    return fetch('/carts', {
        headers: {
            Authorization: `Bearer ${token}`
        }
    })
        .then(function (response) {
            return response.json();
        })
        .then(function (body) {
            if (body.error) throw new Error(body.error);
            const cartItems = body.cartItems;
            console.log(cartItems)
            const tbody = document.querySelector("#cart-items-tbody");
            cartItems.forEach(function (cartItem) {
                const row = document.createElement("tr");
                row.classList.add("product");
                const descriptionCell = document.createElement("td");
                const countryCell = document.createElement("td");
                const quantityCell = document.createElement("td");
                const unitPriceCell = document.createElement("td");
                const subTotalCell = document.createElement("td");
                const updateButtonCell = document.createElement("td");
                const deleteButtonCell = document.createElement("td");
                const updateButton = document.createElement("button");
                const deleteButton = document.createElement("button");

                descriptionCell.textContent = cartItem.product.description;
                countryCell.textContent = cartItem.product.country;
                unitPriceCell.textContent = cartItem.product.unitPrice;
                updateButtonCell.appendChild(updateButton);
                deleteButtonCell.appendChild(deleteButton);

                // Make quantityCell an editable input field
                const quantityInput = document.createElement("input");
                quantityInput.type = "number";
                quantityInput.value = cartItem.quantity;
                quantityInput.addEventListener("input", function () {
                    // Only allow numeric values
                    this.value = this.value.replace(/[^0-9]/g, "");
                });
                quantityCell.appendChild(quantityInput);
                subTotalCell.textContent = cartItem.product.unitPrice * cartItem.quantity;

                updateButton.textContent = "Update";
                deleteButton.textContent = "Delete";

                // Add event listener to updateButton
                updateButton.addEventListener("click", function () {

                    const updatedQuantity = quantityInput.value;
                    const updatedCartItem = {
                        quantity: Number(updatedQuantity),
                        productId: cartItem.productId // Add the missing value for 'productId'
                    };

                    fetch(`/carts/${cartItem.productId}`, {
                        method: 'PUT',
                        headers: {
                            'Content-Type': 'application/json',
                            Authorization: `Bearer ${token}`
                        },
                        body: JSON.stringify(updatedCartItem)
                    })
                        .then(function (response) {
                            if (!response.ok) {
                                return response.json().then(body => {
                                    throw new Error(body.error || "Failed to update cart");
                                });
                            }
                            return response.json(); // Optional: if your backend returns JSON
                        })
                        .then(function (response) {
                            alert("Quantity updated!");
                            location.reload();
                            // return response.json();
                        })
                        .then(function () {
                            // Handle response
                        })
                        .catch(function (error) {
                            console.error(error);
                            alert(error.message)
                        });
                });

                // Delete button
                deleteButton.textContent = "Delete";
                deleteButton.addEventListener("click", function () {
                    if (!confirm("Are you sure you want to delete this item?")) {
                        return;
                    }
                    fetch(`/carts/${cartItem.productId}`, {
                        method: 'DELETE',
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    })
                        .then(response => {
                            if (!response.ok) throw new Error("Delete failed");
                            // Remove row
                            row.remove();
                            // Refresh cart summary
                            return fetchCartSummary(token);
                        })
                        .catch(error => {
                            console.error(error);
                            alert("Delete failed: " + error.message);
                        });
                });

                row.appendChild(descriptionCell);
                row.appendChild(countryCell);
                row.appendChild(subTotalCell);
                row.appendChild(unitPriceCell);
                row.appendChild(quantityCell);
                row.appendChild(updateButtonCell);
                row.appendChild(deleteButtonCell);

                tbody.appendChild(row);
            });
        })
        .catch(function (error) {
            console.error(error);
        });
}

function fetchCartSummary(token) {
    const cartSummaryDiv = document.querySelector("#cart-summary");
    cartSummaryDiv.innerHTML = "";
    return fetch('/carts/summary', {
        headers: {
            Authorization: `Bearer ${token}`
        }
    })
        .then(function (response) {
            return response.json();
        })
        .then(function (body) {
            if (body.error) throw new Error(body.error);
            const cartSummary = body.cartSummary;
            const cartSummaryDiv = document.querySelector("#cart-summary");
            const cartSummaryLabel1 = document.createElement("label");
            cartSummaryLabel1.textContent = "Total Quantity: ";
            cartSummaryLabel1.classList.add("label");
            const cartSummaryValue1 = document.createElement("span");
            cartSummaryValue1.textContent = cartSummary.totalQuantity;
            cartSummaryValue1.classList.add("value");
            const labelOriginalPrice = document.createElement("label");
            labelOriginalPrice.textContent = "Total Checkout price: "
            labelOriginalPrice.classList.add("label")
            const valueOriginalPrice = document.createElement("span")
            valueOriginalPrice.textContent = `$${cartSummary.originalTotalPrice}`
            valueOriginalPrice.classList.add("value")
            const discountNotice = document.createElement("p");
            discountNotice.textContent = "💡 Discounts will be applied at checkout.";
            discountNotice.classList.add("discount-notice");



            cartSummaryDiv.appendChild(cartSummaryLabel1)
            cartSummaryDiv.appendChild(cartSummaryValue1)
            cartSummaryDiv.appendChild(document.createElement("br"))
            cartSummaryDiv.appendChild(labelOriginalPrice)
            cartSummaryDiv.appendChild(valueOriginalPrice)
            cartSummaryDiv.appendChild(discountNotice)
        
           

          
        })
        .catch(function (error) {
            console.error(error)
        });
}