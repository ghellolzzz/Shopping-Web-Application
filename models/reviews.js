const { query } = require('../database');
const { EMPTY_RESULT_ERROR, SQL_ERROR_CODE, UNIQUE_VIOLATION_ERROR } = require('../errors');

module.exports.createReview = function create (memberId,productId,rating,reviewText){
      console.log('review model trieggered')
    return query('CALL create_review($1, $2, $3, $4)', [memberId,productId,rating,reviewText])
    
    .then(()=>console.log('Review created'))
    .catch((error)=>{
        if(error.code == UNIQUE_VIOLATION_ERROR){
            throw new Error('You have already reviewed this product')
        }
        throw error;
    })
  
}