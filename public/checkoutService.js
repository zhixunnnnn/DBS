import { request } from "./apiClient.js";

export function getPreview() {
  return request("/checkout/preview", { method: "GET" });
}

export function placeOrder() {
  return request("/carts/checkout", { method: "POST" });
}
