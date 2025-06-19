const { query } = require('../database');
const { EMPTY_RESULT_ERROR, SQL_ERROR_CODE, UNIQUE_VIOLATION_ERROR } = require('../errors');

//create review
module.exports.createReview = function create (memberId,productId,rating,reviewText){
    return query('CALL create_review($1, $2, $3, $4)', [memberId,productId,rating,reviewText])
    
    .then(()=>console.log('Review created'))
    .catch((error)=>{
        if(error.code == UNIQUE_VIOLATION_ERROR){
            throw new Error('You have already reviewed this product')
        }
        throw error;
    })
  
}

//get alll reviews
module.exports.getReviews = function getReviews(memberId){
    return query('SELECT * FROM get_reviews($1)',[memberId])
        .then(result=>result.rows)
        .catch(error=>{throw error})
}

//update review by id
module.exports.updateReview = function updateReview(memberId,reviewId,rating,reviewText){
    return query('CALL update_review($1,$2,$3,$4)',[memberId,reviewId,rating,reviewText])
        .then(()=>console.log('review updated'))
        .catch(error=>{
            throw error
        })
}

//delete review by id 
module.exports.deleteReview= function deleteReview(memberId,reviewId){
    return query('CALL delete_review($1,$2)',[memberId,reviewId])
        .then(()=>console.log('review deleted'))
        .catch(error=>{
            throw error
        })
}

//get reviews by product id
module.exports.getReviewsByProduct= function getReviewsByProduct(productId){
    return query('SELECT * FROM get_reviews_by_product($1)',[productId])
        .then(result=>result.rows)
        .catch(error=>{throw error})
}

