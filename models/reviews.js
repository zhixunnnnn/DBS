const { query } = require("../database");
const {
  EMPTY_RESULT_ERROR,
  SQL_ERROR_CODE,
  UNIQUE_VIOLATION_ERROR,
} = require("../errors");

module.exports.createReview = function create(
  memberId,
  productId,
  rating,
  reviewText
) {
  const sql = `SELECT create_review($1, $2, $3, $4)`;
  return query(sql, [memberId, productId, rating, reviewText]).then(function (
    result
  ) {
    return result.rows[0] && result.rows[0].createReview;
  });
};

module.exports.retrieveAll = function retrieveAll(memberId) {
  const sql = `SELECT * FROM get_reviews($1)`;
  return query(sql, [memberId]).then(function (result) {
    const rows = result.rows;
    if (rows.length === 0) {
      throw new EMPTY_RESULT_ERROR(`No reviews found for member ${memberId}`);
    }
    return rows;
  });
};

module.exports.retrieveByProductId = function (productId) {
  const sql = `SELECT * FROM get_reviews_by_product($1)`;
  return query(sql, [productId]).then(function (result) {
    return result.rows;
  });
};

module.exports.updateReview = function update(
  reviewId,
  memberId,
  rating,
  reviewText
) {
  const sql = `SELECT update_review($1, $2, $3, $4)`;
  return query(sql, [reviewId, memberId, rating, reviewText]).then(function (
    result
  ) {
    return result.rows[0].updateReview;
  });
};

module.exports.deleteReview = function deleteReview(reviewId, memberId) {
  const sql = `SELECT delete_review($1, $2)`;
  return query(sql, [reviewId, memberId]).then(function (result) {
    return result.rows[0].deleteReview;
  });
};
