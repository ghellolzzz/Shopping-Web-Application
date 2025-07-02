const { EMPTY_RESULT_ERROR, UNIQUE_VIOLATION_ERROR, DUPLICATE_TABLE_ERROR } = require('../errors');
const commentsModel = require('../models/comments');

//create comment
module.exports.createComment=function(req,res){
    const memberId = req.user.memberId
    const reviewId = req.body.reviewId
    const commentText=req.body.commentText

    return commentsModel.createCommment(memberId,reviewId,commentText)
        .then(function(){
            return res.sendStatus(201)
        })
        .catch(function(error){
            console.error(error)
            if(error.message=='You have already commented on this product'){
                return res.sendStatus(400).json({error:error.message})
            }
            return res.status(500).json({error:error.message})
        })
      
}

//get comments
module.exports.getComments = function(req,res){
    const reviewId=parseInt(req.params.reviewId)

    return commentsModel.getComments(reviewId)
        .then(function(result){
            return res.json({comments:result})
        })
        .catch(function(error){
            console.error(error)
            return res.json(500).json({error:error.message})
        })
    
}

//deleting comment
module.exports.deleteComment = function(req,res){
    const memberId =req.user.memberId
    const commentId= parseInt(req.params.commentId)

    return commentsModel.deleteComment(memberId,commentId)
        .then(function(){
            return res.sendStatus(200)
        })
        .catch(function(error){
            console.error(error)
            return res.status(500).json({error:error.message})
        })
}

