const orders = JSON.parse(localStorage.getItem('orders')) || [];
const user = JSON.parse(localStorage.getItem('loggedInUser'));
const ordersContainer = document.getElementById('ordersContainer');

function renderOrders() {
    ordersContainer.innerHTML = '';
    if (!user) {
        ordersContainer.innerHTML = '<p>Please log in to view your orders.</p>';
        return;
    }

    const userOrders = orders.filter(o => o.shipping.name === user.name || o.shipping.name === user.email);

    if (userOrders.length === 0) {
        ordersContainer.innerHTML = '<p>No orders placed yet.</p>';
        return;
    }

    userOrders.forEach(order => {
        const div = document.createElement('div');
        div.classList.add('order-card');
        let itemsHtml = order.items.map(i => `<li>${i.name} (${i.size}, ${i.color}) x ${i.qty} - ₱${(i.price*i.qty).toFixed(2)}</li>`).join('');
        div.innerHTML = `
            <h3>Order ID: ${order.id}</h3>
            <ul>${itemsHtml}</ul>
            <p><strong>Total:</strong> ₱${order.total.toFixed(2)}</p>
            <p><strong>Status:</strong> ${order.status}</p>
            <p><strong>Payment Method:</strong> ${order.shipping.payment}</p>
        `;
        ordersContainer.appendChild(div);
    });
}

function goBack() {
    window.location.href = "{{ url_for('user_dashboard') }}";
}

renderOrders();
