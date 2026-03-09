import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { ModelManager } from '../services/llm/ModelManager';

// Mock models for now, as we only have one implemented
const MODELS = [
    { id: 'llama-3.2-1b-q4', name: 'Llama 3.2 1B (Q4)', filename: 'llama-3.2-1b-quantized.pte' },
    { id: 'llama-3.2-1b-q8', name: 'Llama 3.2 1B (Q8)', filename: 'llama-3.2-1b-q8.pte' }, // Hypothetical
    { id: 'qwen-1.5-0.5b', name: 'Qwen 1.5 0.5B', filename: 'qwen-0.5b.pte' }, // Hypothetical
];

export const Arena = () =>
{
    const [selectedModel, setSelectedModel] = useState<string>(MODELS[0].id);
    const [benchmarkResult, setBenchmarkResult] = useState<string | null>(null);

    const handleRunBenchmark = async () =>
    {
        setBenchmarkResult('Running benchmark...');
        try
        {
            const start = Date.now();
            // Simulate loading/running
            // In real implementation, we'd swap the model path in ModelManager or Context
            await new Promise(resolve => setTimeout(resolve, 2000));
            const duration = Date.now() - start;

            setBenchmarkResult(`Success!\nTime: ${duration}ms\nAccuracy: N/A (Needs Ground Truth)`);
        } catch (e)
        {
            setBenchmarkResult('Failed');
        }
    };

    return (
        <ScrollView style={ styles.container }>
            <Text style={ styles.title }>Model Arena</Text>
            <Text style={ styles.subtitle }>Compare LLM Performance</Text>

            <Text style={ styles.sectionTitle }>Select Model</Text>
            { MODELS.map(m => (
                <TouchableOpacity
                    key={ m.id }
                    style={ [styles.modelCard, selectedModel === m.id && styles.selectedCard] }
                    onPress={ () => setSelectedModel(m.id) }
                >
                    <Text style={ [styles.modelName, selectedModel === m.id && styles.selectedText] }>{ m.name }</Text>
                    <Text style={ styles.filename }>{ m.filename }</Text>
                </TouchableOpacity>
            )) }

            <View style={ styles.actions }>
                <TouchableOpacity style={ styles.btn } onPress={ handleRunBenchmark }>
                    <Text style={ styles.btnText }>Run Benchmark</Text>
                </TouchableOpacity>
            </View>

            { benchmarkResult && (
                <View style={ styles.resultBox }>
                    <Text style={ styles.resultTitle }>Result</Text>
                    <Text>{ benchmarkResult }</Text>
                </View>
            ) }
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f5f5f5', padding: 20 },
    title: { fontSize: 28, fontWeight: 'bold', marginTop: 40 },
    subtitle: { fontSize: 16, color: '#666', marginBottom: 20 },
    sectionTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 10 },
    modelCard: { backgroundColor: 'white', padding: 15, borderRadius: 10, marginBottom: 10, borderWidth: 1, borderColor: '#ddd' },
    selectedCard: { borderColor: '#007AFF', backgroundColor: '#eef6ff' },
    modelName: { fontSize: 16, fontWeight: '600' },
    selectedText: { color: '#007AFF' },
    filename: { fontSize: 12, color: '#999', marginTop: 4 },
    actions: { marginTop: 20 },
    btn: { backgroundColor: '#333', padding: 15, borderRadius: 10, alignItems: 'center' },
    btnText: { color: 'white', fontWeight: 'bold' },
    resultBox: { marginTop: 20, padding: 15, backgroundColor: '#eee', borderRadius: 10 },
    resultTitle: { fontWeight: 'bold', marginBottom: 5 }
});;
