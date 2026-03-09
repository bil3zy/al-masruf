import { database } from '../../database';
import Transaction from '../../database/models/Transaction';
import { Q } from '@nozbe/watermelondb';

export class DuplicateDetector
{
    async check(merchant: string, amount: number, date: string): Promise<Transaction | null>
    {
        const transactions = database.get<Transaction>('transactions');

        // Simple exact match first
        const exactMatches = await transactions.query(
            Q.where('amount', amount),
            Q.where('date', new Date(date).getTime()),
            // Fuzzy matching for merchant is harder in SQLite directly without full text search
            // We'll fetch candidates by amount/date and filter in JS
        ).fetch();

        const duplicate = exactMatches.find(t =>
            t.merchant.toLowerCase() === merchant.toLowerCase()
        );

        return duplicate || null;
    }
}
