function fetchUserReviews() {
  const token = localStorage.getItem("token");

  return fetch(`/reviews/retrieve/all`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
    .then(function (response) {
      return response.json();
    })
    .then(function (body) {
      if (body.error) throw new Error(body.error);

      const reviews = body.reviews;
      const reviewContainerDiv = document.querySelector("#review-container");
      reviewContainerDiv.innerHTML = ""; // Clear any previous content

      if (reviews.length === 0) {
        reviewContainerDiv.innerHTML =
          "<p>You have not submitted any reviews yet.</p>";
        return;
      }

      reviews.forEach(function (review) {
        const reviewDiv = document.createElement("div");
        reviewDiv.classList.add("review-row");

        // Create star rating
        const ratingStars = "⭐".repeat(review.rating);

        reviewDiv.innerHTML = `
					<h3>Review ID: ${review.id}</h3>
					<p><strong>Product ID:</strong> ${review.productId}</p>
					<p><strong>Rating:</strong> ${ratingStars}</p>
					<p><strong>Review Text:</strong> ${review.reviewText}</p>
					<p><strong>Last Updated:</strong> ${
            review.updatedAt
              ? new Date(review.updatedAt).toLocaleString()
              : "N/A"
          }</p>
					<button class="update-button">Update</button>
					<button class="delete-button">Delete</button>
				`;

        // Store review ID and redirect on button click
        reviewDiv
          .querySelector(".update-button")
          .addEventListener("click", function () {
            localStorage.setItem("reviewId", review.id);
            window.location.href = `/review/update`;
          });

        reviewDiv
          .querySelector(".delete-button")
          .addEventListener("click", function () {
            localStorage.setItem("reviewId", review.id);
            window.location.href = `/review/delete`;
          });

        reviewContainerDiv.appendChild(reviewDiv);
      });
    })
    .catch(function (error) {
      console.error("Failed to fetch reviews:", error);
      const reviewContainerDiv = document.querySelector("#review-container");
      reviewContainerDiv.innerHTML =
        "<p>Error loading reviews. Please try again later.</p>";
    });
}

document.addEventListener("DOMContentLoaded", function () {
  fetchUserReviews().catch(console.error);
});
