import { GoogleGenAI, Modality, Type, ThinkingLevel } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;

export const getGeminiModel = () => {
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not set");
  }
  return new GoogleGenAI({ apiKey });
};

export interface TripPreferences {
  startingPoint: string;
  destination: string;
  travelDate: string;
  duration: number;
  budgetAmount: number;
  interests: string[];
  travelers: number;
  preferredTransport: 'flight' | 'train' | 'bus' | 'car' | 'bike';
  history?: string; // Stringified history for AI context
  isReplan?: boolean;
}

export interface TripPlanDay {
  day: number;
  theme: string;
  activities: {
    time: string;
    title: string;
    description: string;
    estimated_cost: string;
  }[];
}

export interface BudgetBreakdown {
  category: string;
  amount: string;
  percentage: number;
  type: 'booking' | 'expense';
}

export interface TransportOption {
  type: string; // e.g. Flight, Train, Bus, Car, Bike
  provider: string;
  duration: string;
  price: string;
  details: string;
  recommendation_reason: string;
  flight_number?: string;
  departure_time?: string;
  arrival_time?: string;
  baggage_allowance?: string;
  route_details?: string;
  fuel_cost?: string;
  extra_costs?: string; // tolls, maintenance, etc.
  booking_id?: string;
}

export interface HotelOption {
  name: string;
  rating: string;
  price_per_night: string;
  total_price: string;
  amenities: string[];
  recommendation_reason: string;
}

export interface TripPlanResponse {
  days: TripPlanDay[];
  budget_breakdown: BudgetBreakdown[];
  total_estimated_cost: string;
  total_estimated_value: number; // Numeric value for comparison
  transport_options: TransportOption[];
  hotel_options: HotelOption[];
  seasonal_info: {
    weather: string;
    weather_data: {
      day: string;
      temp: number;
      condition: string;
    }[];
    events: string[];
    packing_tips: string;
  };
}

