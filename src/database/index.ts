import { Database } from '@nozbe/watermelondb';
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite';

import { schema } from './schema';
import Transaction from './models/Transaction';
import Category from './models/Category';
import LearningHistory from './models/LearningHistory';
import MerchantAlias from './models/MerchantAlias';

const adapter = new SQLiteAdapter({
    schema,
    // (You might want to comment out migration events for now if you're not handling them)
    // migrations,
    jsi: true, /* Platform.OS === 'ios' */
    onSetUpError: error =>
    {
        // Database failed to load -- offer the user to reload the app or log out
        console.error('Database setup failed', error);
    }
});

export const database = new Database({
    adapter,
    modelClasses: [
        Transaction,
        Category,
        LearningHistory,
        MerchantAlias,
    ],
});
