// checkout.js

// Load cart from localStorage
let cart = JSON.parse(localStorage.getItem('cart')) || [];

// Display cart items
function displayCart() {
    const cartTable = document.getElementById('cartTable');
    const grandTotalSpan = document.getElementById('grandTotal');
    cartTable.innerHTML = "";
    let grandTotal = 0;

    cart.forEach((item, index) => {
        const total = item.price * item.quantity;
        grandTotal += total;

        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${item.name} (${item.size}, ${item.color})</td>
            <td>₱${item.price.toFixed(2)}</td>
            <td>${item.quantity}</td>
            <td>₱${total.toFixed(2)}</td>
        `;
        cartTable.appendChild(row);
    });

    grandTotalSpan.textContent = grandTotal.toFixed(2);
}

// Load user profile to pre-fill shipping info
async function loadUserProfile() {
    try {
        const response = await fetch('/api/user/profile');
        const data = await response.json();
        if (data.success && data.user) {
            document.getElementById('shipName').value = data.user.full_name || '';
            document.getElementById('shipEmail').value = data.user.email || '';
            document.getElementById('shipAddress').value = data.user.address || '';
            document.getElementById('shipContact').value = data.user.contact || '';
        }
    } catch (error) {
        console.error('Error loading profile:', error);
    }
}

// Place order function
document.getElementById('placeOrderBtn').addEventListener('click', async () => {
    const name = document.getElementById('shipName').value.trim();
    const email = document.getElementById('shipEmail').value.trim();
    const address = document.getElementById('shipAddress').value.trim();
    const contact = document.getElementById('shipContact').value.trim();
    const paymentMethod = document.getElementById('paymentMethod').value;
    const message = document.getElementById('checkoutMessage');

    if (!name || !email || !address || !contact) {
        message.textContent = "Please fill out all shipping fields!";
        message.style.color = "red";
        return;
    }

    if (cart.length === 0) {
        message.textContent = "Your cart is empty!";
        message.style.color = "red";
        return;
    }

    try {
        const orderData = {
            items: cart.map(item => ({
                name: item.name,
                price: item.price,
                quantity: item.quantity,
                size: item.size,
                color: item.color
            })),
            total: cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
            shipping: { name, email, address, contact },
            payment_method: paymentMethod
        };

        const response = await fetch('/api/orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(orderData)
        });

        const data = await response.json();

        if (data.success) {
            // Clear cart
            localStorage.removeItem('cart');
            cart = [];
            displayCart();

            message.textContent = "Order placed successfully! Redirecting to receipt...";
            message.style.color = "green";

            setTimeout(() => {
                window.location.href = `/receipt/${data.order.id}`;
            }, 1500);
        } else {
            message.textContent = data.message || "Error placing order!";
            message.style.color = "red";
        }
    } catch (error) {
        message.textContent = "Error: " + error.message;
        message.style.color = "red";
    }
});

// Initialize on page load
displayCart();
loadUserProfile();
