import { ParsedReceipt } from './useReceiptParser';
import { PostProcessor } from './postProcessor';

export interface ValidationResult
{
    isValid: boolean;
    errors: string[];
    warnings: string[];
    confidence: number;
    suggestions: Partial<ParsedReceipt>;
}

/**
 * Enhanced Validator with cross-field validation
 * 
 * Experiments:
 * - V1: Confidence scoring
 * - V2: Cross-field validation
 */
export class Validator
{
    /**
     * Full validation with confidence scoring
     */
    static validate(receipt: Partial<ParsedReceipt>, ocrText?: string): ValidationResult
    {
        const errors: string[] = [];
        const warnings: string[] = [];
        const suggestions: Partial<ParsedReceipt> = {};
        let confidenceScore = 1.0;

        // Merchant validation
        if (!receipt.merchant || receipt.merchant.length < 2)
        {
            errors.push('Merchant name invalid or missing');
            confidenceScore -= 0.3;

            // Try to extract from OCR text (first line often has merchant)
            if (ocrText)
            {
                const firstLine = ocrText.split('\n')[0]?.trim();
                if (firstLine && firstLine.length > 2)
                {
                    suggestions.merchant = firstLine;
                }
            }
        }

        // Amount validation with regex fallback
        if (typeof receipt.amount !== 'number' || isNaN(receipt.amount) || receipt.amount <= 0)
        {
            errors.push('Invalid or missing amount');
            confidenceScore -= 0.3;

            // Try regex extraction
            if (ocrText)
            {
                const extracted = PostProcessor.extractAmounts(ocrText);
                if (extracted.length > 0)
                {
                    suggestions.amount = extracted[0]; // Largest amount
                    warnings.push(`Suggested amount from regex: ${extracted[0]}`);
                }
            }
        } else if (receipt.amount > 10000)
        {
            warnings.push('Amount unusually high - please verify');
            confidenceScore -= 0.1;
        }

        // Date validation with regex fallback
        if (!receipt.date || !this.isValidDate(receipt.date))
        {
            errors.push('Invalid or missing date');
            confidenceScore -= 0.2;

            if (ocrText)
            {
                const extracted = PostProcessor.extractDates(ocrText);
                if (extracted.length > 0)
                {
                    suggestions.date = extracted[0];
                    warnings.push(`Suggested date from regex: ${extracted[0]}`);
                }
            }
        } else
        {
            // Date reasonableness check (V2)
            const receiptDate = new Date(receipt.date);
            const now = new Date();
            const daysDiff = (now.getTime() - receiptDate.getTime()) / (1000 * 60 * 60 * 24);

            if (daysDiff < 0)
            {
                warnings.push('Date is in the future');
                confidenceScore -= 0.15;
            } else if (daysDiff > 365)
            {
                warnings.push('Date is over a year old');
                confidenceScore -= 0.1;
            }
        }

        // Currency validation
        if (!receipt.currency)
        {
            suggestions.currency = 'LYD'; // Default for Libya
            warnings.push('Currency not specified, defaulting to LYD');
        }

        // Category validation
        const validCategories = ['Groceries', 'Transport', 'Dining', 'Utilities', 'Shopping', 'Health', 'Other'];
        if (receipt.category && !validCategories.includes(receipt.category))
        {
            warnings.push(`Unknown category "${receipt.category}", consider using standard categories`);
        }

        return {
            isValid: errors.length === 0,
            errors,
            warnings,
            confidence: Math.max(0, Math.min(1, confidenceScore)),
            suggestions,
        };
    }

    /**
     * Quick validation (no regex fallbacks)
     */
    static quickValidate(receipt: Partial<ParsedReceipt>): { isValid: boolean; errors: string[]; }
    {
        const errors: string[] = [];

        if (!receipt.merchant || receipt.merchant.length < 2) errors.push('Invalid merchant');
        if (typeof receipt.amount !== 'number' || isNaN(receipt.amount)) errors.push('Invalid amount');
        if (!receipt.date || !this.isValidDate(receipt.date)) errors.push('Invalid date');

        return { isValid: errors.length === 0, errors };
    }

    private static isValidDate(dateString: string): boolean
    {
        const regex = /^\d{4}-\d{2}-\d{2}$/;
        if (!regex.test(dateString)) return false;
        const date = new Date(dateString);
        return !isNaN(date.getTime());
    }
}

