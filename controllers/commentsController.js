const {
  EMPTY_RESULT_ERROR,
  UNIQUE_VIOLATION_ERROR,
  SQL_ERROR_CODE,
} = require("../errors");

const commentsModel = require("../models/comments");

module.exports.create = function (req, res) {
  const { reviewId, commentText, parentCommentId } = req.body;
  const memberId = req.user.memberId;

  return commentsModel
    .create(reviewId, memberId, commentText, parentCommentId || null)
    .then(function (result) {
      return res.json({ message: result });
    })
    .catch(function (error) {
      console.error(error);
      return res.status(400).json({ error: error.message });
    });
};

module.exports.retrieveCommentsByReviewId = function (req, res) {
  const reviewId = req.params.reviewId;

  return commentsModel
    .retrieveCommentsByReviewId(reviewId)
    .then(function (comments) {
      return res.json({ comments: comments });
    })
    .catch(function (error) {
      console.error(error);
      if (error.message === EMPTY_RESULT_ERROR) {
        return res.status(404).json({ error: error.message });
      }
      return res.status(500).json({ error: error.message });
    });
};

module.exports.delete = function (req, res) {
  const commentId = req.params.id;
  const memberId = req.user.memberId;

  return commentsModel
    .delete(commentId, memberId)
    .then(function (result) {
      return res.json({ message: result });
    })
    .catch(function (error) {
      console.error(error);
      return res.status(400).json({ error: error.message });
    });
};
