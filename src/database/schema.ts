import { appSchema, tableSchema } from '@nozbe/watermelondb';

export const schema = appSchema({
    version: 1,
    tables: [
        tableSchema({
            name: 'transactions',
            columns: [
                { name: 'merchant', type: 'string' },
                { name: 'amount', type: 'number' },
                { name: 'currency', type: 'string' },
                { name: 'date', type: 'number' }, // Timestamp
                { name: 'category_id', type: 'string', isIndexed: true },
                { name: 'raw_ocr_text', type: 'string', isOptional: true },
                { name: 'llm_confidence', type: 'number', isOptional: true },
                { name: 'is_verified', type: 'boolean' },
                { name: 'created_at', type: 'number' },
                { name: 'updated_at', type: 'number' },
            ],
        }),
        tableSchema({
            name: 'categories',
            columns: [
                { name: 'name_en', type: 'string' },
                { name: 'name_ar', type: 'string' },
                { name: 'icon', type: 'string' },
                { name: 'color', type: 'string' },
                { name: 'monthly_budget', type: 'number', isOptional: true },
            ],
        }),
        tableSchema({
            name: 'learning_history',
            columns: [
                { name: 'original_text', type: 'string' },
                { name: 'corrected_merchant', type: 'string', isOptional: true },
                { name: 'corrected_category_id', type: 'string', isOptional: true },
                { name: 'correction_type', type: 'string' }, // 'merchant', 'amount', 'category', 'all'
                { name: 'timestamp', type: 'number' },
            ],
        }),
        tableSchema({
            name: 'merchant_aliases',
            columns: [
                { name: 'alias_text', type: 'string', isIndexed: true }, // "30 eggs"
                { name: 'canonical_name', type: 'string' }, // "Eggs"
                { name: 'category_id', type: 'string', isIndexed: true },
            ],
        }),
    ],
});
