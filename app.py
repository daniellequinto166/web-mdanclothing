from flask import Flask, render_template, redirect, url_for, request, session, jsonify
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime

app = Flask(__name__)

# ==========================
#       SECRET KEY
# ==========================
app.secret_key = "mariedanielle_quinto"

# ==========================
#       DATABASE SETUP
# ==========================
app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///MDANClothing.db"
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

db = SQLAlchemy(app)

# ==========================
#       DATABASE MODELS
# ==========================
class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    full_name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(100), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    address = db.Column(db.String(255), nullable=True)
    contact = db.Column(db.String(20), nullable=True)
    role = db.Column(db.String(20), nullable=False, default="customer")
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    orders = db.relationship('Order', backref='user', lazy=True)

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

    def to_dict(self):
        return {
            'id': self.id,
            'full_name': self.full_name,
            'email': self.email,
            'address': self.address or '',
            'contact': self.contact or '',
            'role': self.role
        }


class Product(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    price = db.Column(db.Float, nullable=False)
    category = db.Column(db.String(50), nullable=False)
    image = db.Column(db.String(255), nullable=True)
    stock = db.Column(db.Integer, default=0)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    order_items = db.relationship('OrderItem', backref='product', lazy=True)

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'price': self.price,
            'category': self.category,
            'image': self.image,
            'stock': self.stock
        }


