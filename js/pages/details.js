import { fetchProductById } from '../api.js';
import { addToCart } from '../cart.js';
import { showToast } from '../../app.js';

/**
 * Render the Product Details Page.
 * @param {HTMLElement} container - The main container to render into.
 * @param {string|number} productId - The ID of the product.
 */
export async function renderDetailsPage(container, productId) {
    try {
        // Fetch product details
        const product = await fetchProductById(productId);
        
        // Calculate selling price
        const discountPercent = product.discountPercentage || 0;
        const originalPrice = product.price;
        const sellingPrice = (originalPrice * (1 - discountPercent / 100)).toFixed(2);
        
        // Rating stars
        const rating = Math.round(product.rating || 0);
        const starsHtml = Array(5).fill().map((_, i) => 
            `<i class="${i < rating ? 'fa-solid' : 'fa-regular'} fa-star"></i>`
        ).join('');

        // Stock Status
        let stockClass = 'in-stock';
        let stockText = 'In Stock';
        const stock = product.stock || 0;
        
        if (stock === 0) {
            stockClass = 'out-of-stock';
            stockText = 'Out of Stock';
        } else if (stock <= 10) {
            stockClass = 'low-stock';
            stockText = `Only ${stock} Left in Stock!`;
        } else {
            stockText = `In Stock (${stock} available)`;
        }

        // Main Image (default to first image or thumbnail)
        const images = product.images || [];
        const mainImage = images[0] || product.thumbnail || '';

        // Render page HTML
        container.innerHTML = `
            <div class="details-page-container">
                <!-- Back navigation -->
                <div class="back-navigation">
                    <button class="back-btn" id="back-btn">
                        <i class="fa-solid fa-arrow-left"></i> Back to Shop
                    </button>
                </div>

                <!-- Product details grid -->
                <div class="product-details-grid">
                    <!-- Left: Gallery -->
                    <div class="gallery-container">
                        <div class="main-image-viewport" id="main-image-viewport">
                            <img src="${mainImage}" alt="${product.title}" id="detail-main-img">
                        </div>
                        ${images.length > 1 ? `
                            <div class="thumbnails-strip" id="thumbnails-strip">
                                ${images.map((img, index) => `
                                    <button class="thumbnail-btn ${index === 0 ? 'active' : ''}" data-src="${img}" aria-label="View product image ${index + 1}">
                                        <img src="${img}" alt="${product.title} thumbnail ${index + 1}">
                                    </button>
                                `).join('')}
                            </div>
                        ` : ''}
                    </div>

                    <!-- Right: Info & Purchase -->
                    <div class="info-container">
                        <div class="product-meta-row">
                            <span class="meta-category">${product.category}</span>
                            ${product.brand ? `
                                <span class="divider-dot"></span>
                                <span class="meta-brand">${product.brand}</span>
                            ` : ''}
                        </div>

                        <h1 class="product-title-detailed">${product.title}</h1>

                        <div class="product-rating-row">
                            <span class="stars-detailed">${starsHtml}</span>
                            <span class="rating-count-text">${product.rating?.toFixed(1) || '0.0'} (${product.reviews?.length || 0} reviews)</span>
                        </div>

                        <div class="price-box">
                            <div class="price-row-detailed">
                                <span class="price-detailed">$${sellingPrice}</span>
                                ${discountPercent > 0 ? `
                                    <span class="old-price-detailed">$${originalPrice.toFixed(2)}</span>
                                    <span class="discount-tag-detailed">Save ${Math.round(discountPercent)}%</span>
                                ` : ''}
                            </div>
                            <div class="stock-indicator ${stockClass}">
                                <span class="indicator-dot"></span>
                                <span>${stockText}</span>
                            </div>
                        </div>

                        <p class="product-desc" style="color: var(--text-secondary); margin-bottom: 2rem; font-size: 1.05rem;">
                            ${product.description}
                        </p>

                        <!-- Purchase actions -->
                        <div class="purchase-actions-row">
                            <div class="quantity-selector">
                                <button class="qty-btn" id="qty-minus" aria-label="Decrease quantity" ${stock === 0 ? 'disabled' : ''}>
                                    <i class="fa-solid fa-minus"></i>
                                </button>
                                <input type="number" id="qty-input" class="qty-input" value="1" min="1" max="${stock}" ${stock === 0 ? 'disabled' : ''} aria-label="Product quantity">
                                <button class="qty-btn" id="qty-plus" aria-label="Increase quantity" ${stock === 0 ? 'disabled' : ''}>
                                    <i class="fa-solid fa-plus"></i>
                                </button>
                            </div>
                            <button class="add-cart-btn-detailed" id="add-cart-btn" ${stock === 0 ? 'disabled' : ''}>
                                <i class="fa-solid fa-cart-arrow-down"></i> Add to Cart
                            </button>
                        </div>

                        <!-- Accordion details -->
                        <div class="details-accordion">
                            <div class="accordion-item open">
                                <button class="accordion-header">
                                    Product Specifications
                                    <span class="accordion-icon"><i class="fa-solid fa-chevron-down"></i></span>
                                </button>
                                <div class="accordion-content">
                                    <div class="accordion-content-inner">
                                        <table class="specs-table">
                                            ${product.sku ? `
                                                <tr>
                                                    <td class="specs-label">SKU</td>
                                                    <td class="specs-value">${product.sku}</td>
                                                </tr>
                                            ` : ''}
                                            ${product.weight ? `
                                                <tr>
                                                    <td class="specs-label">Weight</td>
                                                    <td class="specs-value">${product.weight}g</td>
                                                </tr>
                                            ` : ''}
                                            ${product.dimensions ? `
                                                <tr>
                                                    <td class="specs-label">Dimensions</td>
                                                    <td class="specs-value">${product.dimensions.width} x ${product.dimensions.height} x ${product.dimensions.depth} cm</td>
                                                </tr>
                                            ` : ''}
                                            ${product.warrantyInformation ? `
                                                <tr>
                                                    <td class="specs-label">Warranty</td>
                                                    <td class="specs-value">${product.warrantyInformation}</td>
                                                </tr>
                                            ` : ''}
                                        </table>
                                    </div>
                                </div>
                            </div>

                            <div class="accordion-item">
                                <button class="accordion-header">
                                    Shipping & Returns
                                    <span class="accordion-icon"><i class="fa-solid fa-chevron-down"></i></span>
                                </button>
                                <div class="accordion-content">
                                    <div class="accordion-content-inner">
                                        <table class="specs-table">
                                            ${product.shippingInformation ? `
                                                <tr>
                                                    <td class="specs-label">Shipping</td>
                                                    <td class="specs-value">${product.shippingInformation}</td>
                                                </tr>
                                            ` : ''}
                                            ${product.returnPolicy ? `
                                                <tr>
                                                    <td class="specs-label">Return Policy</td>
                                                    <td class="specs-value">${product.returnPolicy}</td>
                                                </tr>
                                            ` : ''}
                                        </table>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Reviews section -->
                ${product.reviews && product.reviews.length > 0 ? `
                    <div class="reviews-section">
                        <div class="reviews-header-row">
                            <h2 class="reviews-title">Customer Reviews</h2>
                        </div>
                        <div class="reviews-list">
                            ${product.reviews.map(rev => {
                                const revStars = Array(5).fill().map((_, i) => 
                                    `<i class="${i < rev.rating ? 'fa-solid' : 'fa-regular'} fa-star"></i>`
                               ).join('');
                               
                               // Format date nicely
                               const dateStr = new Date(rev.date).toLocaleDateString('en-US', {
                                   year: 'numeric',
                                   month: 'short',
                                   day: 'numeric'
                               });
                               
                               // Get first letter of reviewer name for avatar
                               const avatarLetter = (rev.reviewerName || 'U').charAt(0).toUpperCase();

                               return `
                                    <div class="review-card">
                                        <div class="review-header">
                                            <div class="reviewer-info">
                                                <div class="reviewer-avatar">${avatarLetter}</div>
                                                <div>
                                                    <div class="reviewer-name">${rev.reviewerName}</div>
                                                    <div class="reviewer-date">${dateStr}</div>
                                                </div>
                                            </div>
                                            <div class="review-rating">${revStars}</div>
                                        </div>
                                        <p class="review-comment">${rev.comment}</p>
                                    </div>
                               `;
                            }).join('')}
                        </div>
                    </div>
                ` : ''}
            </div>
        `;

        // ==========================================
        // EVENT INTERACTIVITY
        // ==========================================

        // Back Button
        document.getElementById('back-btn').addEventListener('click', () => {
            if (window.history.length > 1) {
                window.history.back();
            } else {
                window.location.hash = '#/';
            }
        });

        // Gallery Thumbnail Clicks
        const mainImg = document.getElementById('detail-main-img');
        const thumbnailsStrip = document.getElementById('thumbnails-strip');
        if (thumbnailsStrip) {
            thumbnailsStrip.querySelectorAll('.thumbnail-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    // Remove active class from all
                    thumbnailsStrip.querySelectorAll('.thumbnail-btn').forEach(b => b.classList.remove('active'));
                    // Add active to clicked
                    btn.classList.add('active');
                    // Update main image src
                    const newSrc = btn.getAttribute('data-src');
                    mainImg.src = newSrc;
                });
            });
        }

        // Quantity Selector Interactivity
        const qtyInput = document.getElementById('qty-input');
        const qtyMinus = document.getElementById('qty-minus');
        const qtyPlus = document.getElementById('qty-plus');

        if (qtyInput && qtyMinus && qtyPlus && stock > 0) {
            qtyMinus.addEventListener('click', () => {
                let val = parseInt(qtyInput.value) || 1;
                if (val > 1) {
                    qtyInput.value = val - 1;
                }
            });

            qtyPlus.addEventListener('click', () => {
                let val = parseInt(qtyInput.value) || 1;
                if (val < stock) {
                    qtyInput.value = val + 1;
                }
            });

            qtyInput.addEventListener('change', () => {
                let val = parseInt(qtyInput.value);
                if (isNaN(val) || val < 1) {
                    qtyInput.value = 1;
                } else if (val > stock) {
                    qtyInput.value = stock;
                }
            });
        }

        // Add to Cart Action
        const addCartBtn = document.getElementById('add-cart-btn');
        if (addCartBtn && stock > 0) {
            addCartBtn.addEventListener('click', () => {
                const qty = parseInt(qtyInput.value) || 1;
                addToCart(product, qty);
                showToast(`Added ${qty}x "${product.title}" to cart!`, 'success');
            });
        }

        // Accordion Toggling
        document.querySelectorAll('.accordion-item').forEach(item => {
            const header = item.querySelector('.accordion-header');
            header.addEventListener('click', () => {
                const isOpen = item.classList.contains('open');
                
                // Toggle current item
                if (isOpen) {
                    item.classList.remove('open');
                } else {
                    item.classList.add('open');
                }
            });
        });

    } catch (error) {
        console.error('Error rendering details page:', error);
        throw error;
    }
}
