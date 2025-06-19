const { EMPTY_RESULT_ERROR, UNIQUE_VIOLATION_ERROR, DUPLICATE_TABLE_ERROR } = require('../errors');
const reviewsModel = require('../models/reviews');



// Create a new review
module.exports.createReview = function (req, res) {
   const memberId = req.user.memberId; 

    const productId = req.body.product_id;
    const rating = req.body.rating;
    const reviewText = req.body.review_text;
   

    return reviewsModel
        .createReview(memberId, productId, rating, reviewText)
        .then(function () {
            return res.sendStatus(201);
        })
        .catch(function (error) { 
            console.error(error);
            if (error.message === 'You have already reviewed this product') {
                return res.status(400).json({ error: error.message });
            }
            return res.status(500).json({ error: error.message });
        });
};

//get all eviews
module.exports.getReviewsByMemberId = function(req,res){
    const member_id = req.user.memberId;

    return reviewsModel.getReviews(member_id)
        .then(function(result){
            return res.json({reviews:result})
        })
        .catch(function(error){
            console.error(error)
            if(error instanceof EMPTY_RESULT_ERROR){
                return res.status(404).json({error:'no reviews found'})
            }
            return res.status(500).json({error:error.message})
        })
        
}

//update review by id
module.exports.updateReview= function(req,res){
    const member_id = req.user.memberId;
    const reviewId = req.params.review_id;
    const rating = req.body.rating
    const reviewText = req.body.review_text

    return reviewsModel.updateReview(member_id,reviewId,rating,reviewText)
        .then(function(){
            return res.sendStatus(200)
        })
        .catch(function(error){
            console.error(error)
            return res.status(500).json({error:error.message})
        })
}

//delete review by id
module.exports.deleteReview = function(req,res){
    const member_id = req.user.memberId;
    const reviewId=req.params.review_id;

    return reviewsModel.deleteReview(member_id,reviewId)
        .then(function(){
            return res.sendStatus(200)
        })
        .catch(function(error){
            console.error(error)
            return res.status(500).json({error:error.message})
        })
}

//get reviews by product id
module.exports.getReviewsByProduct = function(req,res){
     const productId = parseInt(req.params.productId)
     console.log("Parsed productId:", productId);

    return reviewsModel.getReviewsByProduct(productId)
        .then(function(result){
            return res.json({reviews:result})  
        })
        .catch(function(error){
            console.error(error)
            if(error instanceof EMPTY_RESULT_ERROR){
                return res.status(404).json({error:'no reviews found'})
            }
            return res.status(500).json({error:error.message})
        })
}
