import { database } from '../../database';
import LearningHistory from '../../database/models/LearningHistory';
import { Q } from '@nozbe/watermelondb';
import { LearningExample } from '../llm/prompts';
import { ParsedReceipt } from '../llm/useReceiptParser';

export class LearningService
{
    /**
     * Record a user correction/validation event
     */
    async recordCorrection(
        original: ParsedReceipt, // What the LLM thought
        corrected: ParsedReceipt, // What the user confirmed
        originalQuery: string // The raw OCR text context
    ): Promise<void>
    {
        // Detect what changed
        const changes: Array<'merchant' | 'amount' | 'date' | 'category'> = [];

        if (original.merchant !== corrected.merchant) changes.push('merchant');
        if (original.amount !== corrected.amount) changes.push('amount');
        if (original.date !== corrected.date) changes.push('date');
        if (original.category !== corrected.category) changes.push('category');

        if (changes.length === 0) return; // No correction made

        console.log('[Learning] Recording corrections:', changes);

        await database.write(async () =>
        {
            for (const type of changes)
            {
                await database.get<LearningHistory>('learning_history').create(record =>
                {
                    record.originalText = originalQuery; // Ideally we'd narrow down to the specific line/segment
                    record.correctionType = type;
                    record.timestamp = new Date();

                    if (type === 'merchant') record.correctedMerchant = corrected.merchant;
                    if (type === 'category') record.correctedCategoryId = corrected.category || ''; // Storing name as ID for MVP
                    // We currently don't store corrected amounts/dates in the model fields explicitly 
                    // other than via the generic structure, but model supports merchant/category specifcally.
                    // For amount/date, we store it to track error frequency, but maybe not re-inject value directly 
                    // unless we add "corrected_value" to the schema.
                });
            }
        });
    }

    /**
     * Get relevant few-shot examples based on current context
     */
    async getRelevantExamples(currentOcrText: string): Promise<LearningExample[]>
    {
        // Improved: Fetch recent corrections where merchant was fixed
        const history = await database.get<LearningHistory>('learning_history')
            .query(
                Q.where('correction_type', 'merchant'),
                Q.sortBy('timestamp', Q.desc),
                Q.take(3)
            ).fetch();

        return history.map(h => ({
            input: h.originalText.substring(0, 100) + '...', // Truncate for prompt efficiency
            output: {
                merchant: h.correctedMerchant,
            },
            hint: `User previously corrected a similar receipt to: ${h.correctedMerchant}`
        }));
    }
}

export const learningService = new LearningService();
