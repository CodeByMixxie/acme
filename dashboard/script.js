// ---------- 1. Data (made-up sample products) ----------
const products = [
    { name: "Rose Glow Serum",       category: "Skincare", price: 899,  sold: 320, rating: 4.7, stock: 54 },
    { name: "Daily Gel Cleanser",    category: "Skincare", price: 449,  sold: 410, rating: 4.4, stock: 12 },
    { name: "Cloud Moisturiser",     category: "Skincare", price: 699,  sold: 275, rating: 4.5, stock: 0 },
    { name: "Velvet Matte Lipstick", category: "Makeup",   price: 599,  sold: 520, rating: 4.6, stock: 88 },
    { name: "Soft Focus Foundation", category: "Makeup",   price: 999,  sold: 190, rating: 4.2, stock: 17 },
    { name: "Lash Lift Mascara",     category: "Makeup",   price: 549,  sold: 365, rating: 4.3, stock: 41 },
    { name: "Silk Repair Shampoo",   category: "Haircare", price: 499,  sold: 298, rating: 4.1, stock: 63 },
    { name: "Argan Hair Oil",        category: "Haircare", price: 749,  sold: 154, rating: 4.8, stock: 8 },
    { name: "Curl Define Cream",     category: "Haircare", price: 649,  sold: 121, rating: 4.0, stock: 0 },
    { name: "Vanilla Body Mist",     category: "Body",     price: 399,  sold: 240, rating: 4.2, stock: 35 },
    { name: "Shea Body Butter",      category: "Body",     price: 799,  sold: 132, rating: 4.9, stock: 22 },
    { name: "Coffee Body Scrub",     category: "Body",     price: 525,  sold: 176, rating: 4.4, stock: 5 },
];

const LOW_STOCK_LIMIT = 20;

// ---------- 2. Elements ----------
const $ = (id) => document.getElementById(id);

const form = $("filters");
const searchInput = $("search");
const categorySelect = $("category");
const stockSelect = $("stock");
const sortSelect = $("sort");
const priceInput = $("price");

// ---------- 3. Helpers ----------
const money = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
});
const number = new Intl.NumberFormat("en-IN");

function getStockStatus(stock) {
    if (stock === 0) return { key: "out", label: "Out of stock" };
    if (stock < LOW_STOCK_LIMIT) return { key: "low", label: "Low stock" };
    return { key: "in", label: "In stock" };
}

// Creates an element and sets its text safely (no innerHTML)
function createElement(tag, text = "", className = "") {
    const element = document.createElement(tag);
    element.textContent = text;
    element.className = className;
    return element;
}

const sorters = {
    sold: (a, b) => b.sold - a.sold,
    name: (a, b) => a.name.localeCompare(b.name),
    priceLow: (a, b) => a.price - b.price,
    priceHigh: (a, b) => b.price - a.price,
};

// ---------- 4. Filtering ----------
function getFilteredProducts() {
    const query = searchInput.value.trim().toLowerCase();
    const category = categorySelect.value;
    const stock = stockSelect.value;
    const maxPrice = Number(priceInput.value);

    return products
        .filter((p) =>
            p.name.toLowerCase().includes(query) &&
            (category === "all" || p.category === category) &&
            (stock === "all" || getStockStatus(p.stock).key === stock) &&
            p.price <= maxPrice
        )
        .sort(sorters[sortSelect.value]);
}

// ---------- 5. Rendering ----------
function renderStats(list) {
    const sold = list.reduce((sum, p) => sum + p.sold, 0);
    const revenue = list.reduce((sum, p) => sum + p.price * p.sold, 0);
    const ratingTotal = list.reduce((sum, p) => sum + p.rating, 0);

    $("statCount").textContent = list.length;
    $("statSold").textContent = number.format(sold);
    $("statRevenue").textContent = money.format(revenue);
    $("statRating").textContent = list.length
        ? (ratingTotal / list.length).toFixed(1)
        : "–";
}

function renderChart(list) {
    // Add up units sold for each category, e.g. { Makeup: 1075 }
    const totals = {};
    list.forEach((p) => {
        totals[p.category] = (totals[p.category] || 0) + p.sold;
    });

    const highest = Math.max(...Object.values(totals));

    const bars = Object.entries(totals)
        .sort((a, b) => b[1] - a[1])
        .map(([category, sold]) => {
            const item = createElement("li");
            const track = createElement("div", "", "track");
            const bar = createElement("div", "", "bar");
            bar.style.width = `${(sold / highest) * 100}%`;
            track.append(bar);
            item.append(
                createElement("span", category),
                track,
                createElement("strong", number.format(sold))
            );
            return item;
        });

    $("chart").replaceChildren(...bars);
}

function renderTable(list) {
    const rows = list.map((p) => {
        const status = getStockStatus(p.stock);
        const row = createElement("tr");
        const stockCell = createElement("td");
        stockCell.append(
            createElement("span", `${status.label} (${p.stock})`, `badge ${status.key}`)
        );

        row.append(
            createElement("td", p.name),
            createElement("td", p.category),
            createElement("td", money.format(p.price)),
            createElement("td", number.format(p.sold)),
            createElement("td", p.rating.toFixed(1)),
            stockCell
        );
        return row;
    });

    $("rows").replaceChildren(...rows);
    $("empty").hidden = list.length > 0;
    $("resultCount").textContent = `Showing ${list.length} of ${products.length} products`;
}

function render() {
    const list = getFilteredProducts();
    $("priceValue").textContent = money.format(priceInput.value);
    renderStats(list);
    renderChart(list);
    renderTable(list);
}

// ---------- 6. Setup ----------
function init() {
    // Build the category dropdown from the data
    const categories = [...new Set(products.map((p) => p.category))].sort();
    categories.forEach((c) => categorySelect.add(new Option(c, c)));

    // Set the slider range from the data
    const prices = products.map((p) => p.price);
    priceInput.min = Math.min(...prices);
    priceInput.max = Math.max(...prices);
    priceInput.defaultValue = priceInput.max;

    // One listener handles typing, dropdowns and the slider
    form.addEventListener("input", render);
    form.addEventListener("submit", (event) => event.preventDefault());
    // "reset" fires before the values clear, so wait one tick
    form.addEventListener("reset", () => setTimeout(render));

    render();
}

init();
