// See https://expressjs.com/en/guide/routing.html for routing

const express = require('express');
const reviewsController = require('../controllers/reviewsController');
const jwtMiddleware = require('../middleware/jwtMiddleware');

const router = express.Router();

// All routes in this file will use the jwtMiddleware to verify the token
// Here the jwtMiddleware is applied at the router level to apply to all routes in this file eg. router.use(...)



router.use(jwtMiddleware.verifyToken);

router.post('/',reviewsController.createReview);

router.get('/',reviewsController.getReviewsByMemberId)

router.put('/:review_id',reviewsController.updateReview)

router.delete('/:review_id',reviewsController.deleteReview)

router.get('/product/:productId', reviewsController.getReviewsByProduct);     // GET /reviews/product/123
  // GET /reviews/member/456



module.exports = router;
