/**
 * Jest Test Suite for OCR Experiments
 * Run with: npm test -- --testPathPattern=experiments
 */

import { PostProcessor } from '../src/services/llm/postProcessor';
import { Validator } from '../src/services/llm/validator';
import { buildPrompt, buildMinimalPrompt, DEFAULT_EXAMPLES } from '../src/services/llm/prompts';

describe('PostProcessor', () =>
{
    describe('extractAmounts', () =>
    {
        it('should extract LYD amounts', () =>
        {
            const text = 'المجموع 48.50 ل.د';
            const amounts = PostProcessor.extractAmounts(text);
            expect(amounts).toContain(48.50);
        });

        it('should extract amounts with TOTAL keyword', () =>
        {
            const text = 'TOTAL: 42.53 LYD';
            const amounts = PostProcessor.extractAmounts(text);
            expect(amounts).toContain(42.53);
        });

        it('should extract multiple amounts and sort descending', () =>
        {
            const text = `
        Item 1: 10.00
        Item 2: 25.00
        Total: 35.00
      `;
            const amounts = PostProcessor.extractAmounts(text);
            expect(amounts[0]).toBeGreaterThanOrEqual(amounts[amounts.length - 1]);
        });
    });

    describe('extractDates', () =>
    {
        it('should extract ISO format dates', () =>
        {
            const text = '2024-01-15';
            const dates = PostProcessor.extractDates(text);
            expect(dates).toContain('2024-01-15');
        });

        it('should extract European format dates', () =>
        {
            const text = '15/01/2024';
            const dates = PostProcessor.extractDates(text);
            expect(dates).toContain('2024-01-15');
        });

        it('should handle Arabic numerals', () =>
        {
            const text = '١٥/٠١/٢٠٢٤';
            const dates = PostProcessor.extractDates(text);
            expect(dates).toContain('2024-01-15');
        });
    });

    describe('detectCurrency', () =>
    {
        it('should detect LYD', () =>
        {
            expect(PostProcessor.detectCurrency('50.00 LYD')).toBe('LYD');
            expect(PostProcessor.detectCurrency('50.00 ل.د')).toBe('LYD');
            expect(PostProcessor.detectCurrency('دينار ليبي')).toBe('LYD');
        });

        it('should detect USD', () =>
        {
            expect(PostProcessor.detectCurrency('$50.00')).toBe('USD');
            expect(PostProcessor.detectCurrency('50 USD')).toBe('USD');
        });

        it('should default to LYD', () =>
        {
            expect(PostProcessor.detectCurrency('just a number 50')).toBe('LYD');
        });
    });

    describe('arabicToWesternNumerals', () =>
    {
        it('should convert Arabic numerals', () =>
        {
            const result = PostProcessor.arabicToWesternNumerals('٠١٢٣٤٥٦٧٨٩');
            expect(result).toBe('0123456789');
        });

        it('should preserve non-Arabic text', () =>
        {
            const result = PostProcessor.arabicToWesternNumerals('Price: ٥٠.٠٠ LYD');
            expect(result).toContain('50.00');
            expect(result).toContain('LYD');
        });
    });
});

describe('Validator', () =>
{
    describe('validate', () =>
    {
        it('should pass valid receipt', () =>
        {
            const receipt = {
                merchant: 'Test Store',
                amount: 50.00,
                date: '2024-01-15',
                currency: 'LYD'
            };
            const result = Validator.validate(receipt);
            expect(result.isValid).toBe(true);
            expect(result.confidence).toBeGreaterThan(0.8);
        });

        it('should fail missing merchant', () =>
        {
            const receipt = { merchant: '', amount: 50.00, date: '2024-01-15' };
            const result = Validator.validate(receipt);
            expect(result.isValid).toBe(false);
            expect(result.errors).toContain('Merchant name invalid or missing');
        });

        it('should fail invalid amount', () =>
        {
            const receipt = { merchant: 'Test', amount: NaN, date: '2024-01-15' };
            const result = Validator.validate(receipt);
            expect(result.isValid).toBe(false);
            expect(result.errors).toContain('Invalid or missing amount');
        });

        it('should fail invalid date', () =>
        {
            const receipt = { merchant: 'Test', amount: 50, date: 'not-a-date' };
            const result = Validator.validate(receipt);
            expect(result.isValid).toBe(false);
        });

        it('should provide suggestions from OCR text', () =>
        {
            const receipt = { merchant: '', amount: NaN, date: '' };
            const ocrText = 'Store Name\nTotal: 50.00 LYD\n15/01/2024';
            const result = Validator.validate(receipt, ocrText);
            expect(result.suggestions.merchant).toBeDefined();
            expect(result.suggestions.amount).toBeDefined();
            expect(result.suggestions.date).toBeDefined();
        });

        it('should warn on future date', () =>
        {
            const receipt = { merchant: 'Test', amount: 50, date: '2099-12-31' };
            const result = Validator.validate(receipt);
            expect(result.warnings).toContain('Date is in the future');
        });

        it('should warn on high amount', () =>
        {
            const receipt = { merchant: 'Test', amount: 50000, date: '2024-01-15' };
            const result = Validator.validate(receipt);
            expect(result.warnings.some(w => w.includes('unusually high'))).toBe(true);
        });
    });
});

describe('Prompts', () =>
{
    describe('buildPrompt', () =>
    {
        it('should include system prompt', () =>
        {
            const prompt = buildPrompt('test text');
            expect(prompt).toContain('receipt parser');
        });

        it('should include default examples', () =>
        {
            const prompt = buildPrompt('test text');
            expect(prompt).toContain('ماركت الخير');  // Arabic example
            expect(prompt).toContain('AL-MADINA');     // English example
        });

        it('should include user input', () =>
        {
            const prompt = buildPrompt('My custom receipt text');
            expect(prompt).toContain('My custom receipt text');
        });

        it('should limit examples to 5', () =>
        {
            const manyExamples = Array(10).fill({ input: 'test', output: {} });
            const prompt = buildPrompt('test', manyExamples);
            // Count occurrences of example marker
            const matches = prompt.match(/Parse this receipt:/g);
            expect(matches?.length).toBeLessThanOrEqual(6); // 5 examples + 1 actual input
        });
    });

    describe('buildMinimalPrompt', () =>
    {
        it('should be shorter than full prompt', () =>
        {
            const minimal = buildMinimalPrompt('test text');
            const full = buildPrompt('test text');
            expect(minimal.length).toBeLessThan(full.length / 2);
        });
    });

    describe('DEFAULT_EXAMPLES', () =>
    {
        it('should have at least 3 examples', () =>
        {
            expect(DEFAULT_EXAMPLES.length).toBeGreaterThanOrEqual(3);
        });

        it('should include Arabic examples', () =>
        {
            const hasArabic = DEFAULT_EXAMPLES.some(ex =>
                /[\u0600-\u06FF]/.test(ex.input)
            );
            expect(hasArabic).toBe(true);
        });

        it('should have valid output structure', () =>
        {
            for (const ex of DEFAULT_EXAMPLES)
            {
                const output = ex.output as any;
                expect(output.merchant).toBeDefined();
                expect(output.amount).toBeDefined();
                expect(output.currency).toBeDefined();
                expect(output.date).toBeDefined();
            }
        });
    });
});
