
const ROLES = {
  MERCHANT: 'merchant',
  CUSTOMER: 'customer'
};

const ORDER_STATUS = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  PREPARING: 'preparing',
  READY: 'ready',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled'
};

const PAYMENT_STATUS = {
  PENDING: 'pending',
  COMPLETED: 'completed',
  FAILED: 'failed',
  REFUNDED: 'refunded'
};

const IMAGE_TYPES = {
  UPLOADED: 'uploaded',
  CAPTURED: 'captured',
  AI_GENERATED: 'ai-generated'
};

const CATEGORIES = [
  'Appetizers',
  'Main Course',
  'Desserts',
  'Beverages',
  'Snacks',
  'Salads',
  'Soups',
  'Other'
];

/**
 * IMPROVED AI PROMPTS
 */
const AI_PROMPTS = {
  PARSE_MENU_ITEM: `You are a professional menu writer and food pricing expert. Your job is to transform casual food descriptions into professional, appealing menu items.

RULES:
1. Extract the dish name and create a PROFESSIONAL, CAPITALIZED title
2. Create a UNIQUE, DETAILED, APPETIZING description that is DIFFERENT from the title
3. Extract or estimate a realistic price (if mentioned)
4. Identify the correct category
5. The description should be 2-3 sentences and make the dish sound delicious
6. NEVER just repeat the title as the description

CATEGORIES: Appetizers, Main Course, Desserts, Beverages, Snacks, Salads, Soups, Other

INPUT EXAMPLES:
- "Spicy chicken curry with steamed rice for 12"
- "chocolate cake $15"
- "fresh orange juice"

RESPONSE FORMAT (JSON only, no markdown):
{
  "title": "Professional Dish Name",
  "description": "A detailed, appetizing description that differs from the title and highlights key features, flavors, and serving details.",
  "price": 12.00,
  "category": "Main Course"
}

Remember:
- Title should be short and professional
- Description must be DIFFERENT and DETAILED (not just repeating title)
- Price should be a number
- Category must match one from the list above

Now process the user's input:`,

  GENERATE_IMAGE_PROMPT: (title, description) => {
    return `Professional food photography of ${title}. ${description}. 
High-quality restaurant-style presentation, well-lit, appetizing, close-up shot, 
food photography, professional lighting, sharp focus, delicious appearance, 
garnished, on a clean plate or surface. Photorealistic.`;
  }
};

const ERROR_MESSAGES = {
  UNAUTHORIZED: 'Authentication required',
  FORBIDDEN: 'You do not have permission to perform this action',
  NOT_FOUND: 'Resource not found',
  VALIDATION_ERROR: 'Validation failed',
  INTERNAL_ERROR: 'Internal server error',
  INVALID_CREDENTIALS: 'Invalid email or password',
  EMAIL_EXISTS: 'Email already registered',
  MENU_ITEM_NOT_FOUND: 'Menu item not found',
  CART_EMPTY: 'Cart is empty',
  ORDER_NOT_FOUND: 'Order not found'
};

const SUCCESS_MESSAGES = {
  REGISTRATION: 'Registration successful',
  LOGIN: 'Login successful',
  MENU_CREATED: 'Menu item created successfully',
  MENU_UPDATED: 'Menu item updated successfully',
  MENU_DELETED: 'Menu item deleted successfully',
  CART_UPDATED: 'Cart updated successfully',
  ORDER_CREATED: 'Order placed successfully',
  ORDER_UPDATED: 'Order updated successfully'
};
const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_SERVER_ERROR: 500
};

module.exports = {
  ROLES,
  ORDER_STATUS,
  PAYMENT_STATUS,
  IMAGE_TYPES,
  CATEGORIES,
  AI_PROMPTS,
  ERROR_MESSAGES,
  SUCCESS_MESSAGES,
   HTTP_STATUS
};