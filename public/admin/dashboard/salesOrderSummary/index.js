
// you can modify the code to suit your needs
window.addEventListener('DOMContentLoaded', function () {
    const token = localStorage.getItem("token");
    const form = document.querySelector("#filter-form"); // more precise selector
    const table = document.querySelector("#sales-table tbody"); // target <tbody> for rows

    // Load table with default data (no filters)
    fetchSalesOrderSummary();

    // Handle form submit
    form.addEventListener("submit", function (event) {
        event.preventDefault(); // stop form from reloading the page

        const params = new URLSearchParams();

        const gender = form.p_gender.value;
        const productType = form.p_product_type.value;
        const minAge = form.p_min_age.value;
        const maxAge = form.p_max_age.value;
        const startDate = form.p_start_date.value;
        const endDate = form.p_end_date.value;
        const sortBy = form.p_sort_by.value;
        const sortOrder = form.p_sort_order.value;

        if (gender) params.append("gender", gender);
        if (productType) params.append("productType", productType);
        if (minAge) params.append("minAge", minAge);
        if (maxAge) params.append("maxAge", maxAge);
        if (startDate) params.append("startDate", startDate);
        if (endDate) params.append("endDate", endDate);
        if (sortBy) params.append("sortBy", sortBy);
        if (sortOrder) params.append("sortOrder", sortOrder);

        fetchSalesOrderSummary(params.toString());
    });

    function fetchSalesOrderSummary(queryParams = "") {
        table.innerHTML = ""; // clear old rows

        fetch(`/dashboard/salesOrderSummary?${queryParams}`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        })
        .then(response => response.json())
        .then(body => {
            if (body.error) throw new Error(body.error);
            const data = body.summary;

            if (!data || data.length === 0) {
                table.innerHTML = `<tr><td colspan="7">No results found</td></tr>`;
                return;
            }
            console.log(data)

            data.forEach(row => {
                const tr = document.createElement("tr");
                tr.innerHTML = `
                  <td>${row.username}</td>
<td>${row.gender}</td>
<td>${row.ageGroup}</td>
<td>${parseInt(row.totalOrders)}</td>
<td>${parseInt(row.totalQuantity)}</td>
<td>$${parseFloat(row.totalSpent).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
<td>${new Date(row.latestOrder).toLocaleString('en-SG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
})}</td>
                `;
                table.appendChild(tr);
            });
        })
        .catch(error => {
            console.error("Fetch error:", error);
            table.innerHTML = `<tr><td colspan="7">An error occurred while loading data.</td></tr>`;
        });
    }
});
