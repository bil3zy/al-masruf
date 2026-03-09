/**
 * Comprehensive Experiment Runner with Database Integration
 * Tests OCR, LLM parsing, and validation with real model structures
 */

import { PostProcessor } from '../services/llm/postProcessor';
import { Validator } from '../services/llm/validator';
import { buildPrompt, buildMinimalPrompt, DEFAULT_EXAMPLES } from '../services/llm/prompts';
import { experimentTracker, EXPERIMENTS } from './tracker';

// Simulated parsed receipt matching our Transaction model
interface SimulatedReceipt
{
    merchant: string;
    amount: number;
    currency: string;
    date: string;
    categoryId?: string;
    rawOcrText: string;
    llmConfidence: number;
    isVerified: boolean;
}

// Test data simulating real Libyan receipts
const TEST_RECEIPTS: { ocrText: string; expected: SimulatedReceipt; }[] = [
    {
        ocrText: `ماركت السلام - طرابلس
بيض كبير x2    16.00
حليب طازج      5.00
خبز عربي       2.50
زيت زيتون      25.00
---
المجموع: 48.50 ل.د
التاريخ: 15/01/2024
شكراً لزيارتكم`,
        expected: {
            merchant: 'ماركت السلام',
            amount: 48.50,
            currency: 'LYD',
            date: '2024-01-15',
            rawOcrText: '',
            llmConfidence: 0.9,
            isVerified: false
        }
    },
    {
        ocrText: `TRIPOLI CENTRAL MARKET
TAX ID: 123456789

EGGS LARGE      8.00
MILK 1L         5.00
BREAD           2.50
OLIVE OIL       25.00

SUBTOTAL:      40.50
TAX (5%):       2.03
TOTAL:         42.53 LYD

Date: 2024-01-20
Thank you!`,
        expected: {
            merchant: 'TRIPOLI CENTRAL MARKET',
            amount: 42.53,
            currency: 'LYD',
            date: '2024-01-20',
            rawOcrText: '',
            llmConfidence: 0.95,
            isVerified: false
        }
    },
    {
        ocrText: `محطة وقود النجمة
شارع الجمهورية - بنغازي

بنزين ممتاز 20 لتر
السعر: ٠.٥٠ × ٢٠ = ١٠.٠٠

دفع نقدي
المجموع: ١٠.٠٠ دينار

١٨/٠١/٢٠٢٤ ١٤:٣٠`,
        expected: {
            merchant: 'محطة وقود النجمة',
            amount: 10.00,
            currency: 'LYD',
            date: '2024-01-18',
            rawOcrText: '',
            llmConfidence: 0.85,
            isVerified: false
        }
    },
    {
        ocrText: `مطعم الوادي
فاتورة رقم: 4521

كباب مشوي      35.00
سلطة خضار      10.00
مشروب غازي      5.00
حلوى           15.00

الإجمالي: 65.00 ل.د
الضريبة: 3.25
المجموع النهائي: 68.25

22-01-2024`,
        expected: {
            merchant: 'مطعم الوادي',
            amount: 68.25,
            currency: 'LYD',
            date: '2024-01-22',
            rawOcrText: '',
            llmConfidence: 0.9,
            isVerified: false
        }
    },
    {
        ocrText: `PHARMACY AL-SHIFA
License: PH-2024-789

Paracetamol 500mg   12.00
Vitamin C tabs      18.00
Bandages (pack)      8.50

Total: 38.50 LYD
25/01/24`,
        expected: {
            merchant: 'PHARMACY AL-SHIFA',
            amount: 38.50,
            currency: 'LYD',
            date: '2024-01-25',
            rawOcrText: '',
            llmConfidence: 0.92,
            isVerified: false
        }
    }
];

// Optimization configurations to test
const OPTIMIZATION_CONFIGS = {
    baseline: {
        useRegexFallback: false,
        useArabicNumeralConversion: false,
        useFewShotExamples: false,
    },
    withRegex: {
        useRegexFallback: true,
        useArabicNumeralConversion: false,
        useFewShotExamples: false,
    },
    withArabicConversion: {
        useRegexFallback: true,
        useArabicNumeralConversion: true,
        useFewShotExamples: false,
    },
    fullOptimized: {
        useRegexFallback: true,
        useArabicNumeralConversion: true,
        useFewShotExamples: true,
    }
};

/**
 * Run PostProcessor extraction test
 */
