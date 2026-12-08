import { ButtonComponent } from 'components';
import { COLORS } from 'constants/theme-constants';
import { RFPercentage } from 'helpers/utils';
import React, { useEffect, useState } from 'react';
import { Alert, Modal, FlatList, StyleSheet, Text, TouchableOpacity, View, Platform } from 'react-native';
import Icon from 'react-native-vector-icons/AntDesign';
import IconI from 'react-native-vector-icons/Ionicons';
import IconM from 'react-native-vector-icons/MaterialCommunityIcons';
import DocumentPicker from 'react-native-document-picker';
import uuid from 'react-native-uuid';
import RNFetchBlob from 'react-native-fetch-blob';
import FileViewer from 'react-native-file-viewer';
import NoDataFound from '../NoDataFound';
import { showMessage } from 'react-native-flash-message';
import CameraScreen from './CameraScreen';
import { SafeAreaView } from 'react-native-safe-area-context';

const ModalFilePickerWithList = ({
    visible = false,
    onDismiss = () => {},
    selectedData = {},
    masterData = {},
    setSelectedData = () => {},
    infoData = {},
    setInfoData = () => {},
    formType = '',
    showCamer = false,
    setShowCamer = () => {},
}) => {
    const [fileList, setFileList] = useState([]);
    useEffect(() => {
        if (selectedData?.fileList?.length) {
            setFileList(selectedData?.fileList);
        } else {
            setFileList([]);
        }
    }, [selectedData]);
    const handlePickFile = async () => {
        try {
            const response = await DocumentPicker.pick({
                type: [DocumentPicker.types.allFiles],
                allowMultiSelection: false,
                copyTo: 'cachesDirectory',
            });

            const selectedFile = response[0];

            console.log('Selected File:', selectedFile);

            if (!selectedFile) {
                return;
            }

            if (selectedFile?.size && selectedFile.size <= 5 * 1024 * 1024) {
                /*
                 * react-native-document-picker can return:
                 *
                 * uri:
                 * content://...
                 *
                 * fileCopyUri:
                 * file:///...
                 *
                 * Prefer fileCopyUri because it gives us
                 * a locally accessible file.
                 */
                const fileUri = selectedFile.fileCopyUri || selectedFile.uri;

                if (!fileUri) {
                    throw new Error('Unable to access selected file.');
                }

                /*
                 * Remove file:// before passing the path
                 * to RNFetchBlob.
                 */
                const filePath = fileUri.replace(/^file:\/\//, '');

                console.log('File URI:', fileUri);
                console.log('File Path:', filePath);

                /*
                 * Read file as Base64
                 */
                const base64 = await RNFetchBlob.fs.readFile(filePath, 'base64');

                console.log('Base64 Length:', base64?.length || 0);

                const fileExtension = selectedFile?.name?.split('.').pop()?.toLowerCase() || '';

                const file = {
                    ...selectedFile,

                    id: uuid.v4(),

                    Base64: base64,

                    FileType: fileExtension,

                    FileName: selectedFile?.name,

                    // Keep the accessible URI
                    uri: fileUri,
                };

                console.log('Final Selected File:', {
                    id: file.id,
                    FileName: file.FileName,
                    FileType: file.FileType,
                    uri: file.uri,
                    Base64Length: file.Base64?.length || 0,
                });

                setFileList(prev => [...prev, file]);
            } else {
                showMessage({
                    message: 'File size exceeds 5MB limit.',
                    backgroundColor: COLORS.ERROR,
                    color: COLORS.white,
                    duration: 1500,
                    statusBarHeight: 40,
                    icon: 'danger',
                    position: 'right',
                    style:
                        Platform.OS === 'ios'
                            ? {
                                  height: 90,
                                  alignItems: 'flex-end',
                              }
                            : {},
                });
            }
        } catch (err) {
            /*
             * react-native-document-picker cancellation
             */
            if (DocumentPicker.isCancel(err)) {
                console.log('Document picker cancelled');
                return;
            }

            console.log('Document Picker Error:', err);

            showMessage({
                message: err?.message || 'Unable to select file.',
                backgroundColor: COLORS.ERROR,
                color: COLORS.white,
                duration: 1500,
                statusBarHeight: 40,
                icon: 'danger',
                position: 'right',
                style:
                    Platform.OS === 'ios'
                        ? {
                              height: 90,
                              alignItems: 'flex-end',
                          }
                        : {},
            });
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
        console.log('openBase64File', base64String, fileType, name);
        try {
            const ext = fileType?.toLowerCase() || 'txt';
            const fileName = `${name}.${ext}`;
            const path = `${RNFetchBlob.fs.dirs.CacheDir}/${fileName}`;

            // Write the base64 string to a file
            await RNFetchBlob.fs.writeFile(path, base64String, 'base64');

            // Verify file written successfully
            const exists = await RNFetchBlob.fs.exists(path);
            if (!exists) {
                Alert.alert('Error', 'File could not be created.');
                return;
            }

            if (Platform.OS === 'ios') {
                // iOS - open document directly
                await RNFetchBlob.ios.openDocument(path);
            } else {
                // Android - open with intent using MIME type
                await RNFetchBlob.android.actionViewIntent(path, getMimeType(ext));
            }
        } catch (error) {
            console.error('File open error:', error);
            Alert.alert('Error', 'Unable to open file.');
        }
    };
    const handleDeletePress = index => {
        let temp = JSON.parse(JSON.stringify(fileList));
        temp.splice(index, 1);
        setFileList(temp);
    };
    const handleSaveFile = () => {
        const updatedObj = {
            ...selectedData,
            fileList: fileList,
        };
        const { VariableCharacteristics, AttributeCharacteristics } = infoData;
        const characteristicsList = formType === 'number' ? VariableCharacteristics : AttributeCharacteristics;
        const index = characteristicsList.findIndex(obj => obj?.intCCharacteristicId === selectedData?.intCCharacteristicId);
        const newCharacteristicsList = [...characteristicsList];
        if (index !== -1) {
            newCharacteristicsList[index] = updatedObj;
        }
        setSelectedData(updatedObj);
        setInfoData(pre => ({
            ...pre,
            [formType === 'number' ? 'VariableCharacteristics' : 'AttributeCharacteristics']: newCharacteristicsList,
        }));
        onDismiss();
    };
    const renderFileList = ({ item, index }) => {
        return (
            <View key={index + 1} style={[styles.listBox]}>
                <View>
                    <Text style={[styles.fileText, { marginRight: 10 }]}>{index + 1}</Text>
                </View>
                <View style={styles.textContainer}>
                    <Text style={[styles.fileText]}>{item?.name}</Text>
                </View>
                <View style={[styles.iconContainer]}>
                    <TouchableOpacity
                        style={[styles.iconBoxStyle]}
                        onPress={() => {
                            openBase64File(item.Base64, item.FileType, item?.FileName);
                        }}>
                        <IconI name="eye-outline" size={22} color={COLORS.grey} />
                    </TouchableOpacity>
                    <TouchableOpacity
                        onPress={() => {
                            handleDeletePress(index);
                        }}>
                        <IconM name="delete-outline" size={22} color={COLORS.ERROR} />
                    </TouchableOpacity>
                </View>
            </View>
        );
    };
    const handleCameraPress = () => {
        setShowCamer(true);
    };
    return (
        <Modal visible={visible} onDismiss={onDismiss} onRequestClose={onDismiss} contentContainerStyle={[styles.modalContainer]}>
            <SafeAreaView style={{ flex: 1 }}>
                {Boolean(showCamer) ? (
                    <CameraScreen visible={showCamer} setShowCamera={setShowCamer} setFileList={setFileList} handleGetImageData={fileData => {}} />
                ) : (
                    <View style={[styles.container]}>
                        <View style={[styles.iconBox]}>
                            <TouchableOpacity style={[styles.closeIcon]} onPress={onDismiss}>
                                <Icon name="close" size={20} color={COLORS.white} />
                            </TouchableOpacity>
                        </View>
                        {Boolean(fileList.length) ? (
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
                                    textStyle={{ fontSize: 16, fontFamily: 'OpenSans-SemiBold' }}
                                    style={{ height: 40, width: '48%' }}
                                    onPress={() => {
                                        handleCameraPress();
                                    }}>
                                    Camera
                                </ButtonComponent>
                                <ButtonComponent
                                    textStyle={{ fontSize: 16, fontFamily: 'OpenSans-SemiBold' }}
                                    style={{ height: 40, width: '48%' }}
                                    onPress={handlePickFile}>
                                    Upload
                                </ButtonComponent>
                            </View>

                            <ButtonComponent
                                textStyle={{ fontSize: 16, fontFamily: 'OpenSans-SemiBold' }}
                                style={{ height: 40 }}
                                onPress={handleSaveFile}>
                                Save
                            </ButtonComponent>
                        </View>
                    </View>
                )}
            </SafeAreaView>
        </Modal>
    );
};

const styles = StyleSheet.create({
    modalContainer: {
        flex: 1,
        flexDirection: 'row',
        justifyContent: 'center',
        backgroundColor: '#fff',
    },
    container: {
        flex: 1,
        backgroundColor: '#fff',
        borderRadius: 3,
    },
    btnContainer: {
        padding: 10,
    },
    closeIcon: {
        backgroundColor: COLORS.apptheme,
        height: 30,
        width: 30,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 30,
    },
    iconBox: {
        alignItems: 'flex-end',
        padding: 5,
    },
    textContainer: {
        flex: 1,
        marginEnd: 20,
    },
    listBox: {
        flex: 1,
        flexDirection: 'row',
        padding: 10,
        alignItems: 'center',
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: COLORS.grey,
    },
    fileText: {
        fontFamily: 'OpenSans-SemiBold',
        fontSize: 14,
        color: COLORS.black,
    },
    iconContainer: {
        flexDirection: 'row',
    },
    iconBoxStyle: {
        marginEnd: 10,
    },
    btnBox: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 10,
    },
});

export default ModalFilePickerWithList;