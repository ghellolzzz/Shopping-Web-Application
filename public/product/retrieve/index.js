// you can modify the code to suit your needs

function fetchProduct(productId) {
    const token = localStorage.getItem("token");

    return fetch(`/products/${productId}`, {
        headers: {
            Authorization: `Bearer ${token}`
        }
    })
        .then(function (response) {
            return response.json();
        })
        .then(function (body) {
            if (body.error) throw new Error(body.error);
            const product = body.product;
            const tbody = document.querySelector("#product-tbody");

            const row = document.createElement("tr");
            row.classList.add("product");
            const nameCell = document.createElement("td");
            const descriptionCell = document.createElement("td");
            const unitPriceCell = document.createElement("td");
            const countryCell = document.createElement("td");
            const productTypeCell = document.createElement("td");
            const imageUrlCell = document.createElement("td");
            const manufacturedOnCell = document.createElement("td");
            
            nameCell.textContent = product.name
            descriptionCell.textContent = product.description;
            unitPriceCell.textContent = product.unitPrice;
            countryCell.textContent = product.country;
            productTypeCell.textContent = product.productType;
            imageUrlCell.innerHTML = `<img src="${product.imageUrl}" alt="Product Image">`;
            manufacturedOnCell.textContent = new Date(product.manufacturedOn).toLocaleString();

            row.appendChild(nameCell);
            row.appendChild(descriptionCell);
            row.appendChild(unitPriceCell);
            row.appendChild(countryCell);
            row.appendChild(productTypeCell);
            row.appendChild(imageUrlCell);
            row.appendChild(manufacturedOnCell);
            tbody.appendChild(row);

        })
        .catch(function (error) {
            console.error(error);
        });
}

function fetchProductReviews(productId) {
    const token = localStorage.getItem("token");
    let currentmemberId = parseInt(localStorage.getItem("memberId"))
    
    let url = `/reviews/product/${productId}`;

    return fetch(url, {
        headers: {
            Authorization: `Bearer ${token}`
        }
    })
        .then(function (response) {
            return response.json();
        })
        .then(function (body) {
            if (body.error) throw new Error(body.error);
            const reviews = body.reviews;
          
            console.log(reviews)
           
            //if no reviews are found
            const reviewsContainer = document.querySelector('#reviews-container')
              if(reviews.length==0){
                reviewsContainer.innerHTML="<p>❌No reviews found for this product..❌</p>"
                return
            }

            reviews.forEach(function (review) {
                const reviewDiv = document.createElement('div');
                reviewDiv.classList.add('review-row');
                let ratingStars = '';
                for (let i = 0; i < review.rating; i++) {
                    ratingStars += '⭐';
                }

                reviewDiv.innerHTML += `            
                    <h3>Member Username: ${review.username}</h3>
                    <p>Rating: ${ratingStars}</p>
                    <p>Review Text: ${review.reviewtext}</p>
                    <p>Last Updated: ${review.lastupdateddate ? new Date(review.lastupdateddate).toLocaleString():""} </p>
                    <h5>Comments</h5>
                `;

                //comment section
                const commentSection = document.createElement('div')
                commentSection.classList.add('comment-section')
                reviewDiv.appendChild(commentSection)

                fetch(`/comments/${review.reviewId}`,{
                    headers:{
                        Authorization:`Bearer ${token}`
                    }
                })
                    .then(res=>res.json())
                    .then(data=>{
                        
                        
                        const commentList = document.createElement('ul')
                        let userCommented = false
                        
                        //rendering each comment
                        data.comments.forEach(comment=>{
                            const li = document.createElement('li')
                            let commentHtml = `<strong>${comment.username}:</strong>${comment.commentText}`
                            //if the comment is by the current member id,then delete button is shown
                            if(comment.memberId==currentmemberId){
                                userCommented=true
                                commentHtml+=`<button data-id="${comment.commentId}" class ="delete-comment-btn">Delete</button>`
                            }

                            li.innerHTML=commentHtml
                            commentList.appendChild(li)
                        })
                        commentSection.appendChild(commentList)

                        //handling delete button
                        const  deleteButtons = commentSection.querySelectorAll('.delete-comment-btn')
                        for(let i =0;i<deleteButtons.length;i++){
                            deleteButtons[i].addEventListener('click',function(){
                                const commentId = this.getAttribute('data-id')
                                if(confirm("Are you sure you want to delete this comment?")){

                                    fetch(`/comments/${commentId}`,{
                                        method:"DELETE",
                                        headers:{
                                            Authorization:`Bearer ${token}`
                                        }
                                    })
                                    .then(res=>{
                                        if(!res.ok){
                                            return res.json().then(data=>{
                                                throw new Error (data.error || 'Failed to delete comment')
                                            })
                                        }
                                        alert('Comment deleted successfully')
                                        location.reload()
                                    })
                                    .catch(err=>alert(err.message))
                                }

                            })
                            
                        }
                        //handling the comment form
                         //If current user has not commented and is not the reviewer, show comment form
                         if(review.memberId !==currentmemberId &&!userCommented){
                            const commentForm = document.createElement('form')
                            commentForm.innerHTML = `
                            <textarea name="commentText" rows="2" cols="30" placeholder="Write your comment..." required></textarea>
                            <button type="submit">Post Comment</button>`

                             commentForm.addEventListener('submit',function(e){
                        e.preventDefault()
                        const commentText =commentForm.commentText.value

                        fetch(`/comments`,{
                            method:'POST',

                            headers:{
                                'Content-Type':'application/json',
                                Authorization:`Bearer ${token}`
                            },

                            body:JSON.stringify({
                                reviewId:review.reviewId,
                                commentText:commentText
                            })


                        })
                        .then(res=>{
                            if(!res.ok){
                                return res.json().then(data=>{
                                    throw new Error(data.error ||'failed to post comment')
                                })
                            }
                            return alert('You have commented successfully')
                        })
                        .then(()=>location.reload())
                        .catch(err=>alert(err.message))
                    })
                    
                    reviewDiv.append(commentForm)
                }
                        
                })
0
                   

                   



                reviewsContainer.appendChild(reviewDiv);        
            });

        })
        .catch(function (error) {
            console.error(error);
        });
}

document.addEventListener('DOMContentLoaded', function () {

    const productId = localStorage.getItem("productId");

    fetchProduct(productId)
        .then(function (productData) {
            return fetchProductReviews(productId);
        })
        .then(function () {
            // Both fetchProduct and fetchProductReviews have been called
            console.log('Both fetchProduct and fetchProductReviews have been called');
        })
        .catch(function (error) {
            // Handle error
            console.error(error);
        });
});


