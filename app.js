import { renderListingPage } from './js/pages/listing.js';
import { renderDetailsPage } from './js/pages/details.js';
import { renderCartPage } from './js/pages/cartPage.js';
import { getCartCount } from './js/cart.js';

// DOM Elements
const appContainer = document.getElementById('app');
const cartBadgeCount = document.getElementById('cart-badge-count');

const navShop = document.getElementById('nav-shop');
const navCart = document.getElementById('nav-cart');

// State
let currentRoute = null;

// ==========================================
// TOAST NOTIFICATION SYSTEM
// ==========================================
/**
 * Show a temporary toast notification.
 * @param {string} message - The message to display.
 * @param {'success'|'info'|'warning'|'error'} type - The type of toast.
 */
export function showToast(message, type = 'success') {
    const toastContainer = document.getElementById('toast-container');
    if (!toastContainer) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    // Choose icon based on type
    let icon = 'fa-circle-check';
    if (type === 'info') icon = 'fa-circle-info';
    if (type === 'warning') icon = 'fa-triangle-exclamation';
    if (type === 'error') icon = 'fa-circle-xmark';

    toast.innerHTML = `
        <span class="toast-icon"><i class="fa-solid ${icon}"></i></span>
        <span class="toast-msg">${message}</span>
    `;

    toastContainer.appendChild(toast);

    // Auto-remove toast after animation completes (3 seconds total)
    setTimeout(() => {
        toast.remove();
    }, 3000);
}



// ==========================================
// CART BADGE UPDATER
// ==========================================
function updateHeaderCartBadge() {
    const count = getCartCount();
    if (count > 0) {
        cartBadgeCount.textContent = count;
        cartBadgeCount.style.display = 'flex';
    } else {
        cartBadgeCount.style.display = 'none';
    }
}

// Listen for custom cart update events
window.addEventListener('cart-updated', () => {
    updateHeaderCartBadge();
});

// ==========================================
// ROUTER & NAVIGATION
// ==========================================
function updateActiveNavLink(hash) {
    // Reset active classes
    navShop.classList.remove('active');
    navCart.classList.remove('active');

    if (hash.startsWith('#/cart')) {
        navCart.classList.add('active');
    } else if (hash === '' || hash === '#/' || hash.startsWith('#/?') || hash.startsWith('#/product')) {
        navShop.classList.add('active');
    }
}

/**
 * Client-side Hash Router
 */
async function router() {
    const hash = window.location.hash || '#/';
    currentRoute = hash;

    updateActiveNavLink(hash);

    // Show loading state while changing pages
    appContainer.innerHTML = `
        <div class="page-loading-shim">
            <div class="spinner"></div>
        </div>
    `;

    try {
        // Parse Hash Routes
        if (hash === '#/' || hash.startsWith('#/?')) {
            // Home / Listing Page (supporting query parameters for category/search)
            const urlParams = new URLSearchParams(hash.includes('?') ? hash.split('?')[1] : '');
            const category = urlParams.get('category') || '';
            const search = urlParams.get('search') || '';
            
            await renderListingPage(appContainer, { category, search });
        } 
        else if (hash.startsWith('#/product/')) {
            // Product Details Page
            // Extract the product ID from the hash (e.g. #/product/123 -> 123)
            const parts = hash.split('/');
            const productId = parts[2] ? parts[2].split('?')[0] : null;
            
            if (productId) {
                await renderDetailsPage(appContainer, productId);
            } else {
                throw new Error('Product ID not specified');
            }
        } 
        else if (hash.startsWith('#/cart')) {
            // Cart Page
            await renderCartPage(appContainer);
        } 
        else {
            // Page Not Found / Fallback
            render404Page(appContainer);
        }
    } catch (error) {
        console.error('Error rendering page:', error);
        renderErrorPage(appContainer, error.message);
    }
}

// Helper: Render 404 Page
function render404Page(container) {
    container.innerHTML = `
        <div class="empty-state-container">
            <div class="empty-state-icon"><i class="fa-solid fa-circle-exclamation"></i></div>
            <h2 class="empty-state-title">Page Not Found</h2>
            <p class="empty-state-desc">The page you are looking for does not exist or has been moved.</p>
            <a href="#/" class="empty-state-btn"><i class="fa-solid fa-house"></i> Back to Shop</a>
        </div>
    `;
}

// Helper: Render Error Page
function renderErrorPage(container, message) {
    container.innerHTML = `
        <div class="empty-state-container">
            <div class="empty-state-icon" style="color: var(--accent-danger);"><i class="fa-solid fa-circle-xmark"></i></div>
            <h2 class="empty-state-title">An Error Occurred</h2>
            <p class="empty-state-desc">${message || 'Failed to load content. Please try again later.'}</p>
            <button onclick="window.location.reload()" class="empty-state-btn"><i class="fa-solid fa-rotate"></i> Retry</button>
        </div>
    `;
}

// ==========================================
// INITIALIZATION
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    updateHeaderCartBadge();
    
    // Listen to hash changes for routing
    window.addEventListener('hashchange', router);
    
    // Run router on initial load
    router();
});
