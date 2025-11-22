// Load user profile and orders from database
async function loadDashboard() {
  try {
    // Load profile
    const profileResponse = await fetch('/api/user/profile');
    const profileData = await profileResponse.json();
    
    if (profileData.success) {
      const user = profileData.user;
      document.getElementById('userName').textContent = user.full_name;
      document.getElementById('profileName').textContent = user.full_name || 'Not set';
      document.getElementById('profileEmail').textContent = user.email || 'Not set';
      document.getElementById('profileContact').textContent = user.contact || 'Not set';
      document.getElementById('profileAddress').textContent = user.address || 'Not set';
    } else {
      // Not logged in, redirect to login
      window.location.href = '/login';
      return;
    }

    // Load orders
    const ordersResponse = await fetch('/api/user/orders');
    const ordersData = await ordersResponse.json();
    
    if (ordersData.success) {
      renderOrders(ordersData.orders);
      renderPayments(ordersData.orders);
    }
    
    // Update cart count
    updateCartCount();
  } catch (error) {
    console.error('Error loading dashboard:', error);
    window.location.href = '/login';
  }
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
      <td>${order.created_at}</td>
      <td>₱${order.total_amount.toFixed(2)}</td>
      <td><span style="padding: 5px 10px; border-radius: 5px; background: ${getStatusColor(order.status)}; color: white;">${order.status}</span></td>
      <td><a href="/receipt/${order.id}" target="_blank" style="color: #7d5212; text-decoration: underline;">View Receipt</a></td>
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

function renderPayments(orders) {
  const paymentsTable = document.getElementById('paymentsTable');
  paymentsTable.innerHTML = '';

  if (orders.length === 0) {
    paymentsTable.innerHTML = '<tr><td colspan="3">No payment history</td></tr>';
    return;
  }

  orders.forEach(order => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${order.created_at}</td>
      <td>₱${order.total_amount.toFixed(2)}</td>
      <td>${order.payment_method || 'N/A'}</td>
    `;
    paymentsTable.appendChild(tr);
  });
}

async function editProfile() {
  const name = prompt('Enter full name:', document.getElementById('profileName').textContent);
  const email = prompt('Enter email:', document.getElementById('profileEmail').textContent);
  const address = prompt('Enter address:', document.getElementById('profileAddress').textContent);
  const contact = prompt('Enter contact:', document.getElementById('profileContact').textContent);

  if (!name || !email) {
    alert('Name and email are required!');
    return;
  }

  try {
    const response = await fetch('/api/user/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ full_name: name, email, address, contact })
    });

    const data = await response.json();
    if (data.success) {
      alert('Profile updated successfully!');
      loadDashboard();
    } else {
      alert('Error updating profile: ' + data.message);
    }
  } catch (error) {
    alert('Error: ' + error.message);
  }
}

function changePassword() {
  alert('Password change feature coming soon!');
}

async function logout() {
  try {
    await fetch('/api/logout', { method: 'POST' });
    localStorage.removeItem('cart'); // Clear cart on logout
    window.location.href = '/login';
  } catch (error) {
    window.location.href = '/login';
  }
}

function updateCartCount() {
  let cart = JSON.parse(localStorage.getItem('cart')) || [];
  const cartCountEl = document.getElementById('cartCount');
  if (cartCountEl) {
    cartCountEl.textContent = cart.length;
  }
}

// Update cart count periodically
setInterval(updateCartCount, 1000);

// Load dashboard on page load
loadDashboard();
