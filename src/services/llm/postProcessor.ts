/**
 * Post-Processor for OCR/LLM output
 * Provides regex fallbacks when LLM extraction fails
 * 
 * Experiment IDs: X1 (Amount), X2 (Date), X4 (Currency)
 */

export interface ExtractedData
{
    amounts: number[];
    dates: string[];
    currency: string | null;
    phoneNumbers: string[];
}

// Common Libyan/Arabic amount patterns
const AMOUNT_PATTERNS = [
    /(\d{1,3}(?:[,.]?\d{3})*(?:[.,]\d{1,2})?)\s*(?:LYD|ل\.د|دينار)/gi,  // Libyan Dinar
    /(?:LYD|ل\.د|دينار)\s*(\d{1,3}(?:[,.]?\d{3})*(?:[.,]\d{1,2})?)/gi,  // Prefix
    /(?:المجموع|الإجمالي|Total|TOTAL|Amount)[:\s]*(\d{1,3}(?:[,.]?\d{3})*(?:[.,]\d{1,2})?)/gi,
    /(\d{1,3}(?:,\d{3})*(?:\.\d{2}))\s*$/gm,  // Trailing amounts (likely totals)
];

// Date patterns (various formats)
const DATE_PATTERNS = [
    // ISO format: 2024-01-15
    /(\d{4})-(\d{2})-(\d{2})/g,
    // European: 15/01/2024 or 15-01-2024
    /(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/g,
    // US: 01/15/2024
    /(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/g,
    // Arabic dates: ١٥/٠١/٢٠٢٤
    /([٠-٩]{1,2})[\/\-]([٠-٩]{1,2})[\/\-]([٠-٩]{2,4})/g,
];

// Currency detection
const CURRENCY_PATTERNS: [RegExp, string][] = [
    [/LYD|ل\.د|دينار\s*ليبي/i, 'LYD'],
    [/USD|\$|دولار/i, 'USD'],
    [/EUR|€|يورو/i, 'EUR'],
    [/EGP|ج\.م|جنيه/i, 'EGP'],
    [/SAR|ر\.س|ريال/i, 'SAR'],
];

export class PostProcessor
{
    /**
     * Extract all amounts from text using regex patterns
     */
    static extractAmounts(text: string): number[]
    {
        const amounts: number[] = [];

        for (const pattern of AMOUNT_PATTERNS)
        {
            const matches = text.matchAll(pattern);
            for (const match of matches)
            {
                const numStr = match[1].replace(/,/g, '').replace(/،/g, '');
                const num = parseFloat(numStr);
                if (!isNaN(num) && num > 0)
                {
                    amounts.push(num);
                }
            }
        }

        // Sort descending - largest amount is likely the total
        return [...new Set(amounts)].sort((a, b) => b - a);
    }

    /**
     * Extract dates and normalize to ISO format
     */
    static extractDates(text: string): string[]
    {
        const dates: string[] = [];

        // Convert Arabic numerals to Western
        const normalizedText = this.arabicToWesternNumerals(text);

        for (const pattern of DATE_PATTERNS)
        {
            const matches = normalizedText.matchAll(pattern);
            for (const match of matches)
            {
                const isoDate = this.normalizeDate(match);
                if (isoDate)
                {
                    dates.push(isoDate);
                }
            }
        }

        return [...new Set(dates)];
    }

    /**
     * Detect currency from text
     */
    static detectCurrency(text: string): string | null
    {
        for (const [pattern, currency] of CURRENCY_PATTERNS)
        {
            if (pattern.test(text))
            {
                return currency;
            }
        }
        // Default to LYD for Libyan app
        return 'LYD';
    }

    /**
     * Convert Arabic numerals (٠١٢٣٤٥٦٧٨٩) to Western (0123456789)
     */
    static arabicToWesternNumerals(text: string): string
    {
        const arabicNumerals = '٠١٢٣٤٥٦٧٨٩';
        return text.replace(/[٠-٩]/g, (char) =>
        {
            return String(arabicNumerals.indexOf(char));
        });
    }

    /**
     * Normalize date match to ISO format YYYY-MM-DD
     */
    private static normalizeDate(match: RegExpMatchArray): string | null
    {
        try
        {
            let [_, part1, part2, part3] = match;

            // Determine format based on values
            let year: number, month: number, day: number;

            if (part1.length === 4)
            {
                // ISO format: YYYY-MM-DD
                year = parseInt(part1);
                month = parseInt(part2);
                day = parseInt(part3);
            } else if (parseInt(part1) > 12)
            {
                // European: DD/MM/YYYY
                day = parseInt(part1);
                month = parseInt(part2);
                year = parseInt(part3);
            } else
            {
                // Ambiguous - assume DD/MM/YYYY (common in Libya)
                day = parseInt(part1);
                month = parseInt(part2);
                year = parseInt(part3);
            }

            // Handle 2-digit years
            if (year < 100)
            {
                year += year > 50 ? 1900 : 2000;
            }

            // Validate
            if (month < 1 || month > 12 || day < 1 || day > 31)
            {
                return null;
            }

            return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        } catch
        {
            return null;
        }
    }

    /**
     * Full extraction with all patterns
     */
    static extractAll(text: string): ExtractedData
    {
        return {
            amounts: this.extractAmounts(text),
            dates: this.extractDates(text),
            currency: this.detectCurrency(text),
            phoneNumbers: this.extractPhoneNumbers(text),
        };
    }

    /**
     * Extract phone numbers (Libyan format)
     */
    static extractPhoneNumbers(text: string): string[]
    {
        const patterns = [
            /(?:\+218|00218|0)?([19][0-9]{8})/g,  // Libyan mobile
            /(\d{3}[- ]?\d{3}[- ]?\d{4})/g,       // General
        ];

        const phones: string[] = [];
        for (const pattern of patterns)
        {
            const matches = text.matchAll(pattern);
            for (const match of matches)
            {
                phones.push(match[1]);
            }
        }
        return [...new Set(phones)];
    }
}
