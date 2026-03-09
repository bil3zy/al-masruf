import React, { useState, useEffect } from 'react';
import { View, Text, Modal, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { ParsedReceipt } from '../services/llm/useReceiptParser';

interface Props
{
    visible: boolean;
    data: ParsedReceipt | null;
    ocrText: string;
    onClose: () => void;
    onSave: (data: ParsedReceipt) => void;
}

export const VerificationModal = ({ visible, data, ocrText, onClose, onSave }: Props) =>
{
    const [form, setForm] = useState<ParsedReceipt | null>(null);

    useEffect(() =>
    {
        if (data) setForm({ ...data });
    }, [data]);

    if (!form) return null;

    const handleSave = () =>
    {
        if (!form.merchant || !form.amount || !form.date)
        {
            Alert.alert('Error', 'Please fill in all required fields (Merchant, Amount, Date)');
            return;
        }
        onSave(form);
    };

    return (
        <Modal visible={ visible } animationType="slide" transparent>
            <View style={ styles.overlay }>
                <View style={ styles.container }>
                    <Text style={ styles.title }>Verify Receipt</Text>

                    <ScrollView style={ styles.scroll }>
                        {/* Merchant */ }
                        <View style={ styles.field }>
                            <Text style={ styles.label }>Merchant</Text>
                            <TextInput
                                style={ styles.input }
                                value={ form.merchant }
                                onChangeText={ t => setForm({ ...form, merchant: t }) }
                                placeholder="Store Name"
                            />
                        </View>

                        {/* Amount */ }
                        <View style={ styles.field }>
                            <Text style={ styles.label }>Amount (LYD)</Text>
                            <TextInput
                                style={ styles.input }
                                value={ String(form.amount || '') }
                                onChangeText={ t => setForm({ ...form, amount: parseFloat(t) || 0 }) }
                                keyboardType="numeric"
                                placeholder="0.00"
                            />
                        </View>

                        {/* Date */ }
                        <View style={ styles.field }>
                            <Text style={ styles.label }>Date (YYYY-MM-DD)</Text>
                            <TextInput
                                style={ styles.input }
                                value={ form.date }
                                onChangeText={ t => setForm({ ...form, date: t }) }
                                placeholder="YYYY-MM-DD"
                            />
                        </View>

                        {/* Category */ }
                        <View style={ styles.field }>
                            <Text style={ styles.label }>Category</Text>
                            <View style={ styles.categoryRow }>
                                { ['Groceries', 'Transport', 'Dining', 'Utilities', 'Shopping'].map(cat => (
                                    <TouchableOpacity
                                        key={ cat }
                                        style={ [styles.catChip, form.category === cat && styles.catChipActive] }
                                        onPress={ () => setForm({ ...form, category: cat }) }
                                    >
                                        <Text style={ [styles.catText, form.category === cat && styles.catTextActive] }>
                                            { cat }
                                        </Text>
                                    </TouchableOpacity>
                                )) }
                            </View>
                            <TextInput
                                style={ [styles.input, { marginTop: 10 }] }
                                value={ form.category }
                                onChangeText={ t => setForm({ ...form, category: t }) }
                                placeholder="Custom Category"
                            />
                        </View>

                    </ScrollView>

                    <View style={ styles.footer }>
                        <TouchableOpacity style={ styles.btnCancel } onPress={ onClose }>
                            <Text style={ styles.btnTextCancel }>Discard</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={ styles.btnSave } onPress={ handleSave }>
                            <Text style={ styles.btnTextSave }>Confirm & Learn</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    container: { backgroundColor: 'white', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, height: '80%' },
    title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20 },
    scroll: { flex: 1 },
    field: { marginBottom: 20 },
    label: { fontSize: 14, color: '#666', marginBottom: 5, fontWeight: '600' },
    input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 12, fontSize: 16 },
    footer: { flexDirection: 'row', gap: 10, marginTop: 20 },
    btnCancel: { flex: 1, padding: 15, borderRadius: 10, backgroundColor: '#f5f5f5', alignItems: 'center' },
    btnSave: { flex: 1, padding: 15, borderRadius: 10, backgroundColor: '#007AFF', alignItems: 'center' },
    btnTextCancel: { color: '#333', fontWeight: '600' },
    btnTextSave: { color: 'white', fontWeight: '600' },
    categoryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    catChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: '#eee' },
    catChipActive: { backgroundColor: '#007AFF' },
    catText: { fontSize: 13, color: '#333' },
    catTextActive: { color: 'white' },
});
