import { fetchProducts, fetchCategories } from '../api.js';
import { addToCart } from '../cart.js';
import { showToast } from '../../app.js';

// Cache for categories to avoid redundant API calls
let cachedCategories = null;

// Debounce timer for search
let searchDebounceTimer = null;

// Track loaded products for pagination
let loadedProducts = [];
let totalProductsAvailable = 0;
let currentSkip = 0;
const LIMIT = 20;

/**
 * Render the Listing Page.
 * @param {HTMLElement} container - The main container to render into.
 * @param {Object} params - Parameters from the router.
 * @param {string} params.category - Active category filter.
 * @param {string} params.search - Active search query.
 */
export async function renderListingPage(container, { category = '', search = '' } = {}) {
    // Parse any additional parameters from the hash (like sortBy and order)
    const hash = window.location.hash;
    const urlParams = new URLSearchParams(hash.includes('?') ? hash.split('?')[1] : '');
    const sortBy = urlParams.get('sortBy') || '';
    const order = urlParams.get('order') || 'asc';
    
    // Reset pagination if we are loading a new search/category/sort
    currentSkip = 0;
    loadedProducts = [];

    // Render page skeleton
    container.innerHTML = `
        <section class="hero-section">
            <span class="hero-tag">Summer Collection 2026</span>
            <h1 class="hero-title">Elevate Your Lifestyle With <span>AuraStore</span></h1>
            <p class="hero-desc">Discover curated premium products with exceptional quality, fast shipping, and up to 25% off on your first order.</p>
            
            <div class="search-container">
                <span class="search-icon"><i class="fa-solid fa-magnifying-glass"></i></span>
                <input type="text" id="search-input" class="search-input" placeholder="Search for products, brands, categories..." value="${search}">
                ${search ? `<button id="search-clear" class="search-clear-btn" aria-label="Clear search"><i class="fa-solid fa-xmark"></i></button>` : ''}
            </div>
        </section>

        <section class="filter-controls-bar">
            <div class="category-scroll-container" id="categories-container">
                <!-- Category pills skeleton -->
                <div class="category-pill active">All Products</div>
                <div class="category-pill">Loading...</div>
            </div>
            
            <div class="toolbar-bottom">
                <div class="results-count" id="results-count">Showing 0 products</div>
                <div class="sort-container">
                    <label for="sort-select" class="sort-label">Sort By:</label>
                    <select id="sort-select" class="sort-select" aria-label="Sort products">
                        <option value="" ${sortBy === '' ? 'selected' : ''}>Featured</option>
                        <option value="price-asc" ${sortBy === 'price' && order === 'asc' ? 'selected' : ''}>Price: Low to High</option>
                        <option value="price-desc" ${sortBy === 'price' && order === 'desc' ? 'selected' : ''}>Price: High to Low</option>
                        <option value="rating-desc" ${sortBy === 'rating' && order === 'desc' ? 'selected' : ''}>Customer Rating</option>
                        <option value="discount-desc" ${sortBy === 'discountPercentage' && order === 'desc' ? 'selected' : ''}>Biggest Discount</option>
                    </select>
                </div>
            </div>
        </section>

        <section class="products-grid" id="products-grid">
            <!-- Skeleton cards while loading -->
            ${Array(8).fill().map(() => `
                <div class="product-card skeleton-card">
                    <div class="skeleton-image"></div>
                    <div class="skeleton-content">
                        <div class="skeleton-text short"></div>
                        <div class="skeleton-text long"></div>
                        <div class="skeleton-text medium"></div>
                        <div class="skeleton-text price"></div>
                        <div class="skeleton-text button"></div>
                    </div>
                </div>
            `).join('')}
        </section>

        <div class="pagination-container" id="pagination-container">
            <!-- Load More button will be injected here if needed -->
        </div>
    `;

    // Initialize search and filter inputs
    const searchInput = document.getElementById('search-input');
    const searchClear = document.getElementById('search-clear');
    const sortSelect = document.getElementById('sort-select');
    const productsGrid = document.getElementById('products-grid');
    const resultsCount = document.getElementById('results-count');
    const paginationContainer = document.getElementById('pagination-container');

    // Focus search input and place cursor at the end if there was a search query
    if (search) {
        searchInput.focus();
        searchInput.setSelectionRange(search.length, search.length);
    }

    // Load and render categories
    loadCategories(category);

    // Load products
    await loadProductsData({ category, search, sortBy, order, productsGrid, resultsCount, paginationContainer });

    // ==========================================
    // EVENT LISTENERS
    // ==========================================
    
    // Search input with debounce
    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.trim();
        
        clearTimeout(searchDebounceTimer);
        searchDebounceTimer = setTimeout(() => {
            updateHashParams({ search: query, category: '' }); // Clear category on search
        }, 400);
    });

    // Clear search button
    if (searchClear) {
        searchClear.addEventListener('click', () => {
            updateHashParams({ search: '', category: '' });
        });
    }

    // Sort select change
    sortSelect.addEventListener('change', (e) => {
        const val = e.target.value;
        let sBy = '';
        let ord = 'asc';
        
        if (val) {
            const parts = val.split('-');
            sBy = parts[0];
            ord = parts[1];
            // Map UI sort value to DummyJSON fields
            if (sBy === 'discount') sBy = 'discountPercentage';
        }
        
        updateHashParams({ sortBy: sBy, order: ord });
    });
}

