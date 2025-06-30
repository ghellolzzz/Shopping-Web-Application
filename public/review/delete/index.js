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
        
        fetch(`/reviews/${reviewId}`,{
            method:'DELETE',
            headers:{
                authorization:`Bearer ${token}`
            }
        })

        .then(function(response){
            if(response.ok){
                alert('Review deleted successfully!')
                
                
            }

            else{
                response.json().then(function(data){
                    alert(`Error deleting review: ${data.error}`)
                })
            }
        })

        .catch(function(error){
            alert(`Network error:${error.message}`)
        })
    }

});
