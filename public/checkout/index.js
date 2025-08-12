import { getPreview, placeOrder } from "../checkoutService.js";
import {
  renderCartItems,
  renderSummary,
  showMessage,
} from "../checkoutRenderer.js";

function setLoading(buttonEl, isLoading) {
  if (!buttonEl) return;
  buttonEl.disabled = isLoading;
  buttonEl.classList.toggle("opacity-50", isLoading);
}

async function bootstrap() {
  try {
    const data = await getPreview();
    renderCartItems(data.items || []);
    renderSummary(data.summary || {});
  } catch (err) {
    showMessage("error", err.message || "Failed to load checkout data.");
  }

  const placeBtn = document.getElementById("place-order-btn");
  placeBtn?.addEventListener("click", async () => {
    setLoading(placeBtn, true);
    try {
      await placeOrder();
      showMessage("success", "Order placed successfully!");
      window.location.assign("/order/confirmation");
    } catch (err) {
      showMessage("error", err.message || "Failed to place order.");
    } finally {
      setLoading(placeBtn, false);
    }
  });

  // Optional: discount application via backend
  const applyBtn = document.getElementById("apply-discount-btn");
  applyBtn?.addEventListener("click", async () => {
    // Example: call backend then refresh preview
    try {
      // await applyDiscount(code); // implement in service if needed
      const data = await getPreview();
      renderSummary(data.summary || {});
      showMessage("success", "Discount applied");
    } catch (err) {
      showMessage("error", err.message || "Invalid or expired code.");
    }
  });
}

window.addEventListener("DOMContentLoaded", bootstrap);