/**
 * Load categories and render pills.
 * @param {string} activeCategory 
 */
async function loadCategories(activeCategory) {
    const categoriesContainer = document.getElementById('categories-container');
    if (!categoriesContainer) return;

    try {
        if (!cachedCategories) {
            cachedCategories = await fetchCategories();
        }

        // Render category pills
        // DummyJSON returns a list of categories. Let's format them nicely.
        const categoriesHtml = [
            `<button class="category-pill ${!activeCategory || activeCategory === 'all' ? 'active' : ''}" data-category="all">All Products</button>`,
            ...cachedCategories.map(cat => {
                // Capitalize first letter and replace hyphens with spaces for display
                const displayName = cat.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
                return `<button class="category-pill ${activeCategory === cat ? 'active' : ''}" data-category="${cat}">${displayName}</button>`;
            })
        ].join('');

        categoriesContainer.innerHTML = categoriesHtml;

        // Add event listeners to pills
        categoriesContainer.querySelectorAll('.category-pill').forEach(pill => {
            pill.addEventListener('click', () => {
                const cat = pill.getAttribute('data-category');
                updateHashParams({ category: cat === 'all' ? '' : cat, search: '' }); // Clear search when selecting category
            });
        });
    } catch (error) {
        console.error('Failed to load categories:', error);
        categoriesContainer.innerHTML = `<span style="color: var(--accent-danger);">Failed to load categories</span>`;
    }
}

/**
 * Fetch and render products.
 */
