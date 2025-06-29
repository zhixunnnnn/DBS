// you can modify the code
// you will need to add code to handle the form submission

window.addEventListener("DOMContentLoaded", function () {
  const token = localStorage.getItem("token");

  fetch("/saleOrders", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
    .then(function (response) {
      return response.json();
    })
    .then(function (body) {
      if (body.error) throw new Error(body.error);
      const saleOrders = body.saleOrders;
      const tbody = document.querySelector("#product-tbody");
      saleOrders.forEach(function (saleOrder) {
        const row = document.createElement("tr");
        row.classList.add("product");
        const nameCell = document.createElement("td");
        const descriptionCell = document.createElement("td");
        const unitPriceCell = document.createElement("td");
        const quantityCell = document.createElement("td");
        const countryCell = document.createElement("td");
        const imageUrlCell = document.createElement("td");
        const orderId = document.createElement("td");
        const orderDatetimeCell = document.createElement("td");
        const statusCell = document.createElement("td");
        const createReviewCell = document.createElement("td");

        nameCell.textContent = saleOrder.name;
        descriptionCell.textContent = saleOrder.description;
        unitPriceCell.textContent = saleOrder.unitPrice;
        quantityCell.textContent = saleOrder.quantity;
        countryCell.textContent = saleOrder.country;
        imageUrlCell.innerHTML = `<img src="${saleOrder.imageUrl}" alt="Product Image">`;
        orderId.textContent = saleOrder.saleOrderId;
        orderDatetimeCell.textContent = new Date(
          saleOrder.orderDatetime
        ).toLocaleString();
        statusCell.textContent = saleOrder.status;
        const viewProductButton = document.createElement("button");
        viewProductButton.textContent = "Create Review";
        viewProductButton.addEventListener("click", function () {
          const reviewProductSpan =
            document.querySelector("#review-product-id");
          reviewProductSpan.innerHTML = saleOrder.name;
          const productIdInput = document.querySelector(
            "input[name='productId']"
          );
          // Log the saleOrder object for debugging
          console.log("Selected saleOrder:", saleOrder);
          // Try both possible keys
          productIdInput.value = saleOrder.productId || saleOrder.product_id;
          // Log what is being set
          console.log("Setting productId input to:", productIdInput.value);
        });
        createReviewCell.appendChild(viewProductButton);

        row.appendChild(nameCell);
        row.appendChild(descriptionCell);
        row.appendChild(imageUrlCell);
        row.appendChild(unitPriceCell);
        row.appendChild(quantityCell);
        row.appendChild(countryCell);
        row.appendChild(orderId);
        row.appendChild(orderDatetimeCell);
        row.appendChild(statusCell);
        row.appendChild(createReviewCell);
        tbody.appendChild(row);
      });
    })
    .catch(function (error) {
      console.error(error);
    });
});

console.log("Attaching submit event listener");
document.querySelector("form").addEventListener("submit", function (event) {
  console.log("Form submitted!");
  event.preventDefault(); // Stop the form from reloading the page

  const token = localStorage.getItem("token");

  const productId = document.querySelector("input[name='productId']").value;
  const rating = document.querySelector("#rating").value;
  const reviewText = document.querySelector("#reviewText").value;

  // Debugging: log the values
  console.log("Submitting review with:", { productId, rating, reviewText });

  // Validation
  if (!productId || !rating || !reviewText) {
    alert("Please fill in all fields and select a product to review.");
    return;
  }

  fetch("/reviews/create", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      productId: parseInt(productId, 10),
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
        document.querySelector("form").reset();
        document.querySelector("#review-product-id").textContent = "";
      }
    })
    .catch(function (error) {
      console.error("Error submitting review:", error);
      alert("Something went wrong submitting the review.");
    });
});
