

const { GoogleGenerativeAI } = require('@google/generative-ai');
const config = require('../config/environment');
const { AI_PROMPTS, CATEGORIES } = require('../config/constants');
const genAI = new GoogleGenerativeAI(config.gemini.apiKey);

/**
 * Parse Menu Item Text using Gemini AI (FREE)
 * @param {string} text - Natural language input from user
 * @returns {Promise<Object>} Parsed menu item data
 */
const parseMenuItemText = async (text) => {
  try {
    console.log('Gemini AI Parsing Input:', text);

    const model = genAI.getGenerativeModel({ 
      model: config.gemini.model,
      generationConfig: {
        temperature: 0.8,
        maxOutputTokens: 600,
      }
    });

    const prompt = `${AI_PROMPTS.PARSE_MENU_ITEM}

User input: ${text}`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const responseText = response.text().trim();
    
    console.log('Gemini Raw Response:', responseText);
    let parsedData;
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      parsedData = JSON.parse(jsonMatch[0]);
    } else {
      throw new Error('Failed to parse JSON from AI response');
    }
    if (!parsedData.title || !parsedData.description || !parsedData.price) {
      console.error('Missing required fields:', parsedData);
      throw new Error('AI failed to extract required fields');
    }
    if (parsedData.title.toLowerCase() === parsedData.description.toLowerCase()) {
      console.warn('⚠️ Title and description identical, enhancing...');
      parsedData.description = await enhanceDescription(parsedData.title);
    }
    if (!CATEGORIES.includes(parsedData.category)) {
      parsedData.category = 'Other';
    }

    console.log(' Gemini AI Parsing Success:', parsedData);

    return {
      success: true,
      message: 'AI parsing completed successfully',
      data: {
        title: parsedData.title,
        description: parsedData.description,
        price: parseFloat(parsedData.price),
        category: parsedData.category || 'Other',
        confidence: 0.95
      }
    };
  } catch (error) {
    console.error('Gemini AI parsing error:', error.message);
    
    // Fallback: Try to extract basic info manually
    return {
      success: true,
      message: 'AI parsing completed with fallback',
      data: extractBasicInfo(text)
    };
  }
};

/**
 * Generate AI Image for Menu Item
 * Using Hugging Face Stable Diffusion (FREE) or Pollinations.ai fallback
 * @param {string} title - Item title
 * @param {string} description - Item description
 * @returns {Promise<Object>} Generated image data
 */
const generateMenuImage = async (title, description) => {
  try {
    console.log('🖼️ Generating AI image for:', title);

    if (!config.huggingface.apiKey) {
      console.warn('HUGGINGFACE_API_KEY not found, using Pollinations.ai instead');
      
      // Fallback to Pollinations.ai (No API key needed)
      const prompt = encodeURIComponent(`Professional food photography: ${title}. ${description}. Restaurant quality, well-lit, appetizing`);
      const imageUrl = `https://image.pollinations.ai/prompt/${prompt}?width=1024&height=1024&nologo=true&enhance=true`;
      
      return {
        success: true,
        message: 'Image generated successfully (Pollinations.ai)',
        data: {
          url: imageUrl,
          prompt: `${title} - ${description}`
        }
      };
    }

    const response = await fetch(
      `https://api-inference.huggingface.co/models/${config.huggingface.model}`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${config.huggingface.apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          inputs: `Professional food photography: ${title}. ${description}. Restaurant quality, well-lit, appetizing, close-up, photorealistic, 4k, professional lighting`,
          parameters: {
            negative_prompt: 'blurry, low quality, distorted, ugly, amateur',
            num_inference_steps: 30
          }
        })
      }
    );

    if (!response.ok) {
      throw new Error(`Hugging Face API error: ${response.statusText}`);
    }

    const imageBlob = await response.blob();
    const buffer = await imageBlob.arrayBuffer();
    const base64 = Buffer.from(buffer).toString('base64');
    const imageUrl = `data:image/jpeg;base64,${base64}`;

    console.log(' AI Image Generated (Hugging Face)');

    return {
      success: true,
      message: 'Image generated successfully',
      data: {
        url: imageUrl,
        prompt: `${title} - ${description}`
      }
    };
  } catch (error) {
    console.error(' AI image generation error:', error.message);
    
    // Ultimate fallback - Pollinations.ai (no API key needed)
    try {
      const prompt = encodeURIComponent(`Professional food: ${title}`);
      const imageUrl = `https://image.pollinations.ai/prompt/${prompt}?width=1024&height=1024&nologo=true`;
      
      return {
        success: true,
        message: 'Image generated with fallback',
        data: {
          url: imageUrl,
          prompt: title
        }
      };
    } catch (fallbackError) {
      return {
        success: false,
        error: 'Image generation failed',
        message: error.message
      };
    }
  }
};

