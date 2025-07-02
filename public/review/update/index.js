// you can modify the code 
// you will need to add code to handle the form submission

window.addEventListener('DOMContentLoaded', function () {

    const token = localStorage.getItem('token');
    const reviewId = localStorage.getItem('reviewId');


    const form = document.querySelector('form'); // Only have 1 form in this HTML
    form.querySelector('input[name=reviewId]').value = reviewId;

    form.onsubmit=function(e){
        e.preventDefault()

        const reviewId=form.querySelector('input[name=reviewId]').value
        const rating =form.querySelector('select[name=rating]').value
        const reviewText=form.querySelector('textarea[name=reviewText]').value

        //if any of the fields are not filled up
        if(!rating || !reviewText){
            alert('Please fill up all the fields')
            return
        }

        fetch(`/reviews/${reviewId}`,{
            method:'PUT',
            headers:{
                Authorization:`Bearer ${token}`,
                'Content-Type':'application/json',
            },

            body:JSON.stringify({
                
                rating:rating,
                review_text:reviewText,
            }),

        })
        .then(function(response){
            if(response.ok){
                alert('Review updated successfully!')
                form.querySelector("select[name=rating]").value = "";
                form.querySelector("textarea[name=reviewText]").value = ""
                


            }
            
            else{
                response.json().then(function(data){
                    alert(`Error updating review:${data.error}`)
                })
            }

        })
        .catch(function(error){
            alert(`Network error: ${error.message}`)
        })
    }

});
