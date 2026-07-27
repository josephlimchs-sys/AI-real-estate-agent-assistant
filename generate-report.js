// /api/generate-report.js
//
// IMPORTANT: the transaction table and stats below are placeholder data.
// In a real deployment, replace the `transactions` and `stats` objects with
// a live call to HDB's resale flat price dataset (data.gov.sg) and/or URA
// Realis, fetched here on the server (this function is the right place for
// that call — those government APIs are not meant to be called directly
// from a browser). Claude is only ever given the numbers as context and
// asked to narrate them — it is never the source of the figures themselves.

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Use POST' });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Server is missing ANTHROPIC_API_KEY. Set it in Vercel > Project Settings > Environment Variables.' });
  }

  const { area, ptype, range, note } = req.body || {};

  if (!area) {
    return res.status(400).json({ error: 'Missing required field: area.' });
  }

  // TODO: replace with a real data fetch (HDB resale API / URA Realis) keyed off `area`, `ptype`, `range`.
  const transactions = [
    { block: '212B Compassvale Lane', floor: '10–12', size: '1,152 sqft', price: '$580,000', date: 'Jun 2026' },
    { block: '218A Compassvale Rd', floor: '04–06', size: '1,163 sqft', price: '$592,000', date: 'May 2026' },
    { block: '203 Compassvale Walk', floor: '13–15', size: '1,105 sqft', price: '$575,000', date: 'May 2026' },
    { block: '230 Compassvale Bow', floor: '07–09', size: '1,163 sqft', price: '$601,000', date: 'Apr 2026' },
  ];
  const stats = { median: '$585,000', change: '+3.1%', lease: '61 yrs remaining' };

  const prompt = `You are writing the analysis section of a Singapore property market report for a client, on behalf of an agent.

Scope: ${ptype || 'residential property'} in ${area}, ${range || 'last 6 months'}.
Client note from the agent: ${note || 'none provided'}

Here is the transaction data already retrieved for this report — treat these as the only facts you know about actual transactions, do not invent any additional transactions, prices, or dates:
${JSON.stringify(transactions, null, 2)}

Summary stats already computed: median resale price ${stats.median}, change vs. prior period ${stats.change}, typical lease remaining ${stats.lease}.

Write 2-3 short paragraphs of plain-English analysis a client would read: what the data shows about pricing and trend, what it means practically for a buyer in this scope, and one balanced caveat (e.g. small sample size, lease decay considerations) if genuinely warranted by the data above. Do not restate the raw table. Do not use the word "guaranteed" or make any return/appreciation promises. Output plain text only, no markdown headers.`;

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
    const analysis = (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('\n\n').trim();

    return res.status(200).json({ analysis, transactions, stats });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
