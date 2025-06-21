const { query } = require('../database');
const { EMPTY_RESULT_ERROR, SQL_ERROR_CODE, UNIQUE_VIOLATION_ERROR } = require('../errors');

//create comment
module.exports.createCommment = function createCommment(memberId,reviewId,commentText){
    return query('CALL create_comment($1,$2,$3)',[memberId,reviewId,commentText])
        .then(()=>console.log('comment created'))
        .catch(error=>{
            throw error
        })
}

//get comment
module.exports.getComments= function getComments(reviewId){
    return query('SELECT * FROM get_comments($1)',[reviewId])
        .then(result=>result.rows)
        .catch(error=>{
            throw error
        })
}

//delete comment
module.exports.deleteComment = function deleteComment(memberId,reviewId){
    return query('CALL delete_comment($1,$2)',[memberId,reviewId])
        .then(result=>result.rows)
        .catch(error=>{
            throw error
        })
}