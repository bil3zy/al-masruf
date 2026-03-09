import React, { useState } from 'react';
import { SafeAreaView, View, Text, TouchableOpacity, StyleSheet, StatusBar } from 'react-native';
import { Dashboard } from './screens/Dashboard';
import { Scanner } from './screens/Scanner';
import { Transactions } from './screens/Transactions';

import { Arena } from './screens/Arena';

type Screen = 'dashboard' | 'scanner' | 'transactions' | 'arena';

export const App = () =>
{
    const [currentScreen, setCurrentScreen] = useState<Screen>('dashboard');

    const renderScreen = () =>
    {
        switch (currentScreen)
        {
            case 'dashboard': return <Dashboard />;
            case 'scanner': return <Scanner onScanComplete={ () => setCurrentScreen('transactions') } />;
            case 'transactions': return <Transactions />;
            case 'arena': return <Arena />;
            default: return <Dashboard />;
        }
    };

    return (
        <SafeAreaView style={ styles.container }>
            <StatusBar barStyle="dark-content" />
            <View style={ styles.content }>
                { renderScreen() }
            </View>

            <View style={ styles.tabBar }>
                <TouchableOpacity style={ styles.tab } onPress={ () => setCurrentScreen('dashboard') }>
                    <Text style={ currentScreen === 'dashboard' ? styles.activeTab : styles.tabText }>Dashboard</Text>
                </TouchableOpacity>
                <TouchableOpacity style={ styles.tab } onPress={ () => setCurrentScreen('scanner') }>
                    <Text style={ currentScreen === 'scanner' ? styles.activeTab : styles.tabText }>Scan</Text>
                </TouchableOpacity>
                <TouchableOpacity style={ styles.tab } onPress={ () => setCurrentScreen('transactions') }>
                    <Text style={ currentScreen === 'transactions' ? styles.activeTab : styles.tabText }>Transactions</Text>
                </TouchableOpacity>
                <TouchableOpacity style={ styles.tab } onPress={ () => setCurrentScreen('arena') }>
                    <Text style={ currentScreen === 'arena' ? styles.activeTab : styles.tabText }>Arena</Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f5f5f5' },
    content: { flex: 1 },
    tabBar: { flexDirection: 'row', backgroundColor: 'white', borderTopWidth: 1, borderTopColor: '#e0e0e0', paddingBottom: 20, paddingTop: 10 },
    tab: { flex: 1, alignItems: 'center', padding: 10 },
    tabText: { color: '#888', fontSize: 12 },
    activeTab: { color: '#007AFF', fontSize: 12, fontWeight: 'bold' }
});

export default App;
