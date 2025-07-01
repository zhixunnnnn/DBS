const { query } = require("../database");
const {
  EMPTY_RESULT_ERROR,
  SQL_ERROR_CODE,
  UNIQUE_VIOLATION_ERROR,
} = require("../errors");

module.exports.create = function create(
  reviewId,
  memberId,
  commentText,
  parentCommentId = null
) {
  const sql = `SELECT create_comment($1, $2, $3, $4)`;
  return query(sql, [reviewId, memberId, commentText, parentCommentId]).then(
    function (result) {
      return result.rows[0].createComment;
    }
  );
};

module.exports.retrieveCommentsByReviewId = function retrieveCommentsByReviewId(
  reviewId
) {
  const sql = `SELECT * FROM get_comments($1)`;
  return query(sql, [reviewId]).then(function (result) {
    const rows = result.rows;
    if (rows.length === 0) {
      throw new EMPTY_RESULT_ERROR(`No comments found for review ${reviewId}`);
    }
    return rows;
  });
};

module.exports.delete = function deleteComment(commentId, memberId) {
  const sql = `SELECT delete_comment($1, $2)`;
  return query(sql, [commentId, memberId]).then(function (result) {
    return result.rows[0].deleteComment;
  });
};
