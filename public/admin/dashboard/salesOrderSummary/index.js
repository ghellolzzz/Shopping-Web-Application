
function fetchAgeGroupSpending() {
    const token = localStorage.getItem("token");

    //collecting filter values from the form
    const gender = document.querySelector('input[name="gender"]:checked')?.value || ''
    const minTotalSpending = document.querySelector('#min-total-spending').value
    const minMemberSpending = document.querySelector('#min-member-spending').value
    const sortBy = document.querySelector('#age-sort-by').value
    const sortOrder = document.querySelector('#age-sort-order').value

    //adding the non-empty filter values as URL query parameters
    const params = new URLSearchParams()
    if (gender) params.append("gender", gender)
    if (minTotalSpending) params.append("minTotalSpending", minTotalSpending)
    if (minMemberSpending) params.append("minMemberTotalSpending", minMemberSpending)
    if (sortBy) params.append("sortBy", sortBy)
    if (sortOrder) params.append("sortOrder", sortOrder)

    fetch(`/dashboard/age-group-summary?${params.toString()}`, {
        headers: {
            Authorization: `Bearer ${token}`
        }
    })
    .then(response => response.json())
    .then(body => {
        if (body.error) throw new Error(body.error);
        const data = body
    

        const tableBody = document.querySelector("#age-group-table tbody")
        tableBody.innerHTML = ""

        if (data.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="3">No results found.</td></tr>`
            return
        }
        //populating the data
        data.forEach(row => {
            const tr = document.createElement("tr")
            tr.innerHTML = `
                <td>${row.ageGroup}</td>
                <td>${parseFloat(row.totalSpending)}</td>
                <td>${row.numMembers}</td>
            `;
            tableBody.appendChild(tr)
        });
    })
    .catch(error => {
        console.error("Error fetching age group spending:", error)
        document.querySelector("#age-group-table tbody").innerHTML = `<tr><td colspan="3">Error loading data.</td></tr>`
    });
}


window.addEventListener('DOMContentLoaded', function () {
    const token = localStorage.getItem("token")
    const chartCtx = document.getElementById('salesChart').getContext('2d')
    let currentChart = null

    
   
    fetchAgeGroupSpending()
   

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
        return await response.json()
    }

    //rendering the chart using chart.js
    function renderChart(data, type) {
        const labels = data.map(row => type === "categories" ? row.category : row.productName);
        const values = data.map(row => parseInt(row.totalQuantity))

        if (currentChart) currentChart.destroy()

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
                indexAxis: type === "top-products" ? "y" : "x",//horizontal bars for top-products while vertical bars is top categories
                scales: {
                    x: {
                        title: {
                            display: true,
                            text: type === "categories" ? "Category" : "Quantity"//adjust x-axis labels
                        },
                        beginAtZero: true 
                    },
                    y: {
                        title: {
                            display: true,
                            text: type === "top-products" ? "Product" : "Quantity"//adjust y-axis labels
                        }
                    }
                }
            }
        });
    }

    document.getElementById("chart-select").addEventListener("change", async function (e) {
        const type = e.target.value
        try {
            const chartData = await fetchChartData(type)
            renderChart(chartData, type);
        } catch (err) {
            console.error("Chart fetch/render error:", err)
        }
    });

    // Load default chart
    (async function loadDefaultChart() {
        try {
            const defaultChartData = await fetchChartData("categories");
            renderChart(defaultChartData, "categories");
        } catch (err) {
            console.error("Default chart load failed:", err)
        }
    })();

});



