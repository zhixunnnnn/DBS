const { query } = require("../database");

module.exports.isAdmin = function isAdmin(memberId) {
  const sql = `SELECT * FROM member m JOIN member_role r ON m.role=r.id WHERE m.id = $1 AND role = 2`;
  return query(sql, [memberId])
    .then(function (result) {
      const rows = result.rows;
      console.log(rows, rows.length);
      if (rows.length == 1) return true;
      return false;
    })
    .catch(function (error) {
      throw error;
    });
};

module.exports.retrieveByUsername = function retrieveByUsername(username) {
  const sql = "SELECT * FROM member WHERE username = $1";
  return query(sql, [username]).then(function (result) {
    const rows = result.rows;
    return rows[0];
  });
};

module.exports.retrieveSalesOrderSummary = function retrieveSalesOrderSummary({
  gender,
  productType,
  minTotalSpending,
  minMemberTotalSpending,
  startDate,
  endDate,
}) {
  const sql = `SELECT * FROM get_sale_order_summary($1, $2, $3, $4, $5, $6)
    `;
  return query(sql, [
    gender || null,
    productType || null,
    minTotalSpending || 0,
    minMemberTotalSpending || 0,
    startDate || null,
    endDate || null,
  ])
    .then(function (result) {
      return result.rows;
    })
    .catch(function (error) {
      throw error;
    });
};
