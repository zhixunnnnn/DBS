const currency = new Intl.NumberFormat(undefined, {
  style: "currency",
  currency: "USD",
});

export function renderCartItems(items) {
  const list = document.getElementById("cart-items-list");
  if (!list) return;
  list.textContent = "";
  for (const item of items) {
    const root = document.createElement("div");
    root.className =
      "flex items-center gap-8 rounded-xl p-3 border border-gray-300";

    const imgWrap = document.createElement("div");
    imgWrap.className =
      "flex-shrink-0 w-14 h-14 bg-white rounded-lg border border-gray-200 flex items-center justify-center";
    const img = document.createElement("img");
    img.src = item.imageUrl || "/images/product.png";
    img.alt = "Product";
    img.className = "w-10 h-10 object-contain";
    imgWrap.appendChild(img);

    const info = document.createElement("div");
    info.className = "flex-1 min-w-0";

    const name = document.createElement("div");
    name.className =
      "font-medium text-gray-900 overflow-hidden text-ellipsis whitespace-nowrap max-w-xs";
    name.textContent = String(item.name || "");

    const country = document.createElement("div");
    country.className = "text-xs text-gray-500";
    country.textContent = String(item.country || "");

    const qty = document.createElement("div");
    qty.className = "text-xs text-gray-400";
    qty.textContent = `Qty: ${Number(item.quantity)}`;

    info.append(name, country, qty);

    const priceWrap = document.createElement("div");
    priceWrap.className = "text-right";
    const priceTotal = document.createElement("div");
    priceTotal.className = "font-semibold text-gray-900";
    const total = Number(item.unitPrice) * Number(item.quantity);
    priceTotal.textContent = currency.format(isFinite(total) ? total : 0);
    priceWrap.appendChild(priceTotal);

    if (Number(item.quantity) > 1) {
      const eachEl = document.createElement("div");
      eachEl.className = "text-xs text-gray-500";
      const each = Number(item.unitPrice);
      eachEl.textContent = `${currency.format(isFinite(each) ? each : 0)} each`;
      priceWrap.appendChild(eachEl);
    }

    root.append(imgWrap, info, priceWrap);
    list.appendChild(root);
  }
}

export function renderSummary(summary) {
  const subtotalEl = document.getElementById("subtotal-amount");
  const discountEl = document.getElementById("discount-amount");
  const totalEl = document.getElementById("total-amount");
  if (subtotalEl)
    subtotalEl.textContent = currency.format(Number(summary.subtotal) || 0);
  if (totalEl)
    totalEl.textContent = currency.format(Number(summary.total) || 0);
  const disc = Number(summary.discountTotal) || 0;
  if (discountEl)
    discountEl.textContent = disc > 0 ? `-${currency.format(disc)}` : "—";

  const container = document.getElementById("discounts-applied-container");
  const list = document.getElementById("discounts-applied-list");
  if (!container || !list) return;
  list.textContent = "";
  const lines = Array.isArray(summary.breakdown) ? summary.breakdown : [];
  const discountLines = lines.filter((b) => Number(b.amount) > 0);
  container.classList.toggle("hidden", discountLines.length === 0);
  for (const b of discountLines) {
    const li = document.createElement("li");
    li.className = "flex justify-between";
    const label = document.createElement("span");
    label.textContent = b.label || "";
    const amount = document.createElement("span");
    amount.textContent = `-${currency.format(Number(b.amount) || 0)}`;
    amount.className = "text-green-600";
    li.append(label, amount);
    list.appendChild(li);
  }
}

export function showMessage(type, text) {
  const el = document.getElementById("checkout-message");
  if (!el) return;
  el.textContent = text;
  el.className = `text-sm ${
    type === "error" ? "text-red-600" : "text-green-600"
  }`;
}
