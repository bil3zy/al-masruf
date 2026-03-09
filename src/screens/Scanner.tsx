import React, { useRef, useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { Camera, useCameraDevice, useCameraPermission } from 'react-native-vision-camera';
import { useIntelligenceLoop } from '../services/intelligence/useIntelligenceLoop';
import { VerificationModal } from '../components/VerificationModal';
import { learningService } from '../services/intelligence/LearningService';
import { createTransaction } from '../experiments/databaseTests'; // Reusing for now, should move to TransactionService
import { ParsedReceipt } from '../services/llm/useReceiptParser';

export const Scanner = ({ onScanComplete }: { onScanComplete?: () => void; }) =>
{
    const { hasPermission, requestPermission } = useCameraPermission();
    const device = useCameraDevice('back');
    const camera = useRef<Camera>(null);

    const { processReceipt, status, error } = useIntelligenceLoop();
    const loading = status !== 'idle' && status !== 'done' && status !== 'error';

    const [modalVisible, setModalVisible] = useState(false);
    const [parsedData, setParsedData] = useState<ParsedReceipt | null>(null);
    const [ocrContext, setOcrContext] = useState<string>('');

    useEffect(() =>
    {
        if (!hasPermission) requestPermission();
    }, [hasPermission]);

    const handleCapture = async () =>
    {
        if (!camera.current) return;
        try
        {
            const photo = await camera.current.takePhoto({ flash: 'off' });
            console.log('Photo taken:', photo.path);

            const result = await processReceipt(photo.path);

            if (result.parsed)
            {
                setParsedData(result.parsed as ParsedReceipt);
                setOcrContext(result.ocrText || ''); // We might need to expose OCR text from result more explicitly
                setModalVisible(true);
            } else
            {
                Alert.alert('Error', 'Could not parse receipt');
            }
        } catch (e)
        {
            console.error('Capture failed', e);
            Alert.alert('Error', error || 'Failed to process receipt.');
        }
    };

    const handleSaveVerification = async (correctedData: ParsedReceipt) =>
    {
        try
        {
            setModalVisible(false);

            // 1. Learn from corrections
            if (parsedData)
            {
                await learningService.recordCorrection(parsedData, correctedData, ocrContext);
            }

            // 2. Save transaction
            await createTransaction({
                merchant: correctedData.merchant || 'Unknown',
                amount: correctedData.amount || 0,
                currency: correctedData.currency || 'LYD',
                date: new Date(correctedData.date || Date.now()),
                categoryName: correctedData.category,
                rawOcrText: ocrContext,
                llmConfidence: 1.0 // Verified by user
            });

            // 3. Navigate/Finish
            if (onScanComplete) onScanComplete();

            Alert.alert('Success', 'Transaction saved!');
        } catch (e)
        {
            console.error('Save failed', e);
            Alert.alert('Error', 'Failed to save transaction');
        }
    };

    if (!hasPermission) return <View style={ styles.center }><Text>No Camera Permission</Text></View>;
    if (!device) return <View style={ styles.center }><Text>No Camera Device</Text></View>;

    return (
        <View style={ styles.container }>
            <Camera
                ref={ camera }
                style={ StyleSheet.absoluteFill }
                device={ device }
                isActive={ !modalVisible } // Pause camera when modal is open
                photo={ true }
            />

            { loading && (
                <View style={ styles.loadingOverlay }>
                    <ActivityIndicator size="large" color="#fff" />
                    <Text style={ styles.loadingText }>
                        { status === 'ocr' && 'Reading Text...' }
                        { status === 'parsing' && 'Understanding Receipt...' }
                        { status === 'healing' && 'Self-Healing...' }
                        { status === 'validating' && 'Verifying Data...' }
                    </Text>
                </View>
            ) }

            <View style={ styles.controls }>
                <TouchableOpacity style={ styles.captureBtn } onPress={ handleCapture } disabled={ loading }>
                    <View style={ styles.captureBtnInner } />
                </TouchableOpacity>
            </View>

            <VerificationModal
                visible={ modalVisible }
                data={ parsedData }
                ocrText={ ocrContext }
                onClose={ () => setModalVisible(false) }
                onSave={ handleSaveVerification }
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: 'black' },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    controls: { position: 'absolute', bottom: 50, alignSelf: 'center' },
    captureBtn: {
        width: 70, height: 70, borderRadius: 35, backgroundColor: 'rgba(255,255,255,0.3)',
        justifyContent: 'center', alignItems: 'center',
    },
    captureBtnInner: { width: 60, height: 60, borderRadius: 30, backgroundColor: 'white' },
    loadingOverlay: {
        ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.7)',
        justifyContent: 'center', alignItems: 'center',
    },
    loadingText: { color: 'white', marginTop: 10, fontSize: 16 }
});

