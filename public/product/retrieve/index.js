// you can modify the code to suit your needs

function fetchProduct(productId) {
  const token = localStorage.getItem("token");

  return fetch(`/products/${productId}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
    .then(function (response) {
      return response.json();
    })
    .then(function (body) {
      if (body.error) throw new Error(body.error);
      const product = body.product;
      const tbody = document.querySelector("#product-tbody");

      const row = document.createElement("tr");
      row.classList.add("product");
      const nameCell = document.createElement("td");
      const descriptionCell = document.createElement("td");
      const unitPriceCell = document.createElement("td");
      const countryCell = document.createElement("td");
      const productTypeCell = document.createElement("td");
      const imageUrlCell = document.createElement("td");
      const manufacturedOnCell = document.createElement("td");

      nameCell.textContent = product.name;
      descriptionCell.textContent = product.description;
      unitPriceCell.textContent = product.unitPrice;
      countryCell.textContent = product.country;
      productTypeCell.textContent = product.productType;
      imageUrlCell.innerHTML = `<img src="${product.imageUrl}" alt="Product Image">`;
      manufacturedOnCell.textContent = new Date(
        product.manufacturedOn
      ).toLocaleString();

      row.appendChild(nameCell);
      row.appendChild(descriptionCell);
      row.appendChild(unitPriceCell);
      row.appendChild(countryCell);
      row.appendChild(productTypeCell);
      row.appendChild(imageUrlCell);
      row.appendChild(manufacturedOnCell);
      tbody.appendChild(row);
    })
    .catch(function (error) {
      console.error(error);
    });
}

function renderComments(comments, parentId = null, level = 0) {
  // This function recursively renders comments and their replies
  // It takes an array of comments, a parent comment ID, and the current level of nesting
  // It returns a container element with the rendered comments
  const currentUserId = localStorage.getItem("memberId");
  const container = document.createElement("div");
  comments
    .filter((comment) => comment.parentCommentId === parentId)
    .forEach((comment) => {
      const commentDiv = document.createElement("div");
      commentDiv.classList.add("comment");
      commentDiv.style.marginLeft = level === 0 ? "0" : "14px";
      commentDiv.style.borderLeft = level === 0 ? "none" : "3px solid #e5e7eb";
      commentDiv.style.paddingLeft = level === 0 ? "0" : "16px";
      commentDiv.style.marginTop = "12px";
      commentDiv.style.marginBottom = "12px";
      commentDiv.innerHTML = `
        <div style="font-weight: 500; color: #222; margin-bottom: 2px;">
          ${comment.username}
          <span style="font-weight: 400; color: #888; font-size: 12px; margin-left: 8px;">
            ${
              comment.createdAt
                ? new Date(comment.createdAt).toLocaleString()
                : ""
            }
          </span>
        </div>
        <div style="color: #444; margin-bottom: 6px;">
          ${comment.commentText}
        </div>
        <div style="display: flex; gap: 8px; align-items: center;">
          <button class="reply-btn" data-id="${comment.id}"
            style="font-size: 12px; color: #2563eb; background: none; border: none; cursor: pointer; padding: 0 8px 0 0; margin-bottom: 4px; border-radius: 6px; transition: background 0.2s;">
            Reply
          </button>
          ${
            String(comment.memberId) === String(currentUserId)
              ? `<button class="delete-btn" data-id="${comment.id}"
                  style="font-size: 12px; color: #e11d48; background: none; border: none; cursor: pointer; padding: 0; margin-bottom: 4px; border-radius: 6px; transition: background 0.2s;">
                  Delete
                </button>`
              : ""
          }
        </div>
        <div class="reply-form" style="display:none; margin-top: 6px;">
          <textarea placeholder="Reply..." style="width: 100%; border-radius: 6px; border: 1px solid #e5e7eb; padding: 6px; margin-bottom: 4px; resize: none;"></textarea>
          <button class="submit-reply-btn" data-parent="${
            comment.id
          }" style="background: #2563eb; color: #fff; border: none; border-radius: 6px; padding: 4px 12px; font-size: 13px; cursor: pointer;">Submit</button>
        </div>
      `;
      // Recursively render replies
      const replies = renderComments(comments, comment.id, level + 1);
      commentDiv.appendChild(replies);
      container.appendChild(commentDiv);
    });
  return container;
}

// This function fetches comments for a specific review and renders them
// It takes a reviewId and a commentsContainer element to display the comments
// It uses the fetch API to retrieve comments from the server and then renders them using renderComments
// It also attaches event handlers for reply and delete buttons
// The commentsContainer is updated with the rendered comments
// If no comments are found, it displays a message indicating that
// no comments were found.
function fetchAndRenderComments(reviewId, commentsContainer) {
  const token = localStorage.getItem("token");
  fetch(`/comments/retrieve/${reviewId}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
    .then((res) => res.json())
    .then((body) => {
      if (body.error) throw new Error(body.error);
      commentsContainer.innerHTML = "";
      const rendered = renderComments(body.comments);
      commentsContainer.appendChild(rendered);
      attachCommentHandlers(rendered, reviewId); // Use the new container
    })
    .catch((error) => {
      commentsContainer.innerHTML = "<p>No comments found.</p>";
    });
}

