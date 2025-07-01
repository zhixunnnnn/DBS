const {
  EMPTY_RESULT_ERROR,
  UNIQUE_VIOLATION_ERROR,
  DUPLICATE_TABLE_ERROR,
} = require("../errors");
const reviewsModel = require("../models/reviews");

module.exports.createReview = function (req, res) {
  const { productId, rating, reviewText } = req.body;
  const { memberId } = req.user;

  return reviewsModel
    .createReview(memberId, productId, rating, reviewText)
    .then(function (result) {
      return res.json({ message: result });
    })
    .catch(function (error) {
      console.error(error);
      return res.status(400).json({ error: error.message });
    });
};

module.exports.retrieveAll = function (req, res) {
  const memberId = req.user.memberId;

  return reviewsModel
    .retrieveAll(memberId)
    .then(function (reviews) {
      return res.json({ reviews: reviews });
    })
    .catch(function (error) {
      console.error(error);
      if (error.message === EMPTY_RESULT_ERROR) {
        return res.status(404).json({ error: error.message });
      }
      return res.status(500).json({ error: error.message });
    });
};

module.exports.retrieveByProductId = function (req, res) {
  const productId = req.query.productId;
  if (!productId) {
    return res.status(400).json({ error: "Missing productId" });
  }

  return reviewsModel
    .retrieveByProductId(productId)
    .then(function (reviews) {
      return res.json({ reviews: reviews });
    })
    .catch(function (error) {
      console.error(error);
      return res.status(500).json({ error: error.message });
    });
};

module.exports.updateReview = function (req, res) {
  const { rating, reviewText } = req.body;
  const reviewId = req.params.id;
  const memberId = req.user.memberId;

  return reviewsModel
    .updateReview(reviewId, memberId, rating, reviewText)
    .then(function (result) {
      return res.json({ message: result });
    })
    .catch(function (error) {
      console.error(error);
      return res.status(400).json({ error: error.message });
    });
};

module.exports.deleteReview = function (req, res) {
  const reviewId = req.params.id;
  const { memberId } = req.user;

  return reviewsModel
    .deleteReview(reviewId, memberId)
    .then(function (result) {
      return res.json({ message: result });
    })
    .catch(function (error) {
      console.error(error);
      return res.status(400).json({ error: error.message });
    });
};
