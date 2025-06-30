
// you can modify the code to suit your needs
window.addEventListener('DOMContentLoaded', function () {
    const token = localStorage.getItem("token");
    const form = document.querySelector("#filter-form"); 
    const table = document.querySelector("#sales-table tbody"); 
    const chartCtx = document.getElementById('salesChart').getContext('2d');
    let currentChart = null;


   
    fetchSalesOrderSummary();

    // Handle form submit
    form.addEventListener("submit", function (event) {
        event.preventDefault(); 

        const params = new URLSearchParams();

        
        //collect filter values from the form
        const gender = form.p_gender.value;
        const productType = form.p_product_type.value;
        const minAge = form.p_min_age.value;
        const maxAge = form.p_max_age.value;
        const startDate = form.p_start_date.value;
        const endDate = form.p_end_date.value;
        const sortBy = form.p_sort_by.value;
        const sortOrder = form.p_sort_order.value;

        // adds the non-e,pty values as url query parameters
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
        table.innerHTML = ""; 

        fetch(`/dashboard/salesOrderSummary?${queryParams}`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        })
        .then(response => response.json())
        .then(body => {
            if (body.error) throw new Error(body.error);
            const data = body.summary;

           
            console.log(data)
            //Populare each row of the table with summary data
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
            table.innerHTML = `<tr><td colspan="7">No such record found</td></tr>` // show the message if the data is not found
        });
    }

    async function fetchChartData(type) {

        const chartEndpoints = {
            "categories": "/dashboard/popular-categories",
            "top-products": "/dashboard/top-selling-products?limit=10"
        };

        const response = await fetch(chartEndpoints[type], {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        if (!response.ok) throw new Error("Chart data fetch failed")
        return await response.json();
    }
    //Render a bar chart using chart.js based on the data and chart type
    function renderChart(data, type) {
        //Determine the labels and values for the chart
        const labels = data.map(row => type === "categories" ? row.category : row.productName)
        const values = data.map(row => parseInt(row.totalQuantity))



        if (currentChart) currentChart.destroy();

        currentChart = new Chart(chartCtx, {
            type: 'bar',
            data: {
                labels,
                datasets: [{
                    label: "Quantity Sold",
                    data: values,
                    backgroundColor: 'rgba(213, 86, 53)',
                    borderColor: 'rgba(0, 0, 0 )',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                indexAxis: type === "top-products" ? "y" : "x",// Horizontal bars for top-products
                scales: {
                    x: {
                        title: {
                            display: true,
                            text: type === "categories" ? "Category" : "Quantity"//adjust  x-axis label based on chart
                        },
                         beginAtZero: true 
                    },
                    y: {
                        title: {
                            display: true,
                            text: type==="top-products" ? "Product":"Quantity"//adjust y-axis label
                        },
                        
                    }
                }
            }
        });
    }
    //Retrievees dropdown selection changes to load the corresponding chart
    document.getElementById("chart-select").addEventListener("change", async function (e) {
        const type = e.target.value;
        try {
            const chartData = await fetchChartData(type)
            renderChart(chartData, type)
        } catch (err) {
            console.error("Chart fetch/render error:", err)
        }
    })

   //load the default chart on the page load
    (async function loadDefaultChart() {
        try {
            const defaultChartData = await fetchChartData("categories")
            renderChart(defaultChartData, "categories")
        } catch (err) {
            console.error("Default chart load failed:", err)
        }
    })()
   
})




