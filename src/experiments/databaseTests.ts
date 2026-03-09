/**
 * Database Integration Tests
 * Tests WatermelonDB models with experiment data
 */

import { database } from '../database';
import Transaction from '../database/models/Transaction';
import Category from '../database/models/Category';
import LearningHistory from '../database/models/LearningHistory';
import MerchantAlias from '../database/models/MerchantAlias';
import { Q } from '@nozbe/watermelondb';
import { experimentTracker } from './tracker';

/**
 * Seed default categories for testing
 */
export async function seedCategories(): Promise<void>
{
    const categories = [
        { nameEn: 'Groceries', nameAr: 'بقالة', icon: 'shopping-cart', color: '#4CAF50', monthlyBudget: 500 },
        { nameEn: 'Transport', nameAr: 'نقل', icon: 'car', color: '#2196F3', monthlyBudget: 200 },
        { nameEn: 'Dining', nameAr: 'طعام', icon: 'restaurant', color: '#FF9800', monthlyBudget: 300 },
        { nameEn: 'Utilities', nameAr: 'خدمات', icon: 'flash', color: '#9C27B0', monthlyBudget: 150 },
        { nameEn: 'Shopping', nameAr: 'تسوق', icon: 'bag', color: '#E91E63', monthlyBudget: 400 },
        { nameEn: 'Health', nameAr: 'صحة', icon: 'medical', color: '#F44336', monthlyBudget: 200 },
        { nameEn: 'Other', nameAr: 'أخرى', icon: 'ellipsis', color: '#607D8B', monthlyBudget: 100 },
    ];

    await database.write(async () =>
    {
        for (const cat of categories)
        {
            await database.get<Category>('categories').create(record =>
            {
                record.nameEn = cat.nameEn;
                record.nameAr = cat.nameAr;
                record.icon = cat.icon;
                record.color = cat.color;
                record.monthlyBudget = cat.monthlyBudget;
            });
        }
    });

    console.log(`[DB] Seeded ${categories.length} categories`);
}

/**
 * Create a transaction from parsed receipt data
 */
export async function createTransaction(data: {
    merchant: string;
    amount: number;
    currency: string;
    date: Date;
    categoryName?: string;
    rawOcrText: string;
    llmConfidence: number;
}): Promise<Transaction>
{
    let categoryId: string | undefined;

    // Find category by name
    if (data.categoryName)
    {
        const categories = await database.get<Category>('categories')
            .query(Q.where('name_en', data.categoryName))
            .fetch();

        if (categories.length > 0)
        {
            categoryId = categories[0].id;
        }
    }

    const transaction = await database.write(async () =>
    {
        return await database.get<Transaction>('transactions').create(record =>
        {
            record.merchant = data.merchant;
            record.amount = data.amount;
            record.currency = data.currency;
            record.date = data.date;
            record.categoryId = categoryId || '';
            record.rawOcrText = data.rawOcrText;
            record.llmConfidence = data.llmConfidence;
            record.isVerified = false;
        });
    });

    console.log(`[DB] Created transaction: ${data.merchant} - ${data.amount} ${data.currency}`);
    return transaction;
}

/**
 * Record a learning correction
 */
export async function recordLearning(data: {
    originalText: string;
    correctedMerchant: string;
    correctedCategoryId?: string;
    correctionType: 'merchant' | 'amount' | 'date' | 'category';
}): Promise<LearningHistory>
{
    const learning = await database.write(async () =>
    {
        return await database.get<LearningHistory>('learning_history').create(record =>
        {
            record.originalText = data.originalText;
            record.correctedMerchant = data.correctedMerchant;
            record.correctedCategoryId = data.correctedCategoryId || '';
            record.correctionType = data.correctionType;
            record.timestamp = new Date();
        });
    });

    console.log(`[DB] Recorded learning: ${data.correctionType} correction`);
    return learning;
}

/**
 * Create merchant alias for future matching
 */
export async function createMerchantAlias(data: {
    aliasText: string;
    canonicalName: string;
    categoryId?: string;
}): Promise<MerchantAlias>
{
    const alias = await database.write(async () =>
    {
        return await database.get<MerchantAlias>('merchant_aliases').create(record =>
        {
            record.aliasText = data.aliasText;
            record.canonicalName = data.canonicalName;
            record.categoryId = data.categoryId || '';
        });
    });

    console.log(`[DB] Created alias: "${data.aliasText}" -> "${data.canonicalName}"`);
    return alias;
}

/**
 * Get recent learning examples for prompt injection
 */
export async function getRecentLearning(limit: number = 5): Promise<LearningHistory[]>
{
    return await database.get<LearningHistory>('learning_history')
        .query(
            Q.sortBy('timestamp', Q.desc),
            Q.take(limit)
        )
        .fetch();
}

/**
 * Find merchant by alias
 */
export async function findMerchantByAlias(aliasText: string): Promise<MerchantAlias | null>
{
    const aliases = await database.get<MerchantAlias>('merchant_aliases')
        .query(Q.where('alias_text', aliasText))
        .fetch();

    return aliases.length > 0 ? aliases[0] : null;
}

/**
 * Run database integration test
 */
export async function runDatabaseIntegrationTest(): Promise<void>
{
    console.log('\n' + '='.repeat(60));
    console.log('   DATABASE INTEGRATION TEST');
    console.log('='.repeat(60));

    const startTime = Date.now();

    try
    {
        // Test 1: Seed categories
        console.log('\n[Test 1] Seeding categories...');
        await seedCategories();

        // Test 2: Create transaction
        console.log('\n[Test 2] Creating transaction...');
        const tx = await createTransaction({
            merchant: 'ماركت السلام',
            amount: 48.50,
            currency: 'LYD',
            date: new Date('2024-01-15'),
            categoryName: 'Groceries',
            rawOcrText: 'Test OCR text',
            llmConfidence: 0.9
        });

        // Test 3: Record learning
        console.log('\n[Test 3] Recording learning...');
        await recordLearning({
            originalText: 'markt alsalam',
            correctedMerchant: 'ماركت السلام',
            correctionType: 'merchant'
        });

        // Test 4: Create alias
        console.log('\n[Test 4] Creating merchant alias...');
        await createMerchantAlias({
            aliasText: 'SALAM MARKET',
            canonicalName: 'ماركت السلام'
        });

        // Test 5: Query data
        console.log('\n[Test 5] Querying data...');
        const txCount = await database.get<Transaction>('transactions').query().fetchCount();
        const catCount = await database.get<Category>('categories').query().fetchCount();
        const learningCount = await database.get<LearningHistory>('learning_history').query().fetchCount();
        const aliasCount = await database.get<MerchantAlias>('merchant_aliases').query().fetchCount();

        console.log(`\n  Results:`);
        console.log(`  - Transactions: ${txCount}`);
        console.log(`  - Categories: ${catCount}`);
        console.log(`  - Learning entries: ${learningCount}`);
        console.log(`  - Merchant aliases: ${aliasCount}`);

        const duration = Date.now() - startTime;
        console.log(`\n[SUCCESS] Database integration test passed in ${duration}ms`);

        experimentTracker.log({
            experimentType: 'validation',
            experimentId: 'DB_INTEGRATION',
            input: {},
            output: { parsed: { txCount, catCount, learningCount, aliasCount } },
            metrics: { processingTimeMs: duration },
            config: {}
        });

    } catch (error)
    {
        console.error('\n[FAILED] Database integration test failed:', error);
        throw error;
    }
}
