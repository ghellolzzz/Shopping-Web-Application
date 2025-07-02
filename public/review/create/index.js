// you can modify the code 
// you will need to add code to handle the form submission

window.addEventListener('DOMContentLoaded', function () {
    const token = localStorage.getItem("token");

    fetch('/saleOrders', {
        headers: {
            Authorization: `Bearer ${token}`
        }
    })
        .then(function (response) {
            return response.json();
        })
        .then(function (body) {
            if (body.error) throw new Error(body.error);
            const saleOrders = body.saleOrders;
            const tbody = document.querySelector("#product-tbody");
            saleOrders.forEach(function (saleOrder) {
                const row = document.createElement("tr");
                row.classList.add("product");
                const nameCell = document.createElement("td");
                const descriptionCell = document.createElement("td");
                const unitPriceCell = document.createElement("td");
                const quantityCell = document.createElement("td");
                const countryCell = document.createElement("td");
                const imageUrlCell = document.createElement("td");
                const orderId = document.createElement("td");
                const orderDatetimeCell = document.createElement("td");
                const statusCell = document.createElement("td");
                const createReviewCell = document.createElement("td");
                
                nameCell.textContent = saleOrder.name;
                descriptionCell.textContent = saleOrder.description;
                unitPriceCell.textContent = saleOrder.unitPrice;
                quantityCell.textContent = saleOrder.quantity;
                countryCell.textContent = saleOrder.country;
                imageUrlCell.innerHTML = `<img src="${saleOrder.imageUrl}" alt="Product Image">`;
                orderId.textContent = saleOrder.saleOrderId;
                orderDatetimeCell.textContent = new Date(saleOrder.orderDatetime).toLocaleString();            
                statusCell.textContent = saleOrder.status;
                const viewProductButton = document.createElement("button");
                viewProductButton.textContent = "Create Review";
                
                if (saleOrder.status !== 'COMPLETED') {
                    viewProductButton.disabled = true;
                    viewProductButton.style.opacity = 0.5;
                    viewProductButton.title = "You can only review completed orders."
                    viewProductButton.addEventListener('click', () => {
                    alert("You can only review products from completed orders.")
                });
            }   else {
                    viewProductButton.addEventListener('click', () => {
                        document.querySelector("#review-product-id").textContent = saleOrder.name
                        document.querySelector("input[name='productId']").value = saleOrder.productId
                });
            }

            createReviewCell.appendChild(viewProductButton);
                row.appendChild(nameCell);
                row.appendChild(descriptionCell);
                row.appendChild(imageUrlCell);                
                row.appendChild(unitPriceCell);
                row.appendChild(quantityCell);
                row.appendChild(countryCell);
                row.appendChild(orderId);
                row.appendChild(orderDatetimeCell);
                row.appendChild(statusCell);
                row.appendChild(createReviewCell);
                tbody.appendChild(row);                
            });
        })
        .catch(function (error) {
            console.error(error);
        });
});





window.addEventListener('DOMContentLoaded', function () {
    const form = document.querySelector('form');

    form.onsubmit = function (e) {
        e.preventDefault(); 

        //input values from the form
        const productId = form.querySelector('fieldset input[name=productId]').value
        const rating = form.querySelector('fieldset input[name=rating]').value
        const reviewText = form.querySelector('fieldset textarea[name=reviewText]').value


        const allInput = form.querySelectorAll('input, textarea, button[type=submit]')
        

        const token = localStorage.getItem('token');

        //if non of the fields are filled up
        if(!productId||!rating||!reviewText){
            alert('Fill up the required fields!')
            return
        }
        return fetch('/reviews', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                product_id: parseInt(productId), 
                rating: parseInt(rating),
                review_text: reviewText
            }),
        })
            .then(function (response) {
                if (response.status !== 201){
                    return response.json()
                }

                allInput.forEach((input) => {
                    if (input.type !== 'submit') input.value = ''
                });
                document.querySelector('#review-product-id').textContent = ''
                alert(` Review created for product ${productId}!`)
                return null
            })
            .then(function (body) {
                if (!body) return;
                alert(` ${body.error}`)
            })
            .catch(function (err) {
                console.error(" Fetch failed:", err)
                alert(" Something went wrong.")
            })
            .finally(function () {
                //renabling all form inputs and buttons
                allInput.forEach((input) => {
                    input.disabled = false
                })
            })
    };
});

