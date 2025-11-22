document.addEventListener("DOMContentLoaded", () => {
  const cartContainer = document.getElementById("cartItems");
  let cart = JSON.parse(localStorage.getItem("cart")) || [];

  // Create a Grand Total element at the bottom
  const grandTotalContainer = document.createElement("div");
  grandTotalContainer.id = "grandTotal";
  grandTotalContainer.style.textAlign = "right";
  grandTotalContainer.style.fontWeight = "bold";
  grandTotalContainer.style.marginTop = "15px";
  grandTotalContainer.style.fontSize = "1.1rem";
  grandTotalContainer.style.color = "#ffd580"; // gold color
  cartContainer.parentNode.appendChild(grandTotalContainer);

  function updateGrandTotal() {
    const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    grandTotalContainer.textContent = `Grand Total: ₱${total.toFixed(2)}`;
  }

  function renderCart() {
    cartContainer.innerHTML = "";
    if (cart.length === 0) {
      cartContainer.innerHTML = "<p>Your cart is empty.</p>";
      grandTotalContainer.textContent = "";
      return;
    }

    cart.forEach((item, index) => {
      const cartItem = document.createElement("div");
      cartItem.classList.add("cart-item");

      cartItem.innerHTML = `
        <img src="${item.image}" alt="${item.name}" class="cart-image">
        <div class="cart-details">
          <h3>${item.name}</h3>
          <p>Price: ₱${item.price.toFixed(2)}</p>

          <label>Size:</label>
          <select class="edit-size">
            <option ${item.size === "Small" ? "selected" : ""}>Small</option>
            <option ${item.size === "Medium" ? "selected" : ""}>Medium</option>
            <option ${item.size === "XL" ? "selected" : ""}>XL</option>
            <option ${item.size === "XXL" ? "selected" : ""}>XXL</option>
          </select>

          <label>Color:</label>
          <select class="edit-color">
            <option ${item.color === "White" ? "selected" : ""}>White</option>
            <option ${item.color === "Black" ? "selected" : ""}>Black</option>
            <option ${item.color === "Red" ? "selected" : ""}>Red</option>
            <option ${item.color === "Blue" ? "selected" : ""}>Blue</option>
          </select>

          <label>Quantity:</label>
          <input type="number" class="edit-quantity" min="1" value="${item.quantity}">

          <p class="total">Subtotal: ₱${(item.price * item.quantity).toFixed(2)}</p>

          <button class="remove-btn">Remove</button>
        </div>
      `;

      // Live subtotal update
      const quantityInput = cartItem.querySelector(".edit-quantity");
      const subtotalP = cartItem.querySelector(".total");

      quantityInput.addEventListener("input", () => {
        let newQty = parseInt(quantityInput.value);
        if (isNaN(newQty) || newQty < 1) newQty = 1;
        quantityInput.value = newQty;

        cart[index].quantity = newQty;
        localStorage.setItem("cart", JSON.stringify(cart));

        subtotalP.textContent = `Subtotal: ₱${(item.price * newQty).toFixed(2)}`;
        updateGrandTotal();
      });

      // Remove item
      cartItem.querySelector(".remove-btn").addEventListener("click", () => {
        cart.splice(index, 1);
        localStorage.setItem("cart", JSON.stringify(cart));
        renderCart();
        updateGrandTotal();
      });

      cartContainer.appendChild(cartItem);
    });

    updateGrandTotal();
  }

  renderCart();

  // Checkout form
  const checkoutForm = document.getElementById("checkoutForm");
  checkoutForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (cart.length === 0) {
      alert("Your cart is empty. Please add items before placing an order.");
      return;
    }

    alert(`Order placed successfully! Grand Total: ₱${cart.reduce((sum, item) => sum + item.price * item.quantity, 0).toFixed(2)} 💛`);
    localStorage.removeItem("cart");
    checkoutForm.reset();
    renderCart();
  });
});
