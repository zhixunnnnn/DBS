window.addEventListener("DOMContentLoaded", async function () {
  const token = localStorage.getItem("token");

  // Fetch and render all checkout data
  try {
    const [cart, summary] = await Promise.all([
      fetchCartItems(token),
      fetchCartSummary(token),
    ]);
    renderCartItems(cart.items);
    renderSummary(summary.summary);
  } catch (err) {
    alert("Failed to load checkout data.");
    console.error(err);
  }

  // Discount code logic (stub, you can implement backend logic)
  document
    .getElementById("apply-discount-btn")
    .addEventListener("click", function () {
      const code = document.getElementById("discount-code").value.trim();
      const discountSection = document.getElementById("discount-section");
      if (code.toLowerCase() === "save10") {
        discountSection.textContent = "Discount applied: 10% off!";
        // You would recalculate totals here if you have discount logic
      } else {
        discountSection.textContent = "Invalid or expired code.";
      }
    });

  // Place order logic
  document
    .getElementById("place-order-btn")
    .addEventListener("click", async function () {
      try {
        const res = await fetch("/carts/checkout", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        const body = await res.json();
        if (body.error) throw new Error(body.error);
        alert("Order placed successfully!");
        window.location.href = "/"; // Redirect to home or order summary
      } catch (err) {
        alert("Failed to place order.");
        console.error(err);
      }
    });
});

// Fetch cart items
async function fetchCartItems(token) {
  const res = await fetch("/carts/", {
    headers: { Authorization: `Bearer ${token}` },
  });
  return await res.json();
}

// Fetch cart summary (includes address, shipping, total, etc.)
async function fetchCartSummary(token) {
  const res = await fetch("/carts/summary", {
    headers: { Authorization: `Bearer ${token}` },
  });
  return await res.json();
}

// Render cart items in a card/list style
function renderCartItems(items) {
  const list = document.getElementById("cart-items-list");
  list.innerHTML = "";
  items.forEach((item) => {
    const div = document.createElement("div");
    div.className =
      "flex items-center gap-8 rounded-xl p-3 border border-gray-300";
    div.innerHTML = `
         <div class="flex-shrink-0 w-14 h-14 bg-white rounded-lg border border-gray-200 flex items-center justify-center">
           <img src="/images/product.png" alt="Product" class="w-10 h-10 object-contain" />
         </div>
         <div class="flex-1">
           <div class="font-medium text-gray-900">${
             item.productDescription
           }</div>
           <div class="text-xs text-gray-500">${item.country}</div>
           <div class="text-xs text-gray-400">Qty: ${item.quantity}</div>
         </div>
         <div class="font-semibold text-gray-900">$${(
           item.unitPrice * item.quantity
         ).toFixed(2)}</div>
       `;
    list.appendChild(div);
  });
}

// Render summary (subtotal, shipping, total)
function renderSummary(summary) {
  document.getElementById("subtotal-amount").textContent = `$${Number(
    summary.totalPrice || 0
  ).toFixed(2)}`;
  document.getElementById("shipping-amount").textContent = `$${Number(
    summary.shipping || 0
  ).toFixed(2)}`;
  document.getElementById("total-amount").textContent = `$${Number(
    summary.finalTotal || summary.totalPrice || 0
  ).toFixed(2)}`;
}