class Order(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    total_amount = db.Column(db.Float, nullable=False)
    status = db.Column(db.String(20), default="Pending")
    payment_method = db.Column(db.String(50), nullable=True)
    shipping_name = db.Column(db.String(100), nullable=False)
    shipping_email = db.Column(db.String(100), nullable=False)
    shipping_address = db.Column(db.String(255), nullable=False)
    shipping_contact = db.Column(db.String(20), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    items = db.relationship('OrderItem', backref='order', lazy=True, cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'total_amount': self.total_amount,
            'status': self.status,
            'payment_method': self.payment_method,
            'shipping_name': self.shipping_name,
            'shipping_email': self.shipping_email,
            'shipping_address': self.shipping_address,
            'shipping_contact': self.shipping_contact,
            'created_at': self.created_at.strftime('%Y-%m-%d %H:%M:%S'),
            'items': [item.to_dict() for item in self.items]
        }


class OrderItem(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    order_id = db.Column(db.Integer, db.ForeignKey('order.id'), nullable=False)
    product_id = db.Column(db.Integer, db.ForeignKey('product.id'), nullable=True)
    product_name = db.Column(db.String(100), nullable=False)
    price = db.Column(db.Float, nullable=False)
    quantity = db.Column(db.Integer, nullable=False)
    size = db.Column(db.String(20), nullable=True)
    color = db.Column(db.String(20), nullable=True)

    def to_dict(self):
        return {
            'id': self.id,
            'product_name': self.product_name,
            'price': self.price,
            'quantity': self.quantity,
            'size': self.size,
            'color': self.color,
            'subtotal': self.price * self.quantity
        }


# ==========================
#       API ROUTES
# ==========================

@app.route('/api/register', methods=['POST'])
def api_register():
    try:
        if not request.is_json:
            return jsonify({'success': False, 'message': 'Request must be JSON'}), 400
        
        data = request.json
        if not data:
            return jsonify({'success': False, 'message': 'No data provided'}), 400
        
        if not data.get('email') or not data.get('password') or not data.get('name'):
            return jsonify({'success': False, 'message': 'Missing required fields'}), 400
        
        # Limit admin registration to maximum 2 admins
        if data.get('role') == 'admin':
            admin_count = User.query.filter_by(role='admin').count()
            if admin_count >= 2:
                return jsonify({'success': False, 'message': 'Maximum 2 admin accounts allowed'}), 400
        
        if User.query.filter_by(email=data['email']).first():
            return jsonify({'success': False, 'message': 'Email already registered'}), 400
        
        user = User(
            full_name=data['name'],
            email=data['email'],
            address=data.get('address', ''),
            contact=data.get('contact', ''),
            role=data.get('role', 'customer')
        )
        user.set_password(data['password'])
        
        db.session.add(user)
        db.session.commit()
        
        session['user_id'] = user.id
        session['user_role'] = user.role
        
        return jsonify({'success': True, 'user': user.to_dict()})
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500


@app.route('/api/login', methods=['POST'])
def api_login():
    try:
        if not request.is_json:
            return jsonify({'success': False, 'message': 'Request must be JSON'}), 400
        
        data = request.json
        if not data:
            return jsonify({'success': False, 'message': 'No data provided'}), 400
        
        if not data.get('email') or not data.get('password'):
            return jsonify({'success': False, 'message': 'Email and password required'}), 400
        
        user = User.query.filter_by(email=data['email']).first()
        
        if not user or not user.check_password(data['password']):
            return jsonify({'success': False, 'message': 'Invalid credentials'}), 401
        
        if user.role != data.get('role', 'customer'):
            return jsonify({'success': False, 'message': 'Invalid role'}), 401
        
        session['user_id'] = user.id
        session['user_role'] = user.role
        
        return jsonify({'success': True, 'user': user.to_dict()})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500


@app.route('/api/logout', methods=['POST'])
def api_logout():
    session.clear()
    return jsonify({'success': True})


@app.route('/api/user/profile', methods=['GET'])
def api_get_profile():
    try:
        if 'user_id' not in session:
            return jsonify({'success': False, 'message': 'Not logged in'}), 401
        
        user = User.query.get(session['user_id'])
        if not user:
            return jsonify({'success': False, 'message': 'User not found'}), 404
        return jsonify({'success': True, 'user': user.to_dict()})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500


@app.route('/api/user/profile', methods=['PUT'])
def api_update_profile():
    try:
        if 'user_id' not in session:
            return jsonify({'success': False, 'message': 'Not logged in'}), 401
        
        if not request.is_json:
            return jsonify({'success': False, 'message': 'Request must be JSON'}), 400
        
        data = request.json
        user = User.query.get(session['user_id'])
        
        if not user:
            return jsonify({'success': False, 'message': 'User not found'}), 404
        
        user.full_name = data.get('full_name', user.full_name)
        user.email = data.get('email', user.email)
        user.address = data.get('address', user.address)
        user.contact = data.get('contact', user.contact)
        
        db.session.commit()
        return jsonify({'success': True, 'user': user.to_dict()})
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500


@app.route('/api/user/orders', methods=['GET'])
def api_user_orders():
    try:
        if 'user_id' not in session:
            return jsonify({'success': False, 'message': 'Not logged in'}), 401
        
        orders = Order.query.filter_by(user_id=session['user_id']).order_by(Order.created_at.desc()).all()
        return jsonify({'success': True, 'orders': [order.to_dict() for order in orders]})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500


@app.route('/api/orders', methods=['POST'])
def api_create_order():
    try:
        if 'user_id' not in session:
            return jsonify({'success': False, 'message': 'Not logged in'}), 401
        
        if not request.is_json:
            return jsonify({'success': False, 'message': 'Request must be JSON'}), 400
        
        data = request.json
        if not data:
            return jsonify({'success': False, 'message': 'No data provided'}), 400
        
        user = User.query.get(session['user_id'])
        
        if not user:
            return jsonify({'success': False, 'message': 'User not found'}), 404
        
        # Update user profile if shipping info provided
        if data.get('shipping'):
            if data['shipping'].get('address'):
                user.address = data['shipping']['address']
            if data['shipping'].get('contact'):
                user.contact = data['shipping']['contact']
            db.session.commit()
        
        if not data.get('shipping') or not data.get('items'):
            return jsonify({'success': False, 'message': 'Shipping info and items required'}), 400
        
        order = Order(
            user_id=user.id,
            total_amount=data['total'],
            payment_method=data.get('payment_method'),
            shipping_name=data['shipping']['name'],
            shipping_email=data['shipping']['email'],
            shipping_address=data['shipping']['address'],
            shipping_contact=data['shipping']['contact'],
            status='Pending'
        )
        
        db.session.add(order)
        db.session.flush()
        
        for item in data['items']:
            order_item = OrderItem(
                order_id=order.id,
                product_name=item['name'],
                price=item['price'],
                quantity=item['quantity'],
                size=item.get('size'),
                color=item.get('color')
            )
            db.session.add(order_item)
        
        db.session.commit()
        return jsonify({'success': True, 'order': order.to_dict()})
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500


@app.route('/api/orders/<int:order_id>/receipt', methods=['GET'])
def api_get_receipt(order_id):
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': 'Not logged in'}), 401
    
    order = Order.query.get_or_404(order_id)
    if order.user_id != session['user_id'] and session.get('user_role') != 'admin':
        return jsonify({'success': False, 'message': 'Unauthorized'}), 403
    
    return jsonify({'success': True, 'order': order.to_dict()})


@app.route('/api/admin/stats', methods=['GET'])
def api_admin_stats():
    if session.get('user_role') != 'admin':
        return jsonify({'success': False, 'message': 'Unauthorized'}), 403
    
    total_products = Product.query.count()
    total_orders = Order.query.count()
    total_customers = User.query.filter_by(role='customer').count()
    out_of_stock = Product.query.filter(Product.stock <= 0).count()
    
    return jsonify({
        'success': True,
        'stats': {
            'total_products': total_products,
            'total_orders': total_orders,
            'total_customers': total_customers,
            'out_of_stock': out_of_stock
        }
    })


@app.route('/api/admin/users', methods=['GET'])
def api_admin_users():
    if session.get('user_role') != 'admin':
        return jsonify({'success': False, 'message': 'Unauthorized'}), 403
    
    users = User.query.all()
    return jsonify({'success': True, 'users': [user.to_dict() for user in users]})


@app.route('/api/admin/orders', methods=['GET'])
def api_admin_orders():
    if session.get('user_role') != 'admin':
        return jsonify({'success': False, 'message': 'Unauthorized'}), 403
    
    orders = Order.query.order_by(Order.created_at.desc()).all()
    orders_data = []
    for order in orders:
        order_dict = order.to_dict()
        order_dict['customer_name'] = order.user.full_name if order.user else 'Unknown'
        order_dict['customer_email'] = order.user.email if order.user else 'Unknown'
        orders_data.append(order_dict)
    
    return jsonify({'success': True, 'orders': orders_data})


@app.route('/api/admin/orders/<int:order_id>/status', methods=['PUT'])
def api_update_order_status(order_id):
    if session.get('user_role') != 'admin':
        return jsonify({'success': False, 'message': 'Unauthorized'}), 403
    
    data = request.json
    order = Order.query.get_or_404(order_id)
    order.status = data['status']
    db.session.commit()
    
    return jsonify({'success': True, 'order': order.to_dict()})


# ==========================
#       ROUTES
# ==========================

@app.route('/')
def home():
    return render_template('home.html')

@app.route('/login')
def login():
    return render_template('login.html')

@app.route('/logout')
def logout():
    session.clear()
    return redirect(url_for('login'))

@app.route('/register')
def register():
    return render_template('register.html')

@app.route('/user_dashboard')
def user_dashboard():
    if 'user_id' not in session:
        return redirect(url_for('login'))
    return render_template('user_dashboard.html')

@app.route('/admin_dashboard')
def admin_dashboard():
    if session.get('user_role') != 'admin':
        return redirect(url_for('login'))
    return render_template('admin_dashboard.html')

@app.route('/cart')
def cart():
    return render_template('cart.html')

@app.route('/checkout')
def checkout():
    if 'user_id' not in session:
        return redirect(url_for('login'))
    return render_template('checkout.html')

@app.route('/receipt/<int:order_id>')
def receipt(order_id):
    if 'user_id' not in session:
        return redirect(url_for('login'))
    return render_template('receipt.html', order_id=order_id)

@app.route('/clothes')
def clothes():
    return render_template('clothes.html')

@app.route('/shop')
def shop():
    return render_template('shop.html')

@app.route('/about')
def about():
    return render_template('about.html')

@app.route('/contact')
def contact():
    return render_template('contact.html')


# ==========================
# RUN APP + CREATE DB
# ==========================
if __name__ == '__main__':
    with app.app_context():
        db.create_all()
        
        # Initialize default admin accounts (only if none exist)
        admin_count = User.query.filter_by(role='admin').count()
        if admin_count == 0:
            # Create first default admin
            admin1 = User(
                full_name="Admin User",
                email="admin@gmail.com",
                address="Admin Address",
                contact="1234567890",
                role="admin"
            )
            admin1.set_password("admin")
            db.session.add(admin1)
            
            # Create second default admin
            admin2 = User(
                full_name="Admin User 2",
                email="admin2@gmail.com",
                address="Admin Address 2",
                contact="0987654321",
                role="admin"
            )
            admin2.set_password("admin")
            db.session.add(admin2)
            db.session.commit()
            print("Default admin accounts created!")
        
        # Initialize some default products if needed
        if Product.query.count() == 0:
            products = [
                Product(name="Shirt", price=299.00, category="Women", stock=50),
                Product(name="Short", price=199.00, category="Women", stock=30),
                Product(name="Dress", price=599.00, category="Women", stock=25),
                Product(name="Blouse", price=349.00, category="Women", stock=40),
                Product(name="Shirt", price=280.00, category="Men", stock=45),
                Product(name="Pants", price=999.00, category="Men", stock=35),
                Product(name="Jacket", price=1299.00, category="Men", stock=20),
                Product(name="Hoodie", price=799.00, category="Men", stock=30),
            ]
            for p in products:
                db.session.add(p)
            db.session.commit()
            print("Default products created!")
    app.run(debug=True)
