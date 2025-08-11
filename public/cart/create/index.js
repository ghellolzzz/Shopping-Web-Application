window.addEventListener('DOMContentLoaded', function () {
    const token = localStorage.getItem("token");
    const cartProductId = localStorage.getItem("cartProductId");

    const productIdInput = document.querySelector("input[name='productId']");
    productIdInput.value = cartProductId;

    const form = this.document.querySelector("form");
    form.addEventListener("submit", function (event) {
        event.preventDefault();

        const productId = Number(document.querySelector("input[name='productId']").value);
        const quantity = Number(document.querySelector("input[name='quantity']").value);

         fetch('/carts/create', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ 
                productId, quantity 
            })
        })
        .then(response=>{
            if(!response.ok){
                return response.json().then(body=>{
                    throw new Error(body.error||"failed to add to cart")
                })
            }
            alert("item added to cart!")
            location.reload()
        })
        .catch(error=>{
            console.error(error)
            alert(error.message)
        })
       

    })


});

