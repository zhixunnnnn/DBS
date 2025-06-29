// you can modify the code
// you will need to add code to handle the form submission

window.addEventListener("DOMContentLoaded", function () {
  const token = localStorage.getItem("token");
  const reviewId = localStorage.getItem("reviewId");

  const form = document.querySelector("form"); // Only have 1 form in this HTML
  const reviewIdInput = form.querySelector("input[name=reviewId]");
  reviewIdInput.value = reviewId;

  form.addEventListener("submit", function (event) {
    event.preventDefault();

    if (!reviewIdInput.value) {
      alert("No review selected for deletion.");
      return;
    }

    fetch(`/reviews/delete/${reviewIdInput.value}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then(function (response) {
        return response.json();
      })
      .then(function (result) {
        if (result.error) {
          alert(result.error);
        } else {
          alert(result.message);
          // Optionally redirect or clear the form
          form.reset();
          localStorage.removeItem("reviewId");
          window.location.href = "/review/retrieve/all/";
        }
      })
      .catch(function (error) {
        console.error("Error deleting review:", error);
        alert("Something went wrong deleting the review.");
      });
  });
});
