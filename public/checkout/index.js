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
      showMessage("success", "Order placed successfully! Redirecting…");
      // Brief success feedback, then redirect to a simple confirmation page or home
      setTimeout(() => {
        window.location.assign("/order/confirmation/index.html");
      }, 1200);
    } catch (err) {
      showMessage("error", err.message || "Failed to place order.");
    } finally {
      setLoading(placeBtn, false);
    }
  });
}

window.addEventListener("DOMContentLoaded", bootstrap);