// This function attaches event handlers to the comment container
// It listens for click events on the container and checks if the clicked element
// is a reply button, submit reply button, or delete button.
// If it's a reply button, it toggles the visibility of the reply form.
// If it's a submit reply button, it retrieves the comment text and creates a new comment.
// If it's a delete button, it confirms the deletion and calls the deleteComment function.
function attachCommentHandlers(container, reviewId) {
  // Remove any previous event listeners by cloning the node
  const newContainer = container.cloneNode(true);
  container.parentNode.replaceChild(newContainer, container);

  newContainer.addEventListener("click", function (e) {
    if (e.target.classList.contains("reply-btn")) {
      const replyForm =
        e.target.parentElement.parentElement.querySelector(".reply-form");
      replyForm.style.display =
        replyForm.style.display === "none" ? "block" : "none";
    }
    if (e.target.classList.contains("submit-reply-btn")) {
      const parentCommentId = e.target.dataset.parent;
      const commentText =
        e.target.parentElement.querySelector("textarea").value;
      createComment(reviewId, commentText, parentCommentId);
    }
    if (e.target.classList.contains("delete-btn")) {
      const commentId = e.target.dataset.id;
      if (
        confirm(
          "Are you sure you want to delete this comment and all its replies?"
        )
      ) {
        deleteComment(commentId, reviewId);
      }
    }
  });
}

