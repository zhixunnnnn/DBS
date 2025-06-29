// you can modify the code
// you will need to add code to handle the form submission

window.addEventListener("DOMContentLoaded", function () {
  const token = localStorage.getItem("token");
  const reviewId = localStorage.getItem("reviewId");

  const form = document.querySelector("form"); // Only have 1 form in this HTML
  const reviewIdInput = form.querySelector("input[name=reviewId]");
  const ratingInput = form.querySelector("select[name=rating]");
  const reviewTextInput = form.querySelector("textarea[name=reviewText");

  reviewIdInput.value = reviewId;
  form.addEventListener("submit", function (event) {
    event.preventDefault();

    const rating = ratingInput.value;
    const reviewText = reviewTextInput.value;

    if (!reviewId || !rating || !reviewText) {
      alert("Please fill in all fields.");
      return;
    }

    fetch(`/reviews/update/${reviewId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        rating: parseInt(rating, 10),
        reviewText,
      }),
    })
      .then(function (response) {
        return response.json();
      })
      .then(function (result) {
        if (result.error) {
          alert(result.error);
        } else {
          alert(result.message);
          // Redirect to show all reviews after updating
          window.location.href = "/review/retrieve/all/";
        }
      })
      .catch(function (error) {
        console.error("Error updating review:", error);
        alert("Something went wrong updating the review.");
      });
  });
});
