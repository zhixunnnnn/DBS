window.addEventListener("DOMContentLoaded", function () {
  const token = localStorage.getItem("token");

  const checkoutButton = document.getElementById("checkout-button");
  checkoutButton.addEventListener("click", function () {
    window.location.href = "/checkout";
  });

  fetchCartItems(token).then(function () {
    return fetchCartSummary(token);
  });
});

function fetchCartItems(token) {
  return fetch("/carts/", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
    .then(function (response) {
      return response.json();
    })
    .then(function (body) {
      if (body.error) throw new Error(body.error);
      const cartItems = body.items;
      const tbody = document.querySelector("#cart-items-tbody");
      cartItems.forEach(function (cartItem) {
        const row = document.createElement("tr");
        row.classList.add("product");
        row.dataset.cartItemId = cartItem.id;
        const descriptionCell = document.createElement("td");
        const countryCell = document.createElement("td");
        const quantityCell = document.createElement("td");
        const unitPriceCell = document.createElement("td");
        const subTotalCell = document.createElement("td");
        const updateButtonCell = document.createElement("td");
        const deleteButtonCell = document.createElement("td");
        const updateButton = document.createElement("button");
        const deleteButton = document.createElement("button");

        descriptionCell.textContent = cartItem.productDescription;
        countryCell.textContent = cartItem.country;
        unitPriceCell.textContent = cartItem.unitPrice;
        updateButtonCell.appendChild(updateButton);
        deleteButtonCell.appendChild(deleteButton);

        // Make quantityCell an editable input field
        const quantityInput = document.createElement("input");
        quantityInput.type = "number";
        quantityInput.value = cartItem.quantity;
        quantityInput.addEventListener("input", function () {
          // Only allow numeric values
          this.value = this.value.replace(/[^0-9]/g, "");
        });
        quantityCell.appendChild(quantityInput);
        subTotalCell.textContent = cartItem.unitPrice * cartItem.quantity;

        updateButton.textContent = "Update";
        deleteButton.textContent = "Delete";

        // Add event listener to updateButton
        updateButton.addEventListener("click", function () {
          const updatedQuantity = quantityInput.value;
          const cartItemId = row.dataset.cartItemId;
          const updatedCartItem = {
            cartItemId: cartItemId,
            quantity: Number(updatedQuantity),
          };

          fetch("/carts/update", {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(updatedCartItem),
          })
            .then(function (response) {
              if (!response.ok) throw new Error("Failed to update cart item");
              return response.json();
            })
            .then(function (body) {
              alert("Cart item updated successfully.");
              location.reload();
            })
            .catch(function (error) {
              alert(error.message);
              location.reload();
            });
        });

        deleteButton.addEventListener("click", function () {
          const cartItemId = row.dataset.cartItemId;
          fetch("/carts/delete", {
            method: "DELETE",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ cartItemId }),
          })
            .then(function (response) {
              if (!response.ok) throw new Error("Failed to delete cart item");
              return response.json();
            })
            .then(function (body) {
              alert("Cart item deleted successfully.");
              location.reload();
            })
            .catch(function (error) {
              console.error(error);
            });
        });

        row.appendChild(descriptionCell);
        row.appendChild(countryCell);
        row.appendChild(subTotalCell);
        row.appendChild(unitPriceCell);
        row.appendChild(quantityCell);
        row.appendChild(updateButtonCell);
        row.appendChild(deleteButtonCell);

        tbody.appendChild(row);
      });
    })
    .catch(function (error) {
      console.error(error);
    });
}

function fetchCartSummary(token) {
  return fetch("/carts/summary", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
    .then(function (response) {
      return response.json();
    })
    .then(function (body) {
      if (body.error) throw new Error(body.error);
      const cartSummary = body.summary;
      const cartSummaryDiv = document.querySelector("#cart-summary");
      const cartSummaryLabel1 = document.createElement("label");
      cartSummaryLabel1.textContent = "Total Quantity: ";
      cartSummaryLabel1.classList.add("label");
      const cartSummaryValue1 = document.createElement("span");
      cartSummaryValue1.textContent = cartSummary.totalQuantity;
      cartSummaryValue1.classList.add("value");
      const cartSummaryLabel2 = document.createElement("label");
      cartSummaryLabel2.textContent = "Total Checkout Price: ";
      cartSummaryLabel2.classList.add("label");
      const cartSummaryValue2 = document.createElement("span");
      cartSummaryValue2.textContent = cartSummary.totalPrice;
      cartSummaryValue2.classList.add("value");

      cartSummaryDiv.appendChild(cartSummaryLabel1);
      cartSummaryDiv.appendChild(cartSummaryValue1);
      cartSummaryDiv.appendChild(document.createElement("br"));
      cartSummaryDiv.appendChild(cartSummaryLabel2);
      cartSummaryDiv.appendChild(cartSummaryValue2);
    })
    .catch(function (error) {
      console.error(error);
    });
}