async function loadProductsData({
    category,
    search,
    sortBy,
    order,
    productsGrid,
    resultsCount,
    paginationContainer,
    append = false
}) {
    try {
        const data = await fetchProducts({
            category,
            search,
            sortBy,
            order,
            limit: LIMIT,
            skip: currentSkip
        });

        const products = data.products;
        totalProductsAvailable = data.total;

        if (append) {
            loadedProducts = [...loadedProducts, ...products];
        } else {
            loadedProducts = products;
            productsGrid.innerHTML = '';
        }

        // If no products found
        if (loadedProducts.length === 0) {
            productsGrid.innerHTML = '';
            resultsCount.textContent = 'Showing 0 products';
            productsGrid.style.display = 'block'; // Make it full width for empty state
            productsGrid.innerHTML = `
                <div class="empty-state-container" style="margin: 2rem auto;">
                    <div class="empty-state-icon"><i class="fa-solid fa-magnifying-glass-minus"></i></div>
                    <h2 class="empty-state-title">No Products Found</h2>
                    <p class="empty-state-desc">We couldn't find any products matching your criteria. Try adjusting your search or filters.</p>
                    <button class="empty-state-btn" id="reset-filters-btn"><i class="fa-solid fa-rotate-left"></i> Reset Filters</button>
                </div>
            `;
            
            document.getElementById('reset-filters-btn')?.addEventListener('click', () => {
                updateHashParams({ category: '', search: '', sortBy: '', order: 'asc' });
            });
            
            paginationContainer.innerHTML = '';
            return;
        }

        productsGrid.style.display = 'grid'; // Reset grid display
        resultsCount.textContent = `Showing ${loadedProducts.length} of ${totalProductsAvailable} products`;

        // Render product cards
        const cardsHtml = products.map(product => {
            // Calculate rating stars
            const rating = Math.round(product.rating || 0);
            const starsHtml = Array(5).fill().map((_, i) => 
                `<i class="${i < rating ? 'fa-solid' : 'fa-regular'} fa-star"></i>`
            ).join('');

            // Calculate selling price after discount
            const discountPercent = product.discountPercentage || 0;
            const originalPrice = product.price;
            const sellingPrice = (originalPrice * (1 - discountPercent / 100)).toFixed(2);

            return `
                <article class="product-card" data-id="${product.id}">
                    ${discountPercent > 0 ? `<div class="discount-badge">-${Math.round(discountPercent)}%</div>` : ''}
                    <button class="wishlist-btn" aria-label="Add to wishlist" onclick="event.stopPropagation();"><i class="fa-regular fa-heart"></i></button>
                    <div class="card-image-wrapper">
                        <img src="${product.thumbnail || (product.images && product.images[0])}" alt="${product.title}" loading="lazy">
                    </div>
                    <div class="card-content">
                        <span class="card-category">${product.category}</span>
                        <h3 class="card-title">${product.title}</h3>
                        <div class="card-rating">
                            <span class="stars">${starsHtml}</span>
                            <span class="rating-number">(${product.rating?.toFixed(1) || '0.0'})</span>
                        </div>
                        <div class="card-price-row">
                            <span class="card-price">$${sellingPrice}</span>
                            ${discountPercent > 0 ? `<span class="card-old-price">$${originalPrice.toFixed(2)}</span>` : ''}
                        </div>
                        <button class="add-to-cart-btn" data-id="${product.id}" onclick="event.stopPropagation();">
                            <i class="fa-solid fa-cart-plus"></i> Add to Cart
                        </button>
                    </div>
                </article>
            `;
        }).join('');

        if (append) {
            // Create temporary container to parse HTML string
            const tempDiv = document.createElement('div');
            tempDiv.innerHTML = cardsHtml;
            while (tempDiv.firstChild) {
                productsGrid.appendChild(tempDiv.firstChild);
            }
        } else {
            productsGrid.innerHTML = cardsHtml;
        }

        // Add event listeners to cards for navigation
        productsGrid.querySelectorAll('.product-card').forEach(card => {
            card.addEventListener('click', () => {
                const id = card.getAttribute('data-id');
                window.location.hash = `#/product/${id}`;
            });
            
            // Add to cart button listener
            card.querySelector('.add-to-cart-btn').addEventListener('click', (e) => {
                const id = parseInt(e.target.getAttribute('data-id'));
                const product = products.find(p => p.id === id) || loadedProducts.find(p => p.id === id);
                if (product) {
                    addToCart(product, 1);
                    showToast(`Added "${product.title}" to cart!`, 'success');
                }
            });
        });

        // Render pagination "Load More" button
        if (loadedProducts.length < totalProductsAvailable) {
            paginationContainer.innerHTML = `
                <button class="load-more-btn" id="load-more-btn">
                    <i class="fa-solid fa-arrow-down-long"></i> Load More Products
                </button>
            `;
            
            document.getElementById('load-more-btn').addEventListener('click', async (e) => {
                // Disable button and show spinner
                const btn = e.currentTarget;
                btn.disabled = true;
                btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Loading...`;
                
                currentSkip += LIMIT;
                await loadProductsData({
                    category,
                    search,
                    sortBy,
                    order,
                    productsGrid,
                    resultsCount,
                    paginationContainer,
                    append: true
                });
            });
        } else {
            paginationContainer.innerHTML = '';
        }

    } catch (error) {
        console.error('Failed to load products:', error);
        if (!append) {
            productsGrid.innerHTML = `
                <div class="empty-state-container" style="margin: 2rem auto; border-color: var(--accent-danger);">
                    <div class="empty-state-icon" style="color: var(--accent-danger);"><i class="fa-solid fa-circle-xmark"></i></div>
                    <h2 class="empty-state-title">Failed to Load Products</h2>
                    <p class="empty-state-desc">There was a network error fetching the products. Please check your internet connection.</p>
                    <button class="empty-state-btn" onclick="window.location.reload()"><i class="fa-solid fa-rotate"></i> Retry</button>
                </div>
            `;
        } else {
            showToast('Failed to load more products. Please try again.', 'error');
            const btn = document.getElementById('load-more-btn');
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = `<i class="fa-solid fa-arrow-down-long"></i> Load More Products`;
            }
        }
    }
}

/**
 * Update the URL hash with new query parameters, preserving existing ones unless overridden.
 * @param {Object} newParams 
 */
function updateHashParams(newParams) {
    const hash = window.location.hash;
    const path = hash.includes('?') ? hash.split('?')[0] : hash;
    const existingParams = new URLSearchParams(hash.includes('?') ? hash.split('?')[1] : '');

    Object.entries(newParams).forEach(([key, val]) => {
        if (val === '') {
            existingParams.delete(key);
        } else {
            existingParams.set(key, val);
        }
    });

    const queryString = existingParams.toString();
    window.location.hash = queryString ? `${path}?${queryString}` : path;
}