function testPostProcessor(ocrText: string, expected: SimulatedReceipt, config: typeof OPTIMIZATION_CONFIGS.baseline)
{
    const startTime = Date.now();

    let text = ocrText;
    if (config.useArabicNumeralConversion)
    {
        text = PostProcessor.arabicToWesternNumerals(text);
    }

    const extracted = config.useRegexFallback
        ? PostProcessor.extractAll(text)
        : { amounts: [], dates: [], currency: null, phoneNumbers: [] };

    const processingTime = Date.now() - startTime;

    // Calculate accuracy
    const amountMatch = extracted.amounts.length > 0 &&
        Math.abs(extracted.amounts[0] - expected.amount) < 0.01;
    const dateMatch = extracted.dates.includes(expected.date);
    const currencyMatch = extracted.currency === expected.currency;

    return {
        processingTime,
        accuracy: [amountMatch, dateMatch, currencyMatch].filter(Boolean).length / 3,
        details: {
            expectedAmount: expected.amount,
            foundAmounts: extracted.amounts,
            amountMatch,
            expectedDate: expected.date,
            foundDates: extracted.dates,
            dateMatch,
            currencyMatch
        }
    };
}

/**
 * Run Validator test
 */
function testValidator(receipt: Partial<SimulatedReceipt>, ocrText: string)
{
    const startTime = Date.now();
    const result = Validator.validate(receipt, ocrText);
    const processingTime = Date.now() - startTime;

    return {
        processingTime,
        isValid: result.isValid,
        confidence: result.confidence,
        errors: result.errors,
        warnings: result.warnings,
        suggestions: result.suggestions
    };
}

/**
 * Test prompt generation efficiency
 */
function testPromptGeneration(ocrText: string, useFewShot: boolean)
{
    const startTime = Date.now();

    const prompt = useFewShot
        ? buildPrompt(ocrText, [])
        : buildMinimalPrompt(ocrText);

    const processingTime = Date.now() - startTime;

    return {
        processingTime,
        promptLength: prompt.length,
        estimatedTokens: Math.ceil(prompt.length / 4), // Rough estimate
        exampleCount: useFewShot ? DEFAULT_EXAMPLES.length : 0
    };
}

/**
 * Run full optimization experiment
 */
export function runOptimizationExperiments()
{
    console.log('\n' + '='.repeat(60));
    console.log('   AL-MASRUF OPTIMIZATION EXPERIMENTS');
    console.log('='.repeat(60));

    const results: Record<string, { accuracy: number; avgTime: number; tests: number; }> = {};

    for (const [configName, config] of Object.entries(OPTIMIZATION_CONFIGS))
    {
        console.log(`\n--- Testing: ${configName} ---`);

        let totalAccuracy = 0;
        let totalTime = 0;
        let testCount = 0;

        for (const testCase of TEST_RECEIPTS)
        {
            const result = testPostProcessor(testCase.ocrText, testCase.expected, config);
            totalAccuracy += result.accuracy;
            totalTime += result.processingTime;
            testCount++;

            console.log(`  [${testCase.expected.merchant.substring(0, 20)}] Accuracy: ${(result.accuracy * 100).toFixed(0)}%`);

            // Log to tracker
            experimentTracker.log({
                experimentType: 'postprocess',
                experimentId: configName,
                input: { ocrText: testCase.ocrText },
                output: { parsed: result.details },
                metrics: {
                    processingTimeMs: result.processingTime,
                    accuracy: result.accuracy
                },
                config
            });
        }

        results[configName] = {
            accuracy: totalAccuracy / testCount,
            avgTime: totalTime / testCount,
            tests: testCount
        };
    }

    // Print summary
    console.log('\n' + '='.repeat(60));
    console.log('   OPTIMIZATION RESULTS SUMMARY');
    console.log('='.repeat(60));
    console.log('\n| Config | Accuracy | Avg Time | Improvement |');
    console.log('|--------|----------|----------|-------------|');

    const baselineAccuracy = results.baseline?.accuracy || 0;
    for (const [name, data] of Object.entries(results))
    {
        const improvement = ((data.accuracy - baselineAccuracy) / Math.max(baselineAccuracy, 0.01) * 100).toFixed(0);
        console.log(`| ${name.padEnd(16)} | ${(data.accuracy * 100).toFixed(1)}% | ${data.avgTime.toFixed(1)}ms | ${improvement}% |`);
    }

    return results;
}

/**
 * Run validation experiments
 */
