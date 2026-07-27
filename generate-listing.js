// /api/generate-listing.js
// Vercel serverless function. Runs on the server, never in the browser —
// this is the only place the Anthropic API key is ever used.

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Use POST' });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Server is missing ANTHROPIC_API_KEY. Set it in Vercel > Project Settings > Environment Variables.' });
  }

  const { type, address, size, price, mrt, features, tenure, length } = req.body || {};

  if (!address || !price) {
    return res.status(400).json({ error: 'Missing required fields: address and price.' });
  }

  const prompt = `You are writing a real estate listing description for a Singapore property agent. Write only the listing copy itself — no preamble, no sign-off, no options, no markdown headers other than a single bold-style headline on its own first line.

Length target: ${length || 'Portal (medium)'} (WhatsApp-short = 2-3 sentences, Portal-medium = 4-6 sentences, Brochure-long = 2 short paragraphs).

Property details:
- Type: ${type || 'not specified'}
- Address/project: ${address}
- Size: ${size || 'not specified'}
- Tenure/lease: ${tenure || 'not specified'}
- Asking price: ${price}
- Nearest MRT/transport: ${mrt || 'not specified'}
- Key features: ${features || 'not specified'}

Style: confident, specific, and grounded in the actual details given — no generic filler like "must see" or "won't last long" unless it's earned by a real detail above. Do not invent facts not given or implied above (e.g. don't invent a school, a renovation year, or a view unless mentioned). Use Singapore property vocabulary naturally where relevant (e.g. MOP, lease decay, walk-up) only if genuinely applicable — don't force it in. Do not include a CEA disclosure line — that is appended separately by the system.`;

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
    const copy = (data.content || [])
      .filter((b) => b.type === 'text')
      .map((b) => b.text)
      .join('\n\n')
      .trim();

    return res.status(200).json({ copy });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
