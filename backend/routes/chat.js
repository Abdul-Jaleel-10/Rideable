const express = require('express');
const { body, validationResult } = require('express-validator');
const FARE_CONFIG = require('../config/fareConfig');

const router = express.Router();

const RIDEABLE_SYSTEM_PROMPT = `You are Rideable AI Assistant, the helpful in-app assistant for the Rideable multi-vehicle ride-sharing platform (available on Web and Mobile).

Key Rideable Features & Pricing (INR):
1. Car Options:
   - Standard Car: Base ₹50 + ₹18/km + ₹1.5/min (Min ₹70, Capacity 4)
   - Premium Car: Base ₹80 + ₹25/km + ₹2/min (Min ₹120, Capacity 4)
   - Shared Car: Base ₹30 + ₹12/km + ₹1/min with 30% shared discount (Min ₹50, Capacity 4)
2. Auto Rickshaw Options:
   - Standard Auto: Base ₹25 + ₹10/km + ₹0.75/min (Min ₹40, Capacity 3)
   - Shared Auto: Base ₹15 + ₹7/km + ₹0.5/min with 30% shared discount (Min ₹20, Capacity 4) — works like the traditional Indian shared-auto system where multiple passengers travelling along compatible routes share one auto and each pays an individual segment fare.
3. Bike Taxi:
   - Bike Taxi: Base ₹15 + ₹8/km + ₹0.5/min (Min ₹25, Capacity 1, solo only with helmet).

Booking & Safety:
- Booking steps: Enter Pickup & Destination -> View Route (Distance & ETA) -> Choose Car, Auto, or Bike -> For Shared rides, join an existing compatible shared ride or start a new one -> Pick Wallet, UPI, Card, or Cash -> Confirm Booking -> Track live driver GPS.
- Shared rides show occupied/available seats, prevent overbooking atomically, prevent joining once started/completed, and support individual passenger cancellation.
- Safety & Accessibility: Emergency SOS button, Emergency Contacts, Women-Only Rides (matched with verified female drivers), Wheelchair accessibility, Voice commands, Large text, and High contrast mode.
- Drivers can register under Car, Auto, or Bike in Driver Onboarding, wait for admin verification, toggle Online/Offline, share live GPS, accept/reject category-matched requests, and view all shared passengers' pickups and dropoffs.

Guidelines:
- Keep answers concise, friendly, and accurate to Rideable's actual features.
- Do not invent features or prices outside what is listed above.`;

function buildFallbackReply(userMessage) {
  const q = (userMessage || '').toLowerCase();
  if (q.includes('shared') || q.includes('auto')) {
    return 'Shared Auto (₹15 base + ₹7/km, 30% off, min ₹20, up to 4 seats) and Shared Car (₹30 base + ₹12/km, 30% off, min ₹50) let passengers travelling in the same direction share one ride. Each passenger pays an individual fare and can cancel their own seat anytime before the ride starts.';
  }
  if (q.includes('fare') || q.includes('price') || q.includes('cost') || q.includes('bike') || q.includes('car')) {
    return 'Rideable fares:\n• Standard Car: ₹50 base + ₹18/km (min ₹70)\n• Premium Car: ₹80 base + ₹25/km (min ₹120)\n• Shared Car: ₹30 base + ₹12/km, 30% off (min ₹50)\n• Standard Auto: ₹25 base + ₹10/km (min ₹40)\n• Shared Auto: ₹15 base + ₹7/km, 30% off (min ₹20)\n• Bike Taxi: ₹15 base + ₹8/km (min ₹25)';
  }
  if (q.includes('driver')) {
    return 'To drive on Rideable, open the Driver tab -> Onboarding, register your license and vehicle category (Car, Auto, or Bike), wait for verification, and toggle Go Online to receive category-matched ride requests.';
  }
  if (q.includes('sos') || q.includes('emergency') || q.includes('safety')) {
    return 'Use the SOS button anytime during a ride or from the dashboard to alert emergency services and your saved Emergency Contacts under the Accessibility -> Emergency Contacts tab.';
  }
  return 'I am Rideable AI Assistant! Ask me about booking Cars, Standard/Shared Autos, Bike Taxis, fare breakdowns, joining a Shared Ride, Wallet/UPI/Card/Cash payments, live tracking, SOS safety, or Driver onboarding.';
}

async function callGroq(messages, model) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return null;

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.4,
      max_tokens: 500,
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Groq ${model} error (${response.status}): ${errText}`);
  }

  const data = await response.json();
  return data?.choices?.[0]?.message?.content?.trim() || null;
}

// POST /api/chat — Rideable AI Chatbot powered by Groq
router.post(
  '/',
  [body('messages').isArray({ min: 1 }).withMessage('messages array is required')],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
    }

    const { messages, userContext } = req.body;
    const sanitizedHistory = messages
      .slice(-10)
      .filter((m) => m && ['user', 'assistant'].includes(m.role) && typeof m.content === 'string')
      .map((m) => ({ role: m.role, content: m.content.slice(0, 1500) }));

    const lastUserMessage = sanitizedHistory[sanitizedHistory.length - 1]?.content || '';

    const contextLine = userContext
      ? `\nCurrent User Context: Name=${userContext.name || 'Guest'}, Role=${userContext.role || 'visitor'}, VehicleCategoriesConfigured=${Object.keys(FARE_CONFIG).join(', ')}.`
      : '';

    const groqMessages = [
      { role: 'system', content: RIDEABLE_SYSTEM_PROMPT + contextLine },
      ...sanitizedHistory,
    ];

    try {
      let reply = null;
      let usedModel = 'openai/gpt-oss-20b';
      const candidateModels = ['openai/gpt-oss-20b', 'openai/gpt-oss-120b', 'qwen/qwen3.8-27b'];

      for (const m of candidateModels) {
        try {
          reply = await callGroq(groqMessages, m);
          if (reply) {
            usedModel = m;
            break;
          }
        } catch (modelErr) {
          console.warn(`Groq model ${m} failed:`, modelErr.message);
        }
      }

      if (!reply) {
        reply = buildFallbackReply(lastUserMessage);
        usedModel = 'local-fallback';
      }

      res.json({
        success: true,
        data: {
          reply,
          model: usedModel,
        },
      });
    } catch (error) {
      console.error('Groq chat error:', error.message);
      res.json({
        success: true,
        data: {
          reply: buildFallbackReply(lastUserMessage),
          model: 'local-fallback',
        },
      });
    }
  }
);

module.exports = router;
