// you can modify the code to suit your needs
window.addEventListener("DOMContentLoaded", function () {
  const token = localStorage.getItem("token");

  const form = document.querySelector("form");
  const button = document.querySelector("button");
  const table = document.querySelector("table.summary-table");

  // Fetches the table so it displays on admin page on load
  fetchSalesOrderSummary();

  function fetchSalesOrderSummary(queryParams = "") {
    fetch(`/dashboard/salesOrderSummary?${queryParams}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then(function (response) {
        return response.json();
      })
      .then(function (body) {
        if (body.error) throw new Error(body.error);
        renderTable(body.summary || []);
      })
      .catch(function (error) {
        console.error(error);
        renderTable([]);
      });
  }

  function renderTable(summary) {
    table.innerHTML = "";

    if (!summary || summary.length === 0) {
      table.innerHTML = `<tr><td colspan="10" style="text-align:center;">No sale orders found.</td></tr>`;
      return;
    }

    const headers = Object.keys(summary[0]);
    const thead = document.createElement("thead");
    const headerRow = document.createElement("tr");
    headers.forEach(function (key) {
      const th = document.createElement("th");
      // Formats the database data response column names and
      // inserts spaces before capital letters for better readability.
      th.textContent = key
        .replace(/([a-z])([A-Z])/g, "$1 $2") // Adds a space before any uppercase letter that follows a lowercase letter
        .replace(/_/g, " ") // Replaces underscores with spaces
        .replace(/\b\w/g, (c) => c.toUpperCase()); // Capitalises the first letter of each word.
      th.style.letterSpacing = "0.03em";
      th.style.fontFamily =
        "'SF Pro Display', 'Courier New', Courier, monospace";
      headerRow.appendChild(th);
    });
    thead.appendChild(headerRow);
    table.appendChild(thead);

    const tbody = document.createElement("tbody");
    summary.forEach(function (row) {
      const tr = document.createElement("tr");
      headers.forEach(function (key) {
        const td = document.createElement("td");
        let value = row[key];
        if (
          // Checks if the value is a string that looks like a date
          // If it does it converts it to a JavaScript date object and formats it
          value &&
          typeof value === "string" &&
          value.match(/^\d{4}-\d{2}-\d{2}/)
        ) {
          value = new Date(value).toLocaleString();
        }
        // If the value is null or undefined, set it to an empty string
        td.textContent = value !== null && value !== undefined ? value : "";
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
  }

  function handleFormSubmission(event) {
    event.preventDefault();
    // Form data object with all form input values
    const formData = new FormData(form);
    const params = [];
    for (const [key, value] of formData.entries()) {
      // Only include the key-value pair if the value is not empty
      if (value !== "") {
        // Encode the key and value to ensure they are URL-safe
        params.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`);
      }
    }
    fetchSalesOrderSummary(params.join("&"));
  }

  const productTypeSelect = document.getElementById("productType");
  fetch("/products/types", {
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },
  })
    .then((res) => res.json())
    .then((data) => {
      // Remove all options except the first ("All")
      productTypeSelect.innerHTML = '<option value="">All</option>';
      data.productTypes.forEach(function (type) {
        const option = document.createElement("option");
        option.value = type;
        option.textContent = type.replace(/\b\w/g, (c) => c.toUpperCase());
        productTypeSelect.appendChild(option);
      });
    })
    .catch((err) => {
      console.error("Failed to load product types:", err);
    });

  button.addEventListener("click", handleFormSubmission);
});
