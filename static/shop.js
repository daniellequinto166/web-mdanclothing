// Grab all Add to Cart buttons
const addToCartButtons = document.querySelectorAll('.add-to-cart');

addToCartButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const item = btn.closest('.clothing-item');

    const productName = item.querySelector('p').textContent;
    const productPrice = parseFloat(item.querySelector('.price').textContent.replace('₱', ''));
    const selectedSize = item.querySelector('.size-select').value;
    const selectedColor = item.querySelector('.color-select').value;
    const productImage = item.querySelector('img').src;

    // Load existing cart from localStorage
    let cart = JSON.parse(localStorage.getItem('cart')) || [];

    // Check if item already exists with same size and color
    const existingItem = cart.find(
      (i) => i.name === productName && i.size === selectedSize && i.color === selectedColor
    );

    if (existingItem) {
      existingItem.quantity += 1;
    } else {
      cart.push({
        name: productName,
        price: productPrice,
        size: selectedSize,
        color: selectedColor,
        image: productImage,
        quantity: 1
      });
    }

    document.querySelectorAll('.add-to-cart').forEach(button => {
    button.addEventListener('click', (e) => {
        const item = e.target.closest('.clothing-item');
        const name = item.querySelector('p').textContent;
        const price = item.querySelector('.price').textContent;
        const size = item.querySelector('.size-select').value;
        const color = item.querySelector('.color-select').value;
        const quantity = item.querySelector('.quantity-input').value; // ✅ get quantity

        console.log(`Added ${quantity} x ${name} (${size}, ${color}) - ${price}`);
        alert(`${quantity} ${name}(s) added to cart!`);
    });
});


    localStorage.setItem('cart', JSON.stringify(cart));
    alert(`${productName} added to cart!`);

    // Optional: Redirect to cart page immediately
    // window.location.href = "cart.html";
  });
});
