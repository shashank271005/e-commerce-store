const BASE_URL = 'https://dummyjson.com/products';

/**
 * Fetch a list of products with optional filters, search, and sorting.
 * @param {Object} options - The query options.
 * @param {string} [options.category] - Filter by category.
 * @param {string} [options.search] - Search query.
 * @param {string} [options.sortBy] - Field to sort by (price, rating, title, discountPercentage).
 * @param {string} [options.order] - Sort order ('asc' or 'desc').
 * @param {number} [options.limit=20] - Number of items to return.
 * @param {number} [options.skip=0] - Number of items to skip.
 * @returns {Promise<{products: Array, total: number}>}
 */
export async function fetchProducts({
    category = '',
    search = '',
    sortBy = '',
    order = 'asc',
    limit = 20,
    skip = 0
} = {}) {
    try {
        let url = BASE_URL;
        
        // Construct the URL based on search or category (DummyJSON doesn't support combining them)
        if (search) {
            url = `${BASE_URL}/search?q=${encodeURIComponent(search)}`;
        } else if (category && category !== 'all') {
            url = `${BASE_URL}/category/${encodeURIComponent(category)}`;
        }
        
        // Append pagination
        const separator = url.includes('?') ? '&' : '?';
        url = `${url}${separator}limit=${limit}&skip=${skip}`;
        
        // Append sorting if supported by the endpoint
        // DummyJSON supports sortBy and order on products, search, and category endpoints
        if (sortBy) {
            url = `${url}&sortBy=${sortBy}&order=${order}`;
        }
        
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`API error: ${response.status} ${response.statusText}`);
        }
        
        const data = await response.json();
        return {
            products: data.products || [],
            total: data.total || 0
        };
    } catch (error) {
        console.error('Error in fetchProducts:', error);
        throw error;
    }
}

/**
 * Fetch a single product's details by ID.
 * @param {number|string} id - The product ID.
 * @returns {Promise<Object>} The product object.
 */
export async function fetchProductById(id) {
    try {
        const response = await fetch(`${BASE_URL}/${id}`);
        if (!response.ok) {
            throw new Error(`API error: ${response.status} ${response.statusText}`);
        }
        return await response.json();
    } catch (error) {
        console.error(`Error in fetchProductById(${id}):`, error);
        throw error;
    }
}

/**
 * Fetch the list of available product categories.
 * @returns {Promise<Array<string>>} List of category names.
 */
export async function fetchCategories() {
    try {
        const response = await fetch(`${BASE_URL}/category-list`);
        if (!response.ok) {
            throw new Error(`API error: ${response.status} ${response.statusText}`);
        }
        return await response.json();
    } catch (error) {
        console.error('Error in fetchCategories:', error);
        // Fallback categories in case API fails
        return ['beauty', 'fragrances', 'furniture', 'groceries'];
    }
}
