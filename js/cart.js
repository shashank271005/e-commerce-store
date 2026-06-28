// Cart State Manager

const CART_KEY = 'aurastore_cart';
const PROMO_KEY = 'aurastore_promo';

// Valid promo codes
export const PROMO_CODES = {
    'WELCOME10': { type: 'percentage', value: 10, description: '10% off your total order' },
    'SUPER20': { type: 'percentage', value: 20, description: '20% off your total order' },
    'FLAT15': { type: 'flat', value: 15, minSpend: 80, description: '$15 off on orders above $80' }
};

/**
 * Get the current cart items.
 * @returns {Array<Object>}
 */
export function getCart() {
    try {
        const cartData = localStorage.getItem(CART_KEY);
        return cartData ? JSON.parse(cartData) : [];
    } catch (e) {
        console.error('Failed to parse cart from localStorage:', e);
        return [];
    }
}

/**
 * Save the cart items to localStorage and dispatch update event.
 * @param {Array<Object>} cart 
 */
function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    // Dispatch a custom event to notify other parts of the app
    window.dispatchEvent(new CustomEvent('cart-updated', { detail: { cart } }));
}

/**
 * Add an item to the cart.
 * @param {Object} product - The product object from the API.
 * @param {number} [quantity=1] - Quantity to add.
 */
export function addToCart(product, quantity = 1) {
    const cart = getCart();
    const existingIndex = cart.findIndex(item => item.id === product.id);

    if (existingIndex > -1) {
        cart[existingIndex].quantity += quantity;
    } else {
        // We store the necessary fields, including original price and discounted price
        // DummyJSON gives 'price' (which is the discounted price already, wait!)
        // Let's verify: DummyJSON's "price" is indeed the final price.
        // Wait, does DummyJSON's "price" represent the original price or the discounted price?
        // Actually, in DummyJSON:
        // - "price": the original price (e.g. 9.99)
        // - "discountPercentage": the discount (e.g. 7.17%)
        // The actual price is calculated as price * (1 - discountPercentage/100).
        // Let's store both the original price and calculate the discounted price.
        const originalPrice = product.price;
        const discountPercent = product.discountPercentage || 0;
        const discountedPrice = Number((originalPrice * (1 - discountPercent / 100)).toFixed(2));

        cart.push({
            id: product.id,
            title: product.title,
            category: product.category,
            thumbnail: product.thumbnail || (product.images && product.images[0]) || '',
            originalPrice: originalPrice,
            discountPercentage: discountPercent,
            price: discountedPrice, // This will be the selling price
            quantity: quantity,
            stock: product.stock || 99
        });
    }

    saveCart(cart);
}

/**
 * Remove an item from the cart.
 * @param {number} productId 
 */
export function removeFromCart(productId) {
    let cart = getCart();
    cart = cart.filter(item => item.id !== productId);
    saveCart(cart);
}

/**
 * Update the quantity of a cart item.
 * @param {number} productId 
 * @param {number} quantity 
 */
export function updateQuantity(productId, quantity) {
    const cart = getCart();
    const item = cart.find(item => item.id === productId);

    if (item) {
        item.quantity = Math.max(1, Math.min(quantity, item.stock));
        saveCart(cart);
    }
}

/**
 * Clear the entire cart and any applied promo codes.
 */
export function clearCart() {
    saveCart([]);
    removePromoCode();
}

/**
 * Get the total number of items in the cart.
 * @returns {number}
 */
export function getCartCount() {
    const cart = getCart();
    return cart.reduce((total, item) => total + item.quantity, 0);
}

/**
 * Get the applied promo code.
 * @returns {Object|null}
 */
export function getAppliedPromoCode() {
    const code = localStorage.getItem(PROMO_KEY);
    if (code && PROMO_CODES[code]) {
        return {
            code,
            ...PROMO_CODES[code]
        };
    }
    return null;
}

/**
 * Apply a promo code.
 * @param {string} code 
 * @returns {{success: boolean, message: string}}
 */
export function applyPromoCode(code) {
    const cleanCode = code.trim().toUpperCase();
    const promo = PROMO_CODES[cleanCode];
    
    if (!promo) {
        return { success: false, message: 'Invalid promo code' };
    }

    const summary = getBillSummary();
    if (promo.minSpend && summary.discountedSubtotal < promo.minSpend) {
        return { success: false, message: `Minimum spend of $${promo.minSpend} required` };
    }

    localStorage.setItem(PROMO_KEY, cleanCode);
    // Dispatch cart update to recalculate everything
    window.dispatchEvent(new CustomEvent('cart-updated', { detail: { cart: getCart() } }));
    return { success: true, message: `Promo code "${cleanCode}" applied successfully!` };
}

/**
 * Remove the applied promo code.
 */
export function removePromoCode() {
    localStorage.removeItem(PROMO_KEY);
    window.dispatchEvent(new CustomEvent('cart-updated', { detail: { cart: getCart() } }));
}

/**
 * Calculate the complete bill summary.
 * @returns {Object}
 */
export function getBillSummary() {
    const cart = getCart();
    
    // Calculate subtotals
    let originalSubtotal = 0;
    let discountedSubtotal = 0;

    cart.forEach(item => {
        originalSubtotal += item.originalPrice * item.quantity;
        discountedSubtotal += item.price * item.quantity;
    });

    originalSubtotal = Number(originalSubtotal.toFixed(2));
    discountedSubtotal = Number(discountedSubtotal.toFixed(2));
    
    // Total savings from product discounts
    const productSavings = Number((originalSubtotal - discountedSubtotal).toFixed(2));

    // Shipping fee: $5.99, free on orders over $50
    const shippingFee = discountedSubtotal > 50 || discountedSubtotal === 0 ? 0 : 5.99;

    // Estimated Tax: 8% of the discounted subtotal
    const tax = Number((discountedSubtotal * 0.08).toFixed(2));

    // Promo discount calculation
    let promoDiscount = 0;
    const promo = getAppliedPromoCode();
    
    if (promo) {
        if (promo.type === 'percentage') {
            promoDiscount = Number((discountedSubtotal * (promo.value / 100)).toFixed(2));
        } else if (promo.type === 'flat') {
            if (discountedSubtotal >= (promo.minSpend || 0)) {
                promoDiscount = promo.value;
            } else {
                // Remove promo code if conditions are no longer met
                removePromoCode();
            }
        }
    }

    // Final total
    const total = Number(Math.max(0, (discountedSubtotal + shippingFee + tax - promoDiscount)).toFixed(2));

    return {
        originalSubtotal,
        discountedSubtotal,
        productSavings,
        shippingFee,
        tax,
        promoDiscount,
        promoCode: promo ? promo.code : null,
        promoDescription: promo ? promo.description : null,
        total
    };
}
