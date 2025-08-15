window.addEventListener("DOMContentLoaded", function () {
  const token = localStorage.getItem("token");
  const url = new URL(window.location.href);
  const productIdParam = url.searchParams.get("productId");
  const quantityParam = url.searchParams.get("quantity");

  const productIdInput = document.querySelector("input[name='productId']");
  const quantityInput = document.querySelector("input[name='quantity']");

  // Pre-fill from URL params, fallback to localStorage for backward compatibility
  const storedProductId = localStorage.getItem("cartProductId");
  productIdInput.value = productIdParam || storedProductId || "";
  quantityInput.value = quantityParam || "1";

  const form = document.querySelector("form");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    const productId = Number(productIdInput.value);
    const quantity = Number(quantityInput.value);
    if (!productId || !quantity) {
      alert("Please provide a valid productId and quantity");
      return;
    }
    fetch("/carts/create", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ productId, quantity }),
    })
      .then(function (response) {
        return response.json().then((data) => ({ ok: response.ok, data }));
      })
      .then(function (res) {
        if (!res.ok)
          throw new Error(
            res.data?.message || res.data?.error || "Failed to add to cart"
          );
        alert("Item added to cart");
        // Redirect to cart listing page
        window.location.href = "/cart/retrieve/all";
      })
      .catch(function (error) {
        alert("Error: " + error.message);
        console.error(error);
      });
  });
});
