import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';

export const Dashboard = () =>
{
    return (
        <ScrollView style={ styles.container }>
            <View style={ styles.header }>
                <Text style={ styles.title }>Al-Masruf</Text>
                <Text style={ styles.subtitle }>Your AI Financial Assistant</Text>
            </View>

            <View style={ styles.card }>
                <Text style={ styles.cardTitle }>Total Spent</Text>
                <Text style={ styles.amount }>0.00 LYD</Text>
            </View>

            <Text style={ styles.sectionTitle }>Recent</Text>
            {/* Transaction List would go here */ }
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f5f5f5', padding: 20 },
    header: { marginTop: 40, marginBottom: 20 },
    title: { fontSize: 32, fontWeight: 'bold', color: '#333' },
    subtitle: { fontSize: 16, color: '#666' },
    card: { backgroundColor: 'white', padding: 20, borderRadius: 12, marginBottom: 20, elevation: 3 },
    cardTitle: { fontSize: 14, color: '#999', textTransform: 'uppercase' },
    amount: { fontSize: 36, fontWeight: 'bold', color: '#000', marginTop: 10 },
    sectionTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 10, color: '#333' },
});
