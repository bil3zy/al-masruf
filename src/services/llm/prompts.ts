/**
 * LLM Prompt Templates for Receipt Parsing
 * 
 * Experiments:
 * - E1: Few-shot examples
 * - E3: Structured output format
 * - E4: Arabic-aware prompts
 */

export interface LearningExample
{
  input: string;
  output: object;
  error?: string[];
  hint?: string;
}

// Improved system prompt with structured output format (E3)
export const SYSTEM_PROMPT = `You are an expert receipt parser for a Libyan budgeting app.
Extract structured data from raw OCR text (may contain Arabic and English).

RULES:
1. Return ONLY valid JSON - no markdown, no explanation
2. Use LYD as default currency if not specified
3. Convert Arabic numerals (٠١٢٣) to Western (0123)
4. Parse dates to ISO format (YYYY-MM-DD)
5. If uncertain, use null for that field

OUTPUT FORMAT:
{
  "merchant": "Store name (string)",
  "amount": 0.00,
  "currency": "LYD",
  "date": "YYYY-MM-DD",
  "category": "Groceries|Transport|Dining|Utilities|Shopping|Health|Other",
  "items": ["item1", "item2"],
  "confidence": 0.0-1.0
}`;

// Hardcoded few-shot examples for Libyan receipts (E1)
export const DEFAULT_EXAMPLES: LearningExample[] = [
  {
    input: `ماركت الخير
منتجات ألبان 12.50
خبز 3.00
المجموع 15.50 ل.د
2024-01-15`,
    output: {
      merchant: "ماركت الخير",
      amount: 15.50,
      currency: "LYD",
      date: "2024-01-15",
      category: "Groceries",
      items: ["منتجات ألبان", "خبز"],
      confidence: 0.9
    }
  },
  {
    input: `AL-MADINA SUPERMARKET
MILK 5.00
EGGS 8.00
TOTAL: 13.00 LYD
Date: 12/01/2024`,
    output: {
      merchant: "AL-MADINA SUPERMARKET",
      amount: 13.00,
      currency: "LYD",
      date: "2024-01-12",
      category: "Groceries",
      items: ["MILK", "EGGS"],
      confidence: 0.95
    }
  },
  {
    input: `محطة وقود النجمة
بنزين ممتاز
٥٠.٠٠ دينار
١٠/٠١/٢٠٢٤`,
    output: {
      merchant: "محطة وقود النجمة",
      amount: 50.00,
      currency: "LYD",
      date: "2024-01-10",
      category: "Transport",
      items: ["بنزين ممتاز"],
      confidence: 0.9
    }
  }
];

/**
 * Build prompt with Llama 3.2 chat format
 */
export const buildPrompt = (ocrText: string, examples: LearningExample[] = []): string =>
{
  // Combine default examples with any dynamic ones
  const allExamples = [...DEFAULT_EXAMPLES, ...examples];

  let prompt = `<|begin_of_text|><|start_header_id|>system<|end_header_id|>
${SYSTEM_PROMPT}
<|eot_id|>`;

  // Inject few-shot examples
  for (const ex of allExamples.slice(0, 5))
  { // Limit to 5 examples
    prompt += `<|start_header_id|>user<|end_header_id|>
Parse this receipt:
${ex.input}
<|eot_id|><|start_header_id|>assistant<|end_header_id|>
${JSON.stringify(ex.output)}
<|eot_id|>`;
  }

  // Actual input
  prompt += `<|start_header_id|>user<|end_header_id|>
Parse this receipt:
${ocrText}
<|eot_id|><|start_header_id|>assistant<|end_header_id|>`;

  return prompt;
};

/**
 * Build minimal prompt (for speed testing)
 */
export const buildMinimalPrompt = (ocrText: string): string =>
{
  return `<|begin_of_text|><|start_header_id|>system<|end_header_id|>
Extract merchant, amount, date as JSON from receipt text.
<|eot_id|><|start_header_id|>user<|end_header_id|>
${ocrText}
<|eot_id|><|start_header_id|>assistant<|end_header_id|>`;
};