export const planTrip = async (prefs: TripPreferences): Promise<TripPlanResponse> => {
  const ai = getGeminiModel();
  
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Today's date is ${new Date().toLocaleDateString()}. 
    ${prefs.history ? `User's Booking History: ${prefs.history}. Analyze this history to understand user preferences, typical spending, and preferred travel style.` : ''}
    Plan a ${prefs.duration}-day trip from ${prefs.startingPoint} to ${prefs.destination} starting on ${prefs.travelDate} for ${prefs.travelers} people with a total budget of ₹${prefs.budgetAmount} INR. 
    Interests: ${prefs.interests.join(", ")}.
    Preferred Mode of Transport: ${prefs.preferredTransport}.
    
    ${prefs.history ? `User's Booking History: ${prefs.history}.` : ''}
    
    ${prefs.isReplan ? `CRITICAL: This is a RE-PLANNING request because the previous plan exceeded the budget. You MUST optimize the trip to fit strictly within ₹${prefs.budgetAmount} INR. Suggest more affordable transport, budget hotels, and lower-cost activities.` : ''}
    
    As an autonomous travel agent, use REAL-TIME data to research and compare:
    1. The latest weather forecast for ${prefs.destination} around ${prefs.travelDate}. Provide a structured 'weather_data' array with daily high temperatures and conditions for the duration.
    2. Current seasonal events, festivals, or local happenings.
    3. Real-time transport availability and pricing.
    4. If the mode is 'car' or 'bike', research CURRENT petrol/diesel prices and toll rates.
    5. The best hotel options with current availability and pricing.
    6. A detailed daily trip plan and budget breakdown.
    
    CRITICAL BUDGET RULES:
    - Categorize every budget item as either 'booking' (pre-paid items like hotels, flights, trains) or 'expense' (on-trip items like food, local transport, entry fees).
    - Provide 'total_estimated_value' as a raw number in INR.
    - If the total exceeds ₹${prefs.budgetAmount}, do NOT stop; provide the best possible plan but flag the items that caused the overage.
    
    Response must be valid JSON.`,
    config: {
      tools: [{ googleSearch: {} }],
      responseMimeType: "application/json",
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          days: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                day: { type: Type.NUMBER },
                theme: { type: Type.STRING },
                activities: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      time: { type: Type.STRING },
                      title: { type: Type.STRING },
                      description: { type: Type.STRING },
                      estimated_cost: { type: Type.STRING }
                    },
                    required: ["time", "title", "description", "estimated_cost"]
                  }
                }
              },
              required: ["day", "theme", "activities"]
            }
          },
          budget_breakdown: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                category: { type: Type.STRING, description: "e.g. Accommodation, Food, Transport" },
                amount: { type: Type.STRING, description: "e.g. ₹15,000" },
                percentage: { type: Type.NUMBER, description: "0-100" },
                type: { type: Type.STRING, enum: ["booking", "expense"], description: "booking for pre-paid, expense for on-trip" }
              },
              required: ["category", "amount", "percentage", "type"]
            }
          },
          transport_options: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                type: { type: Type.STRING },
                provider: { type: Type.STRING },
                duration: { type: Type.STRING },
                price: { type: Type.STRING },
                details: { type: Type.STRING },
                recommendation_reason: { type: Type.STRING },
                flight_number: { type: Type.STRING, description: "Only for flights, e.g. AI-101" },
                departure_time: { type: Type.STRING, description: "e.g. 10:30 AM" },
                arrival_time: { type: Type.STRING, description: "e.g. 01:45 PM" },
                baggage_allowance: { type: Type.STRING, description: "e.g. 15kg check-in, 7kg cabin" },
                route_details: { type: Type.STRING, description: "Detailed route for car/bike trips" },
                fuel_cost: { type: Type.STRING, description: "Estimated fuel cost for car/bike" },
                extra_costs: { type: Type.STRING, description: "Tolls, maintenance, etc. for car/bike" }
              },
              required: ["type", "provider", "duration", "price", "details", "recommendation_reason"]
            }
          },
          hotel_options: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                rating: { type: Type.STRING },
                price_per_night: { type: Type.STRING },
                total_price: { type: Type.STRING },
                amenities: { type: Type.ARRAY, items: { type: Type.STRING } },
                recommendation_reason: { type: Type.STRING }
              },
              required: ["name", "rating", "price_per_night", "total_price", "amenities", "recommendation_reason"]
            }
          },
          seasonal_info: {
            type: Type.OBJECT,
            properties: {
              weather: { type: Type.STRING, description: "Weather forecast summary" },
              weather_data: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    day: { type: Type.STRING, description: "e.g. Day 1" },
                    temp: { type: Type.NUMBER, description: "High temperature in Celsius" },
                    condition: { type: Type.STRING, description: "e.g. Sunny, Cloudy, Rainy" }
                  },
                  required: ["day", "temp", "condition"]
                }
              },
              events: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Festivals or events during the stay" },
              packing_tips: { type: Type.STRING, description: "What to pack based on weather/events" }
            },
            required: ["weather", "weather_data", "events", "packing_tips"]
          },
          total_estimated_cost: { type: Type.STRING },
          total_estimated_value: { type: Type.NUMBER, description: "Total numeric cost in INR" }
        },
        required: ["days", "budget_breakdown", "transport_options", "hotel_options", "seasonal_info", "total_estimated_cost", "total_estimated_value"]
      }
    },
  });

  try {
    const text = response.text.trim();
    // Remove markdown code blocks if present
    const jsonStr = text.replace(/^```json\n?/, '').replace(/\n?```$/, '');
    return JSON.parse(jsonStr) as TripPlanResponse;
  } catch (e) {
    console.error("Failed to parse JSON response:", response.text);
    throw new Error("The AI returned an invalid response format. Please try again.");
  }
};

export const getMapRecommendations = async (destination: string, interest: string) => {
  const ai = getGeminiModel();
  
  // Maps grounding is only supported in Gemini 2.5 series models
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: `Find top-rated ${interest} in ${destination}. Provide names and why they are recommended.`,
    config: {
      tools: [{ googleMaps: {} }],
    },
  });

  return {
    text: response.text,
    grounding: response.candidates?.[0]?.groundingMetadata?.groundingChunks,
  };
};

export const generateDestinationImage = async (destination: string) => {
  const ai = getGeminiModel();
  
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-image",
    contents: `A stunning, high-quality travel photography shot of ${destination}, capturing its unique atmosphere and landmarks. Cinematic lighting, 8k resolution.`,
    config: {
      imageConfig: {
        aspectRatio: "16:9",
      },
    },
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  return null;
};
