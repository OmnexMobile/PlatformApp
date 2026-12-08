import { ButtonComponent } from 'components';
import { COLORS } from 'constants/theme-constants';
import React, { useLayoutEffect, useRef, useState } from 'react';
import { Alert, FlatList, KeyboardAvoidingView, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Icon from 'react-native-vector-icons/AntDesign';
import IconI from 'react-native-vector-icons/Ionicons';
import IconM from 'react-native-vector-icons/MaterialCommunityIcons';
import uuid from 'react-native-uuid';
import RNFetchBlob from 'react-native-fetch-blob';
import DocumentPicker from 'react-native-document-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import NoDataFound from '../NoDataFound';
import CameraScreen from './CameraScreen';

const FileUploadScreen = () => {
    const navigation = useNavigation();
    const route = useRoute();
    const { fileList: initialFileList = [], maxLimit = 10, title = '', onSave = () => {} } = route.params || {};

    const [fileList, setFileList] = useState(initialFileList);
    const [showCamer, setShowCamer] = useState(false);
    const [disableBtn, setDisableBtn] = useState(false);

    const skipConfirmRef = useRef(false);
    useLayoutEffect(() => {
        setDisableBtn(fileList?.length >= maxLimit);
    }, [fileList, maxLimit]);

    React.useEffect(() => {
        const unsubscribe = navigation.addListener('beforeRemove', e => {
            if (skipConfirmRef.current) {
                return;
            }
            const hasChanges = JSON.stringify(initialFileList) !== JSON.stringify(fileList);
            if (!hasChanges) return;

            e.preventDefault();
            Alert.alert('Confirm', 'There are unsaved changes. Do you want to save them?', [
                {
                    text: 'No',
                    style: 'cancel',
                    onPress: () => navigation.dispatch(e.data.action),
                },
                {
                    text: 'Yes',
                    onPress: () => {
                        onSave(fileList);
                        navigation.dispatch(e.data.action);
                    },
                },
            ]);
        });
        return unsubscribe;
    }, [navigation, fileList, initialFileList, onSave]);

    const handlePickFile = async () => {
        try {
            const response = await DocumentPicker.pick({
                allowMultiSelection: false,
                type: [DocumentPicker.types.allFiles],
                ...(Platform.OS === 'ios' && {
                    copyTo: 'cachesDirectory',
                }),
            });

            const selectedFile = response[0];

            console.log('Selected File:', selectedFile);

            if (!selectedFile) {
                return;
            }

            if (selectedFile?.size && selectedFile.size <= 5 * 1024 * 1024) {
                let readUri = selectedFile.uri;

                /*
                 * On iOS, when copyTo is used,
                 * use the copied local file if available.
                 */
                if (Platform.OS === 'ios') {
                    const copiedUri = selectedFile.fileCopyUri || selectedFile.localUri;
                    readUri = copiedUri || selectedFile.uri;
                }

                /*
                 * RNFetchBlob requires a filesystem path,
                 * not file://
                 */
                readUri = readUri.replace(/^file:\/\//, '');

                console.log('Read URI:', readUri);

                const base64 = await RNFetchBlob.fs.readFile(readUri, 'base64');

                console.log('Base64 Length:', base64?.length || 0);

                const fileExtension = selectedFile?.name?.split('.').pop()?.toLowerCase() || '';

                const file = {
                    ...selectedFile,
                    id: uuid.v4(),
                    Base64: base64,
                    FileType: fileExtension,
                    FileName: selectedFile?.name,
                    // Keep the original URI
                    uri: selectedFile.uri,
                };

                console.log('Final File:', {
                    id: file.id,
                    FileName: file.FileName,
                    FileType: file.FileType,
                    uri: file.uri,
                    Base64Length: file.Base64?.length || 0,
                });

                setFileList(prev => [...prev, file]);
            } else {
                Alert.alert('Error', 'File size exceeds 5MB limit.');
            }
        } catch (err) {
            if (DocumentPicker.isCancel(err)) {
                console.log('Document picker cancelled');
                return;
            }

            console.log('Pick file error:', err);

            Alert.alert('Error', err?.message || String(err));
        }
    };

    const getMimeType = extension => {
        const mimeTypes = {
            pdf: 'application/pdf',
            doc: 'application/msword',
            docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            xls: 'application/vnd.ms-excel',
            xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            ppt: 'application/vnd.ms-powerpoint',
            pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
            png: 'image/png',
            jpg: 'image/jpeg',
            jpeg: 'image/jpeg',
            gif: 'image/gif',
            txt: 'text/plain',
            mp4: 'video/mp4',
            mp3: 'audio/mpeg',
        };
        return mimeTypes[extension?.toLowerCase()] ?? 'application/octet-stream';
    };

    const openBase64File = async (base64String, fileType, name) => {
        try {
            const ext = fileType?.toLowerCase().replace(/^\./, '') || 'txt';
            const fileName = `${name}.${ext}`;
            const path = `${RNFetchBlob.fs.dirs.CacheDir}/${fileName}`;

            await RNFetchBlob.fs.writeFile(path, base64String, 'base64');

            const exists = await RNFetchBlob.fs.exists(path);
            if (!exists) {
                Alert.alert('Error', 'File could not be created.');
                return;
            }

            if (Platform.OS === 'ios') {
                await RNFetchBlob.ios.openDocument(path);
            } else {
                await RNFetchBlob.android.actionViewIntent(path, getMimeType(ext));
            }
        } catch (error) {
            console.error('File open error:', error);
            Alert.alert('Error', 'Unable to open file.');
        }
    };

    const handleDeletePress = index => {
        const temp = JSON.parse(JSON.stringify(fileList));
        temp.splice(index, 1);
        setFileList(temp);
    };

    const handleSaveFile = () => {
        skipConfirmRef.current = true;
        onSave(fileList);
        navigation.goBack();
    };

    const handleClosePress = () => {
        navigation.goBack();
    };

    const renderFileList = ({ item, index }) => (
        <View key={index + 1} style={[styles.listBox]}>
            <View>
                <Text style={[styles.fileText, { marginRight: 10 }]}>{index + 1}</Text>
            </View>
            <View style={styles.textContainer}>
                <Text style={[styles.fileText]}>{item?.FileName}</Text>
            </View>
            <View style={[styles.iconContainer]}>
                <TouchableOpacity style={[styles.iconBoxStyle]} onPress={() => openBase64File(item.Base64, item.FileType, item?.FileName)}>
                    <IconI name="eye-outline" size={22} color={COLORS.grey} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleDeletePress(index)}>
                    <IconM name="delete-outline" size={22} color={COLORS.ERROR} />
                </TouchableOpacity>
            </View>
        </View>
    );

    if (showCamer) {
        return <CameraScreen visible={showCamer} setShowCamera={setShowCamer} setFileList={setFileList} handleGetImageData={() => {}} />;
    }

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={[styles.container]}>
                <View style={[styles.iconBox]}>
                    <Text style={[styles.titleText]} numberOfLines={1}>
                        Upload File's For {title}{' '}
                    </Text>
                    <TouchableOpacity style={[styles.closeIcon]} onPress={handleClosePress}>
                        <Icon name="close" size={20} color={COLORS.white} />
                    </TouchableOpacity>
                </View>
                {fileList.length ? (
                    <FlatList
                        data={fileList}
                        renderItem={renderFileList}
                        contentContainerStyle={{ marginHorizontal: 10 }}
                        showsVerticalScrollIndicator={false}
                    />
                ) : (
                    <NoDataFound />
                )}
                <View style={[styles.btnContainer]}>
                    <View style={[styles.btnBox]}>
                        <ButtonComponent
                            disabled={disableBtn}
                            textStyle={{ fontSize: 16, fontFamily: 'OpenSans-SemiBold' }}
                            style={{ height: 40, width: '48%' }}
                            onPress={() => setShowCamer(true)}>
                            Camera
                        </ButtonComponent>
                        <ButtonComponent
                            disabled={disableBtn}
                            textStyle={{ fontSize: 16, fontFamily: 'OpenSans-SemiBold' }}
                            style={{ height: 40, width: '48%' }}
                            onPress={handlePickFile}>
                            Upload
                        </ButtonComponent>
                    </View>
                    <ButtonComponent textStyle={{ fontSize: 16, fontFamily: 'OpenSans-SemiBold' }} style={{ height: 40 }} onPress={handleSaveFile}>
                        Save
                    </ButtonComponent>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff', borderRadius: 3 },
    btnContainer: { padding: 10 },
    closeIcon: {
        backgroundColor: COLORS.apptheme,
        height: 30,
        width: 30,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 30,
    },
    iconBox: { flexDirection: 'row', justifyContent: 'space-between', padding: 10, alignItems: 'center' },
    textContainer: { flex: 1, marginEnd: 20 },
    listBox: {
        flex: 1,
        flexDirection: 'row',
        padding: 10,
        alignItems: 'center',
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: COLORS.grey,
    },
    iconContainer: { flexDirection: 'row' },
    iconBoxStyle: { marginEnd: 10 },
    btnBox: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
    fileText: { fontFamily: 'OpenSans-Regular', fontSize: 13, color: COLORS.headerText },
    titleText: { fontFamily: 'OpenSans-Bold', fontSize: 16, color: COLORS.headerText },
});

export default FileUploadScreen;