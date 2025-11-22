document.addEventListener("DOMContentLoaded", () => {
    const tabs = document.querySelectorAll(".tabs .tab");
    const categories = document.querySelectorAll(".category-container");

    function showCategory(category) {
        // Remove all actives
        tabs.forEach(tab => tab.classList.remove("active"));
        categories.forEach(cat => cat.classList.remove("active"));

        // Activate selected
        const selected = document.getElementById(category);
        if (selected) selected.classList.add("active");

        const activeTab = document.querySelector(`.tab[data-category="${category}"]`);
        if (activeTab) activeTab.classList.add("active");
    }

    tabs.forEach(tab => {
        tab.addEventListener("click", () => {
            const category = tab.getAttribute("data-category");
            showCategory(category);
        });
    });

    // Default load: WOMEN
    showCategory("women");
});
