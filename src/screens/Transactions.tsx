import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';
import { database } from '../database';
import Transaction from '../database/models/Transaction';
import { withObservables } from '@nozbe/watermelondb/react';

const TransactionItem = ({ transaction }: { transaction: Transaction; }) => (
    <View style={ styles.item }>
        <View>
            <Text style={ styles.merchant }>{ transaction.merchant }</Text>
            <Text style={ styles.date }>{ new Date(transaction.date).toLocaleDateString() }</Text>
        </View>
        <Text style={ styles.amount }>{ transaction.amount } { transaction.currency }</Text>
    </View>
);

const TransactionList = ({ transactions }: { transactions: Transaction[]; }) =>
{
    return (
        <View style={ styles.container }>
            <FlatList
                data={ transactions }
                keyExtractor={ item => item.id }
                renderItem={ ({ item }) => <TransactionItem transaction={ item } /> }
                ListEmptyComponent={ <Text style={ styles.empty }>No transactions yet</Text> }
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f5f5f5' },
    item: { padding: 16, borderBottomWidth: 1, borderBottomColor: '#eee', backgroundColor: 'white', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    merchant: { fontSize: 16, fontWeight: 'bold' },
    date: { fontSize: 12, color: '#888' },
    amount: { fontSize: 16, fontWeight: '600' },
    empty: { padding: 20, textAlign: 'center', color: '#999' }
});

const enhance = withObservables([], () => ({
    transactions: database.get<Transaction>('transactions').query().observe(),
}));

export const Transactions = enhance(TransactionList);
