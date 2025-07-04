CREATE OR REPLACE FUNCTION create_review(p_member_id INT, p_product_id INT, p_rating INT, p_preview_text TEXT)
RETURNS TEXT AS $$
DECLARE
	v_exists BOOLEAN;
BEGIN
	SELECT EXISTS (
		SELECT 1
		FROM sale_order so
		JOIN sale_order_item soi ON so.id = soi.sale_order_id
		WHERE so.member_id = p_member_id AND soi.product_id = p_product_id AND so.status = 'COMPLETED'
	) INTO v_exists;

	IF NOT v_exists THEN
		RETURN 'Error: Cannot review product not purchased or not completed.';
	END IF;

	INSERT INTO review (member_id, product_id, rating, review_text)
	VALUES (p_member_id, p_product_id, p_rating, p_preview_text);

	RETURN 'Success: Review created.';
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION update_review(p_review_id INT, p_member_id INT, p_rating INT, p_review_text TEXT)
RETURNS TEXT AS $$
DECLARE
	v_exists BOOLEAN;
BEGIN
	SELECT EXISTS (
		SELECT 1
		FROM review
		WHERE id = p_review_id AND member_id = p_member_id
	) INTO v_exists;

	IF NOT v_exists THEN
		RETURN 'Error: Review not found or not owned by member.';
	END IF;

	UPDATE review
	SET rating = p_rating, review_text = p_review_text, updated_at = CURRENT_TIMESTAMP
	WHERE id = p_review_id;

	RETURN 'Success: Review updated.';
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION delete_review(p_review_id INT, p_member_id INT)
RETURNS TEXT AS $$
DECLARE
	v_exists BOOLEAN;
BEGIN
	SELECT EXISTS (
		SELECT 1
		FROM review
		WHERE id = p_preview_id AND member_id = p_member_id
	) INTO v_exists;

	IF NOT v_exists THEN
		RETURN 'Error: Review not found or not owned by member.';
	END IF;

	DELETE FROM review WHERE id = p_review_id;
	RETURN 'Success: Review deleted.';
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION get_reviews(p_member_id INT)
RETURNS TABLE (
	id INT,
	product_id INT,
	rating INT,
	review_text TEXT,
	created_at TIMESTAMP,
	updated_at TIMESTAMP
) AS $$
BEGIN
	RETURN QUERY
	SELECT id, product_id, rating, review_text, created_at, updated_at
	FROM review
	WHERE member_id = p_member_id
	ORDER BY created_at DESC;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION create_comment(p_review_id INT, p_member_id INT, p_comment_text TEXT, p_parent_comment_id INT DEFAULT NULL)
RETURNS TEXT AS $$
DECLARE
	v_review_author INT;
BEGIN
	SELECT member_id INTO v_review_author
	FROM review 
	WHERE id = p_review_id;

	IF NOT FOUND THEN
		RETURN 'Error: Review does not exist.';
	END IF;

	IF v_review_author = p_member_id THEN
		RETURN 'Error: Cannot comment on your own review.';
	END IF;

	INSERT INTO comment (review_id, member_id, parent_comment_id, comment_text)
	VALUES (p_review_id, p_member_id, p_parent_comment_id, p_comment_text);

	RETURN 'Success: Comment created.';
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION get_comments(p_review_id INT)
RETURNS TABLE (
	id INT,
	member_id INT,
	parent_comment_id INT,
	comment_text TEXT,
	created_at TIMESTAMP
) AS $$
BEGIN
	RETURN QUERY
	SELECT id, member_id, parent_comment_id, comment_text, created_at
	FROM comment
	WHERE reviews_id = p_review_id
	ORDER BY created_at ASC;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION delete_comment(p_comment_id INT, p_member_id INT)
RETURNS TEXT AS $$
DECLARE
	v_exists BOOLEAN;
BEGIN
	SELECT EXISTS (
		SELECT 1
		FROM comment WHERE id = p_comment_id AND member_id = p_member_id
	) INTO v_exists;

	IF NOT v_exists THEN
		RETURN 'Error: Comment not found or not owned by member.';
	END IF;

	DELETE FROM comment WHERE id = p_comment_id;
	RETURN 'Success: Comment deleted.';
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION get_reviews_by_product(
  p_product_id INTEGER
)
RETURNS TABLE (
  id INTEGER,
  product_id INTEGER,
  member_id INTEGER,
  rating INTEGER,
  review_text TEXT,
  created_at TIMESTAMP,
  updated_at TIMESTAMP,
  username TEXT
) AS
$$
BEGIN
  RETURN QUERY
  SELECT r.id, r.product_id, r.member_id, r.rating, r.review_text, r.created_at, r.updated_at, m.username
  FROM review r
  JOIN member m ON r.member_id = m.id
  WHERE r.product_id = p_product_id
  ORDER BY r.created_at DESC;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION get_sale_order_summary(
  p_gender TEXT,
  p_product_type TEXT,
  p_min_total_spending NUMERIC,
  p_min_member_total_spending NUMERIC,
  p_start_date DATE,
  p_end_date DATE
)
RETURNS TABLE (
  age_group TEXT,
  total_spending NUMERIC,
  no_of_members BIGINT
) AS
$$
BEGIN
  RETURN QUERY
  WITH member_spending AS (
    SELECT
      m.id AS member_id,
      m.dob,
      SUM(p.unit_price * soi.quantity) AS member_total
    FROM member m
    JOIN sale_order so ON so.member_id = m.id
    JOIN sale_order_item soi ON soi.sale_order_id = so.id
    JOIN product p ON p.id = soi.product_id
    WHERE
      (p_gender IS NULL OR m.gender = p_gender)
      AND (p_product_type IS NULL OR p.product_type = p_product_type)
      AND (p_start_date IS NULL OR so.order_datetime >= p_start_date)
      AND (p_end_date IS NULL OR so.order_datetime <= p_end_date)
    GROUP BY m.id, m.dob
    HAVING
      (p_min_member_total_spending IS NULL OR SUM(p.unit_price * soi.quantity) >= p_min_member_total_spending)
  )
  SELECT
    CASE
      WHEN EXTRACT(YEAR FROM AGE(ms.dob)) BETWEEN 18 AND 29 THEN '18-29'
      WHEN EXTRACT(YEAR FROM AGE(ms.dob)) BETWEEN 30 AND 39 THEN '30-39'
      WHEN EXTRACT(YEAR FROM AGE(ms.dob)) BETWEEN 40 AND 49 THEN '40-49'
      ELSE '50+'
    END AS age_group,
    SUM(ms.member_total) AS total_spending,
    COUNT(*) AS no_of_members
  FROM member_spending ms
  GROUP BY age_group
  HAVING
    (p_min_total_spending IS NULL OR SUM(ms.member_total) >= p_min_total_spending)
  ORDER BY age_group;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION get_all_product_types()
RETURNS TABLE (
  product_type VARCHAR
) AS
$$
BEGIN
  RETURN QUERY
  SELECT DISTINCT p.product_type
  FROM product p
  WHERE p.product_type IS NOT NULL
  ORDER BY p.product_type ASC;
END;
$$ LANGUAGE plpgsql;