export function runValidationExperiments()
{
    console.log('\n' + '='.repeat(60));
    console.log('   VALIDATION EXPERIMENTS');
    console.log('='.repeat(60));

    const testCases = [
        // Complete valid receipt
        { receipt: { merchant: 'Test Store', amount: 50.00, date: '2024-01-15', currency: 'LYD' }, description: 'Valid complete' },
        // Missing merchant
        { receipt: { merchant: '', amount: 50.00, date: '2024-01-15' }, description: 'Missing merchant' },
        // Invalid amount
        { receipt: { merchant: 'Test', amount: NaN, date: '2024-01-15' }, description: 'Invalid amount' },
        // Future date
        { receipt: { merchant: 'Test', amount: 50.00, date: '2025-12-31' }, description: 'Future date' },
        // Very high amount
        { receipt: { merchant: 'Test', amount: 999999, date: '2024-01-15' }, description: 'High amount warning' },
    ];

    console.log('\n| Test Case | Valid | Confidence | Suggestions |');
    console.log('|-----------|-------|------------|-------------|');

    for (const testCase of testCases)
    {
        const result = testValidator(testCase.receipt, '');
        const hasSuggestions = Object.keys(result.suggestions).length > 0;
        console.log(`| ${testCase.description.padEnd(18)} | ${result.isValid ? '✓' : '✗'} | ${result.confidence.toFixed(2)} | ${hasSuggestions ? 'Yes' : 'No'} |`);

        experimentTracker.log({
            experimentType: 'validation',
            experimentId: 'V1+V2',
            input: { ocrText: JSON.stringify(testCase.receipt) },
            output: { parsed: result },
            metrics: {
                processingTimeMs: result.processingTime,
                confidence: result.confidence,
                errors: result.errors
            },
            config: { testCase: testCase.description }
        });
    }
}

/**
 * Run prompt efficiency experiments
 */
export function runPromptExperiments()
{
    console.log('\n' + '='.repeat(60));
    console.log('   PROMPT EFFICIENCY EXPERIMENTS');
    console.log('='.repeat(60));

    const sampleText = TEST_RECEIPTS[0].ocrText;

    console.log('\n| Mode | Prompt Length | Est. Tokens | Gen Time |');
    console.log('|------|---------------|-------------|----------|');

    for (const useFewShot of [false, true])
    {
        const result = testPromptGeneration(sampleText, useFewShot);
        const mode = useFewShot ? 'Few-Shot' : 'Minimal';
        console.log(`| ${mode.padEnd(10)} | ${result.promptLength.toString().padStart(7)} chars | ${result.estimatedTokens.toString().padStart(6)} | ${result.processingTime}ms |`);

        experimentTracker.log({
            experimentType: 'prompt',
            experimentId: useFewShot ? 'E1' : 'baseline',
            input: { ocrText: sampleText },
            output: { parsed: { promptLength: result.promptLength } },
            metrics: {
                processingTimeMs: result.processingTime
            },
            config: { useFewShot, exampleCount: result.exampleCount }
        });
    }
}

/**
 * Run all experiments and export results
 */
export function runAllOptimizationExperiments(): string
{
    experimentTracker.clear();

    console.log('\n' + '#'.repeat(60));
    console.log('#   AL-MASRUF FULL EXPERIMENT SUITE');
    console.log('#'.repeat(60));
    console.log(`\nRunning at: ${new Date().toISOString()}`);
    console.log(`Test receipts: ${TEST_RECEIPTS.length}`);
    console.log(`Active experiments: ${EXPERIMENTS.filter(e => e.enabled).map(e => e.id).join(', ')}`);

    runOptimizationExperiments();
    runValidationExperiments();
    runPromptExperiments();

    // Final summary
    console.log('\n' + '#'.repeat(60));
    console.log('#   FINAL SUMMARY');
    console.log('#'.repeat(60));

    const allResults = experimentTracker.getResults();
    console.log(`\nTotal experiments run: ${allResults.length}`);

    const byType = {
        postprocess: experimentTracker.getResults().filter(r => r.experimentType === 'postprocess').length,
        validation: experimentTracker.getResults().filter(r => r.experimentType === 'validation').length,
        prompt: experimentTracker.getResults().filter(r => r.experimentType === 'prompt').length,
    };
    console.log(`By type: PostProcess=${byType.postprocess}, Validation=${byType.validation}, Prompt=${byType.prompt}`);

    // Export results
    const exportData = experimentTracker.export();
    console.log(`\nResults exported (${exportData.length} bytes)`);

    return exportData;
}

// Export for use in app
export { TEST_RECEIPTS, OPTIMIZATION_CONFIGS };