// This function deletes a comment by its ID
// It sends a DELETE request to the server with the comment ID and the user's JWT token.
function deleteComment(commentId, reviewId) {
  const token = localStorage.getItem("token");
  fetch(`/comments/delete/${commentId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  })
    .then((res) => res.json())
    .then((result) => {
      if (result.error) {
        alert(result.error);
      } else {
        // Refresh comments for this review
        const commentsContainer = document.getElementById(
          `comments-container-${reviewId}`
        );
        fetchAndRenderComments(reviewId, commentsContainer);
      }
    });
}

// This function creates a new comment for a specific review
// It sends a POST request to the server with the review ID, comment text, and optional parent comment ID.
// If the request is successful, it refreshes the comments for that review.
function createComment(reviewId, commentText, parentCommentId = null) {
  const token = localStorage.getItem("token");
  fetch("/comments/create", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ reviewId, commentText, parentCommentId }),
  })
    .then((res) => res.json())
    .then((result) => {
      if (
        result.error ||
        (typeof result.message === "string" &&
          result.message.startsWith("Error:"))
      ) {
        alert(result.error || result.message);
      } else {
        // Refresh comments for this review only
        const commentsContainer = document.getElementById(
          `comments-container-${reviewId}`
        );
        fetchAndRenderComments(reviewId, commentsContainer);
      }
    });
}

// This function retrieves all reviews for the specific product by the productId.
// It sends a get request to /reviews?productId=<productId> with the user's JWT token.
// It parses through the response and iterates through each review.
// Fetches and displays all existing comments under the review.
function fetchProductReviews(productId) {
  const token = localStorage.getItem("token");
  let url = `/reviews?productId=${productId}`;

  return fetch(url, {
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
      const reviewsContainer = document.querySelector("#reviews-container");
      reviewsContainer.innerHTML = "";

      reviews.forEach(function (review) {
        const reviewDiv = document.createElement("div");
        reviewDiv.classList.add("review-row");
        let ratingStars = "";
        for (let i = 0; i < review.rating; i++) {
          ratingStars += "⭐";
        }

        reviewDiv.innerHTML += `            
          <h3>Member Username: ${review.username}</h3>
          <p>Rating: ${ratingStars}</p>
          <p>Review Text: ${review.reviewText}</p>
          <p>Last Updated: ${
            review.updatedAt ? new Date(review.updatedAt).toLocaleString() : ""
          } </p>
        `;

        // Add comment form
        const commentForm = document.createElement("form");
        commentForm.innerHTML = `
          <textarea 
            name="commentText" 
            placeholder="Add a comment..." 
            style="
              width: 100%; 
              height: 5rem;
              border-radius: calc(23px - 10px); 
              border: 1px solid #e5e7eb; 
              padding: 10px 12px; 
              margin-bottom: 8px;
              font-size: 15px; 
              background: #fafbfc; 
              color: #222; 
              resize: none;
              box-shadow: 0 1px 2px rgba(0,0,0,0.03);
              transition: border-color 0.2s;
            "
            onfocus="this.style.borderColor='#2563eb'"
            onblur="this.style.borderColor='#e5e7eb'"
            required
          ></textarea>
          <button 
            type="submit" 
            style="
              width: 100%;
              background: #2563eb; 
              color: #fff; 
              border: none;
              border-radius: calc(23px - 10px); 
              padding: 8px 10px; 
              font-size: 15px; 
              font-weight: 500; 
              cursor: pointer; 
              box-shadow: 0 1px 2px rgba(0,0,0,0.04);
              transition: background 0.2s;
            "
            onmouseover="this.style.background='#1d4ed8'"
            onmouseout="this.style.background='#2563eb'"
          >Send Comment</button>
        `;
        commentForm.style.marginTop = "12px";
        commentForm.style.marginBottom = "18px";
        commentForm.style.background = "#fff";
        commentForm.style.borderRadius = "23px";
        commentForm.style.boxShadow = "0 2px 8px rgba(0,0,0,0.03)";
        commentForm.style.padding = "10px";
        commentForm.style.border = "1px solid #f1f1f1";
        commentForm.style.fontFamily = "SF Pro Display";

        commentForm.addEventListener("submit", function (e) {
          e.preventDefault();
          const commentText = commentForm.querySelector("textarea").value;
          createComment(review.id, commentText);
          commentForm.reset();
        });

        // Comments container for this review
        const commentsContainer = document.createElement("div");
        commentsContainer.id = `comments-container-${review.id}`;
        fetchAndRenderComments(review.id, commentsContainer);

        reviewDiv.appendChild(commentForm);
        reviewDiv.appendChild(commentsContainer);
        reviewsContainer.appendChild(reviewDiv);
      });
    })
    .catch(function (error) {
      console.error(error);
    });
}

document.addEventListener("DOMContentLoaded", function () {
  const productId = localStorage.getItem("productId");

  fetchProduct(productId)
    .then(function (productData) {
      return fetchProductReviews(productId);
    })
    .then(function () {
      // Both fetchProduct and fetchProductReviews have been called
      console.log("Both fetchProduct and fetchProductReviews have been called");
    })
    .catch(function (error) {
      // Handle error
      console.error(error);
    });
});
