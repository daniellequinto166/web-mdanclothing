// Check if admin is logged in and load dashboard
async function checkAdminAndLoad() {
  try {
    const response = await fetch('/api/user/profile');
    const data = await response.json();
    if (!data.success || data.user.role !== 'admin') {
      alert("Access denied! Admins only.");
      window.location.href = "/login";
      return false;
    }
    return true;
  } catch (error) {
    window.location.href = "/login";
    return false;
  }
}

// Load admin dashboard data
async function loadDashboard() {
  if (!await checkAdminAndLoad()) return;

  try {
    // Load stats
    const statsResponse = await fetch('/api/admin/stats');
    const statsData = await statsResponse.json();
    if (statsData.success) {
      document.getElementById('totalProducts').textContent = statsData.stats.total_products;
      document.getElementById('totalOrders').textContent = statsData.stats.total_orders;
      document.getElementById('totalCustomers').textContent = statsData.stats.total_customers;
      document.getElementById('outOfStock').textContent = statsData.stats.out_of_stock;
    }

    // Load users
    const usersResponse = await fetch('/api/admin/users');
    const usersData = await usersResponse.json();
    if (usersData.success) {
      renderUsers(usersData.users);
    }

    // Load orders
    const ordersResponse = await fetch('/api/admin/orders');
    const ordersData = await ordersResponse.json();
    if (ordersData.success) {
      renderOrders(ordersData.orders);
    }
  } catch (error) {
    console.error('Error loading dashboard:', error);
    alert('Error loading dashboard data');
  }
}

function renderUsers(users) {
  const usersTable = document.getElementById('usersTable');
  usersTable.innerHTML = '';

  if (users.length === 0) {
    usersTable.innerHTML = '<tr><td colspan="4">No users registered</td></tr>';
    return;
  }

  users.forEach((user) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${user.full_name}</td>
      <td>${user.email}</td>
      <td><span style="padding: 3px 8px; border-radius: 3px; background: ${user.role === 'admin' ? '#7d5212' : '#4caf50'}; color: white;">${user.role}</span></td>
      <td>
        <button onclick="disableUser(${user.id})" style="margin-right: 5px;">Disable</button>
        <button onclick="deleteUser(${user.id})" style="background: #f44336;">Delete</button>
      </td>
    `;
    usersTable.appendChild(tr);
  });
}

function renderOrders(orders) {
  const ordersTable = document.getElementById('ordersTable');
  ordersTable.innerHTML = '';

  if (orders.length === 0) {
    ordersTable.innerHTML = '<tr><td colspan="5">No orders yet</td></tr>';
    return;
  }

  orders.forEach(order => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>#${order.id}</td>
      <td>${order.customer_name} (${order.customer_email})</td>
      <td>₱${order.total_amount.toFixed(2)}</td>
      <td><span style="padding: 5px 10px; border-radius: 5px; background: ${getStatusColor(order.status)}; color: white;">${order.status}</span></td>
      <td>
        <select onchange="updateOrderStatus(${order.id}, this.value)" style="padding: 5px;">
          <option value="Pending" ${order.status === 'Pending' ? 'selected' : ''}>Pending</option>
          <option value="Processing" ${order.status === 'Processing' ? 'selected' : ''}>Processing</option>
          <option value="Shipped" ${order.status === 'Shipped' ? 'selected' : ''}>Shipped</option>
          <option value="Delivered" ${order.status === 'Delivered' ? 'selected' : ''}>Delivered</option>
          <option value="Cancelled" ${order.status === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
        </select>
      </td>
    `;
    ordersTable.appendChild(tr);
  });
}

function getStatusColor(status) {
  const colors = {
    'Pending': '#ff9800',
    'Processing': '#2196f3',
    'Shipped': '#9c27b0',
    'Delivered': '#4caf50',
    'Cancelled': '#f44336'
  };
  return colors[status] || '#757575';
}

async function updateOrderStatus(orderId, status) {
  try {
    const response = await fetch(`/api/admin/orders/${orderId}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });

    const data = await response.json();
    if (data.success) {
      alert('Order status updated successfully!');
      loadDashboard();
    } else {
      alert('Error updating order status: ' + data.message);
    }
  } catch (error) {
    alert('Error: ' + error.message);
  }
}

function disableUser(userId) {
  alert('Disable user feature - to be implemented');
}

function deleteUser(userId) {
  if (confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
    alert('Delete user feature - to be implemented');
  }
}

async function logout() {
  try {
    await fetch('/api/logout', { method: 'POST' });
    window.location.href = '/login';
  } catch (error) {
    window.location.href = '/login';
  }
}

// Load dashboard on page load
loadDashboard();