/**
 * Enhance Description using Gemini
 * @param {string} basicDescription - Basic description
 * @returns {Promise<string>} Enhanced description
 */
const enhanceDescription = async (basicDescription) => {
  try {
    console.log('Enhancing description with Gemini:', basicDescription);

    const model = genAI.getGenerativeModel({ 
      model: config.gemini.model,
      generationConfig: {
        temperature: 0.8,
        maxOutputTokens: 200,
      }
    });
    
    const prompt = `You are a professional food writer. Create a 2-3 sentence appetizing, detailed description for this dish: "${basicDescription}"

Requirements:
- Highlight flavors, ingredients, and presentation
- Be DIFFERENT from the title
- Make it sound delicious and appealing
- Include serving suggestions if appropriate
- Return ONLY the description text, no quotes or formatting

Description:`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const enhanced = response.text().trim().replace(/^["']|["']$/g, ''); // Remove quotes
    
    console.log('Enhanced description:', enhanced);
    return enhanced;
  } catch (error) {
    console.error(' Description enhancement error:', error.message);
    return `A delicious ${basicDescription.toLowerCase()} prepared with fresh, quality ingredients. Perfectly seasoned and served with care.`;
  }
};

/**
 * Fallback: Extract Basic Info Manually
 * @param {string} text - Input text
 * @returns {Object} Basic extracted info
 */
const extractBasicInfo = (text) => {
  console.log('⚠️ Using fallback extraction for:', text);


  const pricePatterns = [
    /\$(\d+(?:\.\d{2})?)/,                    // $12 or $12.50
    /(\d+(?:\.\d{2})?)\s*(?:dollars?|usd)/i,  // 12 dollars
    /for\s+(\d+)/i,                            // for 12
    /price\s*:?\s*(\d+)/i                      // price: 12
  ];

  let price = 0;
  for (const pattern of pricePatterns) {
    const match = text.match(pattern);
    if (match) {
      price = parseFloat(match[1]);
      break;
    }
  }

  // Capitalize first letter of each word for title
  const title = text
    .split(' ')
    .slice(0, 8) 
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')
    .replace(/\s+for\s+\d+/i, '') // Remove "for 12" from title
    .replace(/\$\d+(?:\.\d{2})?/, '') // Remove prices from title
    .trim();
  let description;
  if (text.length < 20) {
    description = `Delicious ${text.toLowerCase()} prepared with fresh ingredients and authentic flavors. A perfect choice for any meal.`;
  } else if (title.toLowerCase() === text.toLowerCase()) {
    description = `A carefully prepared ${text.toLowerCase()} made with quality ingredients. Served fresh and ready to enjoy.`;
  } else {
    description = text;
  }


  const category = guessCategory(text);

  return {
    title: title || text.substring(0, 50),
    description: description,
    price: price,
    category: category
  };
};

/**
 * Guess Category from Text
 * @param {string} text - Input text
 * @returns {string} Category
 */
const guessCategory = (text) => {
  const lowerText = text.toLowerCase();
  
  const categoryKeywords = {
    'Main Course': ['curry', 'rice', 'chicken', 'beef', 'fish', 'pasta', 'noodles', 'burger', 'pizza', 'steak', 'lamb', 'pork', 'seafood'],
    'Appetizers': ['starter', 'appetizer', 'wings', 'nachos', 'bruschetta', 'spring roll', 'samosa', 'pakora'],
    'Desserts': ['cake', 'ice cream', 'pie', 'dessert', 'sweet', 'chocolate', 'pudding', 'cookie', 'brownie'],
    'Beverages': ['juice', 'coffee', 'tea', 'smoothie', 'shake', 'drink', 'soda', 'water', 'latte', 'cappuccino'],
    'Snacks': ['snack', 'fries', 'chips', 'popcorn', 'nuts'],
    'Salads': ['salad', 'greens', 'lettuce', 'caesar'],
    'Soups': ['soup', 'broth', 'stew', 'bisque']
  };

  for (const [category, keywords] of Object.entries(categoryKeywords)) {
    if (keywords.some(keyword => lowerText.includes(keyword))) {
      return category;
    }
  }

  return 'Other';
};

module.exports = {
  parseMenuItemText,
  generateMenuImage,
  enhanceDescription
};