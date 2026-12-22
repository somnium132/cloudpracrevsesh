import type { Question } from '../types/study';

export type AIProvider = 'gemini' | 'openai';

export interface AIConfig {
  provider: AIProvider;
  apiKey: string;
}

/**
 * Calls the user's own Gemini or OpenAI API key directly from the browser
 * to explain an AWS CLF-C02 question in simpler terms (BYO key, zero backend).
 */
export async function explainQuestionWithAI(
  question: Question,
  config: AIConfig,
  style: 'eli5' | 'trap' = 'eli5',
): Promise<string> {
  const key = config.apiKey.trim();
  if (!key) {
    throw new Error('Add your API key in Settings first.');
  }

  const correctText = question.options
    .filter((o) => question.correctIds.includes(o.id))
    .map((o) => o.text)
    .join('; ');

  const prompt =
    style === 'eli5'
      ? `You are an AWS Certified Cloud Practitioner (CLF-C02) tutor. Explain this question like I am new to cloud computing, in 3–4 short crisp sentences with a simple analogy.\n\nQuestion: ${question.prompt}\nCorrect answer: ${correctText}\nExisting explanation: ${question.explanation}`
      : `You are an AWS CLF-C02 tutor. In 3 crisp bullet points, explain why the distractors are wrong and give one memory hook so I never miss this exam trap.\n\nQuestion: ${question.prompt}\nCorrect answer: ${correctText}\nOptions:\n${question.options.map((o) => `- ${o.text}`).join('\n')}`;

  if (config.provider === 'gemini') {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(key)}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.4, maxOutputTokens: 280 },
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Gemini request failed (${res.status}). ${errText.slice(0, 120)}`);
    }
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!text) throw new Error('Gemini returned an empty response.');
    return text;
  }

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.4,
      max_tokens: 280,
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`OpenAI request failed (${res.status}). ${errText.slice(0, 120)}`);
  }
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error('OpenAI returned an empty response.');
  return text;
}
