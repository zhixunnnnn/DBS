function fetchUserReview() {
  const token = localStorage.getItem("token");

  return fetch("/review/retrieve/all", {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
    .then(function (response) {
      return response.json();
    })
    .then(function (data) {
      if (data.error) {
        throw new Error(data.error);
      }

      const reviews = data.reviews;
      const container = document.querySelector("#review-container");
      container.innerHTML = "";

      if (reviews.length === 0) {
        container.innerHTML = "<p>No reviews found.</p>";
        return;
      }

      reviews.forEach(function (review) {
        const div = document.createElement("div");
        div.classList.add("review-box");

        div.innerHTML = `
                    <h3>Product ID: ${review.product_id}</h3>
                    <p><strong>Rating:</strong> ${review.rating}</p>
                    <p><strong>Review:</strong> ${review.review_text}</p>
                    <p><strong>Created:</strong> ${new Date(
                      review.created_at
                    ).toLocaleString()}</p>
                    <p><strong>Updated:</strong> ${new Date(
                      review.updated_at
                    ).toLocaleString()}</p>
                    <hr />
                `;

        container.appendChild(div);
      });
    });
}

document.addEventListener("DOMContentLoaded", function () {
  fetchUserReview().catch(function (error) {
    console.error("Failed to load reviews:", error);
  });
});
