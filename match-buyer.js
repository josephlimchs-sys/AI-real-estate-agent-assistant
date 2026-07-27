// /api/match-buyer.js
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Use POST' });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Server is missing ANTHROPIC_API_KEY. Set it in Vercel > Project Settings > Environment Variables.' });
  }

  const { name, budget, type, area, musts, listing, agentName } = req.body || {};

  if (!listing) {
    return res.status(400).json({ error: 'Missing required field: listing.' });
  }

  const signOff = agentName || 'the agent';

  const prompt = `You are helping a Singapore property agent decide whether a new listing fits a buyer's profile, and draft a follow-up email if it does.

Buyer profile:
- Name: ${name || 'the buyer'}
- Budget: ${budget || 'not specified'}
- Unit type wanted: ${type || 'not specified'}
- Preferred area: ${area || 'not specified'}
- Must-haves: ${musts || 'not specified'}

New listing:
${listing}

Compare the listing against each of the buyer's stated criteria (budget, unit type, area/location, and each distinct must-have). For each, note what the buyer wants, what the listing actually offers (based only on the listing text given — do not invent details), and whether it's met.

Then draft a short, specific follow-up email to the buyer from the agent (sign-off "${signOff}"). It should read like it was written by someone who remembers this buyer's actual criteria, not a template. Do not invent facts about the listing beyond what's given above. Do not include a subject line inside the body field.

Respond with ONLY valid JSON, no markdown code fences, no commentary, matching exactly this shape:
{
  "criteria": [
    {"label": string, "buyer_wants": string, "listing_has": string, "met": boolean}
  ],
  "email_subject": string,
  "email_body": string
}`;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-5',
        max_tokens: 1000,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      return res.status(response.status).json({ error: `Anthropic API error: ${errText}` });
    }

    const data = await response.json();
    const raw = (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
    const cleaned = raw.replace(/^```json\s*/i, '').replace(/^```\s*/, '').replace(/```\s*$/, '').trim();

    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch (parseErr) {
      return res.status(502).json({ error: 'Model did not return valid JSON. Try again.' });
    }

    return res.status(200).json(parsed);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
