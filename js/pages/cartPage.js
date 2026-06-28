import { getCart, removeFromCart, updateQuantity, getBillSummary, applyPromoCode, removePromoCode, clearCart } from '../cart.js';
import { showToast } from '../../app.js';

// Keep track of the active container for event listening re-renders
let activeContainer = null;

/**
 * Render the Cart Page.
 * @param {HTMLElement} container - The main container to render into.
 */
export async function renderCartPage(container) {
    activeContainer = container;
    const cart = getCart();
    
    if (cart.length === 0) {
        renderEmptyCart(container);
        return;
    }

    const summary = getBillSummary();

    // Render Cart Layout
    container.innerHTML = `
        <div class="cart-page-container">
            <h1 class="cart-title-main">Shopping Cart</h1>
            
            <div class="cart-layout-grid">
                <!-- Left: Cart Items -->
                <div class="cart-items-list" id="cart-items-list">
                    ${cart.map(item => `
                        <div class="cart-item-card" data-id="${item.id}">
                            <div class="cart-item-image-wrapper">
                                <img src="${item.thumbnail}" alt="${item.title}">
                            </div>
                            <div class="cart-item-details">
                                <span class="cart-item-category">${item.category}</span>
                                <h2 class="cart-item-title">${item.title}</h2>
                                <div class="cart-item-price-info">
                                    <span class="cart-item-price">$${item.price.toFixed(2)}</span>
                                    ${item.discountPercentage > 0 ? `
                                        <span class="cart-item-old-price">$${item.originalPrice.toFixed(2)}</span>
                                    ` : ''}
                                </div>
                            </div>
                            <div class="cart-item-actions">
                                <div class="cart-qty-selector">
                                    <button class="cart-qty-btn cart-minus" data-id="${item.id}" aria-label="Decrease quantity">
                                        <i class="fa-solid fa-minus"></i>
                                    </button>
                                    <input type="number" class="cart-qty-input" data-id="${item.id}" value="${item.quantity}" min="1" max="${item.stock}" aria-label="Item quantity">
                                    <button class="cart-qty-btn cart-plus" data-id="${item.id}" aria-label="Increase quantity">
                                        <i class="fa-solid fa-plus"></i>
                                    </button>
                                </div>
                                <button class="cart-remove-btn" data-id="${item.id}" aria-label="Remove item">
                                    <i class="fa-regular fa-trash-can"></i>
                                </button>
                            </div>
                        </div>
                    `).join('')}
                </div>

                <!-- Right: Bill Summary -->
                <div class="bill-summary-sticky">
                    <div class="summary-card">
                        <h2 class="summary-title">Bill Summary</h2>
                        
                        <div class="summary-row">
                            <span>Subtotal (Original)</span>
                            <span>$${summary.originalSubtotal.toFixed(2)}</span>
                        </div>
                        
                        ${summary.productSavings > 0 ? `
                            <div class="summary-row savings">
                                <span>Product Discounts</span>
                                <span>-$${summary.productSavings.toFixed(2)}</span>
                            </div>
                        ` : ''}

                        <div class="summary-row">
                            <span>Discounted Subtotal</span>
                            <span>$${summary.discountedSubtotal.toFixed(2)}</span>
                        </div>

                        <div class="summary-row">
                            <span>Shipping Fee</span>
                            <span>${summary.shippingFee === 0 ? 'FREE' : `$${summary.shippingFee.toFixed(2)}`}</span>
                        </div>

                        <div class="summary-row">
                            <span>Estimated Tax (8%)</span>
                            <span>$${summary.tax.toFixed(2)}</span>
                        </div>

                        <!-- Promo Code Section -->
                        <div class="promo-code-container">
                            <label for="promo-input" class="sort-label" style="display: block; margin-bottom: 0.25rem; font-weight: 600;">Promo Code</label>
                            ${summary.promoCode ? `
                                <div style="display: flex; align-items: center; justify-content: space-between; background-color: var(--accent-light); padding: 0.5rem 0.75rem; border-radius: 8px; border: 1px dashed var(--accent-primary); margin-top: 0.5rem;">
                                    <div>
                                        <span style="font-weight: 700; color: var(--accent-primary);">${summary.promoCode}</span>
                                        <span style="display: block; font-size: 0.75rem; color: var(--text-secondary);">${summary.promoDescription}</span>
                                    </div>
                                    <button id="remove-promo-btn" style="color: var(--accent-danger); font-size: 1.1rem; padding: 0.25rem;" aria-label="Remove promo code">
                                        <i class="fa-solid fa-circle-xmark"></i>
                                    </button>
                                </div>
                            ` : `
                                <form class="promo-form" id="promo-form">
                                    <input type="text" id="promo-input" class="promo-input" placeholder="e.g. WELCOME10" aria-label="Promo code">
                                    <button type="submit" class="promo-btn">Apply</button>
                                </form>
                                <div id="promo-status-msg" class="promo-status-msg"></div>
                            `}
                        </div>

                        ${summary.promoDiscount > 0 ? `
                            <div class="summary-row savings">
                                <span>Promo Discount (${summary.promoCode})</span>
                                <span>-$${summary.promoDiscount.toFixed(2)}</span>
                            </div>
                        ` : ''}

                        <div class="summary-row total">
                            <span>Total Amount</span>
                            <span>$${summary.total.toFixed(2)}</span>
                        </div>

                        <button class="checkout-btn" id="checkout-btn">
                            <i class="fa-solid fa-credit-card"></i> Proceed to Checkout
                        </button>
                        
                        <div class="checkout-security-badge">
                            <i class="fa-solid fa-lock"></i> Secure 256-bit SSL Checkout
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!-- Checkout Success Modal -->
        <div class="modal-overlay" id="checkout-modal">
            <div class="modal-card">
                <div class="modal-success-icon-wrapper">
                    <i class="fa-solid fa-check"></i>
                </div>
                <h2 class="modal-title">Order Placed!</h2>
                <p class="modal-desc">Thank you for your purchase. Your order has been successfully placed and is being processed.</p>
                <div class="modal-order-number" id="modal-order-number">Order #AUR-00000-0000</div>
                <button class="modal-close-btn" id="modal-close-btn">Continue Shopping</button>
            </div>
        </div>
    `;

    // ==========================================
    // EVENT LISTENERS & INTERACTIVITY
    // ==========================================
    
    // Quantity Selectors
    container.querySelectorAll('.cart-minus').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = parseInt(btn.getAttribute('data-id'));
            const item = cart.find(i => i.id === id);
            if (item && item.quantity > 1) {
                updateQuantity(id, item.quantity - 1);
            }
        });
    });

    container.querySelectorAll('.cart-plus').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = parseInt(btn.getAttribute('data-id'));
            const item = cart.find(i => i.id === id);
            if (item && item.quantity < item.stock) {
                updateQuantity(id, item.quantity + 1);
            }
        });
    });

    container.querySelectorAll('.cart-qty-input').forEach(input => {
        input.addEventListener('change', () => {
            const id = parseInt(input.getAttribute('data-id'));
            const item = cart.find(i => i.id === id);
            let val = parseInt(input.value);
            if (item) {
                if (isNaN(val) || val < 1) {
                    val = 1;
                } else if (val > item.stock) {
                    val = item.stock;
                }
                updateQuantity(id, val);
            }
        });
    });

    // Remove Item Button
    container.querySelectorAll('.cart-remove-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = parseInt(btn.getAttribute('data-id'));
            const item = cart.find(i => i.id === id);
            if (item) {
                removeFromCart(id);
                showToast(`Removed "${item.title}" from cart`, 'info');
            }
        });
    });

    // Promo Code Form
    const promoForm = document.getElementById('promo-form');
    if (promoForm) {
        promoForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const promoInput = document.getElementById('promo-input');
            const statusMsg = document.getElementById('promo-status-msg');
            const code = promoInput.value.trim();
            
            if (!code) return;

            const res = applyPromoCode(code);
            
            if (res.success) {
                showToast(res.message, 'success');
            } else {
                statusMsg.textContent = res.message;
                statusMsg.className = 'promo-status-msg error';
                statusMsg.style.display = 'block';
                showToast(res.message, 'error');
            }
        });
    }

    // Remove Promo Code Button
    const removePromoBtn = document.getElementById('remove-promo-btn');
    if (removePromoBtn) {
        removePromoBtn.addEventListener('click', () => {
            removePromoCode();
            showToast('Promo code removed', 'info');
        });
    }

    // Checkout Modal Flow
    const checkoutBtn = document.getElementById('checkout-btn');
    const modalOverlay = document.getElementById('checkout-modal');
    const modalCloseBtn = document.getElementById('modal-close-btn');
    const modalOrderNumber = document.getElementById('modal-order-number');

    if (checkoutBtn && modalOverlay && modalCloseBtn) {
        checkoutBtn.addEventListener('click', () => {
            // Generate random order number
            const randPart1 = Math.floor(10000 + Math.random() * 90000);
            const randPart2 = Math.floor(1000 + Math.random() * 9000);
            modalOrderNumber.textContent = `Order #AUR-${randPart1}-${randPart2}`;
            
            // Open modal
            modalOverlay.classList.add('open');
        });

        modalCloseBtn.addEventListener('click', () => {
            // Close modal
            modalOverlay.classList.remove('open');
            // Clear cart
            clearCart();
            // Redirect to home
            window.location.hash = '#/';
        });
    }
}

/**
 * Render empty cart state.
 * @param {HTMLElement} container 
 */
function renderEmptyCart(container) {
    container.innerHTML = `
        <div class="empty-state-container">
            <div class="empty-state-icon"><i class="fa-solid fa-cart-shopping"></i></div>
            <h2 class="empty-state-title">Your Cart is Empty</h2>
            <p class="empty-state-desc">You haven't added any products to your cart yet. Browse our shop to find premium deals.</p>
            <a href="#/" class="empty-state-btn"><i class="fa-solid fa-bag-shopping"></i> Start Shopping</a>
        </div>
    `;
}

// Listen to cart-updated event and re-render the cart page if it's currently active
window.addEventListener('cart-updated', () => {
    // If the cart page is currently rendered, re-render it to update prices and items
    if (activeContainer && window.location.hash.startsWith('#/cart')) {
        renderCartPage(activeContainer);
    }
});
