import { isIphoneX } from 'react-native-iphone-x-helper';
import { Platform, StatusBar, Dimensions, Alert, Linking, LogBox } from 'react-native';
import FlashMessage, { showMessage } from 'react-native-flash-message';
import JailMonkey from 'jail-monkey';
import moment from 'moment';
import { COLORS, SPACING } from 'constants/theme-constants';
import useTheme from 'theme/useTheme';
import { DATE_FORMAT, IMAGE_UPLOAD_STATUS, INPUTS_CONSTANTS, LOCAL_STORAGE_VARIABLES, TOAST_STATUS } from 'constants/app-constant';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { check, request, openSettings, PERMISSIONS, RESULTS } from 'react-native-permissions';
import InAppBrowser from 'react-native-inappbrowser-reborn';
import { getInspectionCountByUserAndSite, getInspectionDataByUserAndSite } from 'store/database/inspectStorage';
import localStorage from 'global/localStorage';
import ApiUrl from 'global/ApiUrl';
import { useDispatch } from 'react-redux';
import { getApp } from '@react-native-firebase/app';
import {
    getMessaging,
    requestPermission,
    getToken,
    getAPNSToken,
    isDeviceRegisteredForRemoteMessages,
    registerDeviceForRemoteMessages,
    hasPermission,
} from '@react-native-firebase/messaging';

LogBox.ignoreLogs(['Require cycle:']);

export const getAvatarInitials = textString => {
    if (!textString) return '';
    const text = textString.trim();
    const textSplit = text.split(' ');
    if (textSplit.length <= 1) return text.charAt(0);
    const initials = textSplit[0].charAt(0) + textSplit[textSplit.length - 1].charAt(0);
    return initials;
};

//
// ─── JAIL MONKEY VARIABLES ──────────────────────────────────────────────────────
//
export const isJailBroken = JailMonkey.isJailBroken();
export const canMockLocation = JailMonkey.canMockLocation();
export const trustFall = JailMonkey.trustFall();

//
// ─── ACTION CREATORS ────────────────────────────────────────────────────────────
//
export const createAction = module => ({
    REQUEST: `${module}_REQUEST`,
    LOADING: `${module}_LOADING`,
    SUCCESS: `${module}_SUCCESS`,
    ERROR: `${module}_ERROR`,
    RESET: `${module}_RESET`,
    SET_DATA: `${module}_SET_DATA`,
});

// export const objToQs = params =>
//     Object.keys(params)
//         .map(key => key + '=' + params[key])
//         .join('&');

export const objToQs = params =>
    Object.keys(params)
        .filter(key => params[key] !== '' && params[key] !== undefined)
        .map(key => key + '=' + params[key])
        .join('&');

export const successMessage = (messageOrConfig, descriptionOrPosition, position = 'top') => {
    const isPositionValue = value =>
        (typeof value === 'string' && ['top', 'bottom', 'center'].includes(value)) || (value && typeof value === 'object');

    let message = 'Success';
    let description = '';
    let finalPosition = position;
    let duration = 1500;

    if (messageOrConfig && typeof messageOrConfig === 'object') {
        message = messageOrConfig.message || 'Success';
        description = messageOrConfig.description || '';
        finalPosition = messageOrConfig.position || position;
        duration = messageOrConfig.duration || 1500;
    } else if (isPositionValue(descriptionOrPosition)) {
        // Legacy usage: successMessage('Saved successfully', 'bottom')
        description = `${messageOrConfig || ''}`;
        finalPosition = descriptionOrPosition;
    } else if (typeof descriptionOrPosition === 'string' && descriptionOrPosition.length > 0) {
        // Title + description usage: successMessage('Loading...', 'setting up...')
        message = `${messageOrConfig || 'Success'}`;
        description = descriptionOrPosition;
    } else {
        // Default usage: successMessage('Saved successfully')
        description = `${messageOrConfig || ''}`;
    }

    return showMessage({
        message,
        description,
        type: 'success',
        backgroundColor: COLORS.fiBgColor,
        color: COLORS.white,
        duration,
        position: finalPosition === 'top' ? { top: 60 } : finalPosition || 'bottom',
        style: {
            borderRadius: SPACING.NORMAL,
            margin: SPACING.SMALL,
        },
    });
};

export const showErrorMessage = (message, position = 'top') => {
    const normalizedMessage =
        typeof message === 'string' ? message.trim() : message?.message || message?.Message || message?.error || message?.Error || '';

    return showMessage({
        message: 'Error',
        description: normalizedMessage || 'Something Went Wrong.',
        type: 'danger',
        backgroundColor: FlashMessage.ColorTheme.danger,
        color: COLORS.white,
        duration: 1500,
        position: position === 'top' ? { top: 60 } : position ? position : 'bottom',
        style: {
            borderRadius: SPACING.NORMAL,
            margin: SPACING.SMALL,
        },
    });
};

export const showWarningMessage = ({ message, position = 'top' }) =>
    showMessage({
        message: 'Warning',
        description: message,
        type: 'Warning',
        backgroundColor: FlashMessage.ColorTheme.danger,
        color: COLORS.white,
        duration: 1500,
        position: position === 'top' ? { top: 60 } : position ? position : 'bottom',
        style: {
            borderRadius: SPACING.NORMAL,
            margin: SPACING.SMALL,
        },
    });

// problem solver
export const toast = (title = 'Success', desc = 'Successfully Saved', type = TOAST_STATUS.SUCCESS, duration = 2500, position = 'bottom') => {
    const message = title ? title : type === TOAST_STATUS.SUCCESS ? 'Success' : 'Error';
    return showMessage({
        type,
        message,
        description: desc,
        backgroundColor: type === TOAST_STATUS.SUCCESS ? COLORS.success : FlashMessage.ColorTheme.danger,
        color: COLORS.white,
        duration,
        position,
        style: {
            borderRadius: SPACING.NORMAL,
            margin: SPACING.SMALL,
        },
    });
};

// Responsive font size
export function RFPercentage(percent) {
    const { height, width } = Dimensions.get('window');
    const standardLength = width > height ? width : height;
    const offset = width > height ? 0 : Platform.OS === 'ios' ? 78 : StatusBar.currentHeight; // iPhone X style SafeAreaView size in portrait
    const deviceHeight = isIphoneX() || Platform.OS === 'android' ? standardLength - offset : standardLength;
    const heightPercent = (percent * deviceHeight) / 100;
    return Math.round(heightPercent);
}

// guideline height for standard 5" device screen is 680
export function RFValue(fontSize, standardScreenHeight = 680) {
    const { height, width } = Dimensions.get('window');
    const standardLength = width > height ? width : height;
    const offset = width > height ? 0 : Platform.OS === 'ios' ? 78 : StatusBar.currentHeight; // iPhone X style SafeAreaView size in portrait

    const deviceHeight = isIphoneX() || Platform.OS === 'android' ? standardLength - offset : standardLength;

    const heightPercent = (fontSize * deviceHeight) / standardScreenHeight;
    return Math.round(heightPercent);
}

export const getElevation = () => {
    const { theme } = useTheme();
    return {
        shadowColor: '#000',
        shadowOffset: {
            width: 5,
            height: 2,
        },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        elevation: 5,
        backgroundColor: theme.mode.backgroundColor,
    };
};

export const formReq = request => {
    var formData = new FormData();
    const transformedData = Object.entries(request).map(([key, value]) => ({ key, value }));
    transformedData.map(({ key, value }) => formData.append(key, value));
    return formData;
};

export const requestAllPermissionsOnce = async () => {
    const alreadyAsked = await AsyncStorage.getItem('permissionsAskedOnce');
    if (alreadyAsked === 'true') return;

    const androidPermissions = [];

    // Check Android version
    const sdkVersion = parseInt(Platform.Version, 10);

    if (sdkVersion < 30) {
        androidPermissions.push(PERMISSIONS.ANDROID.WRITE_EXTERNAL_STORAGE);
    }

    androidPermissions.push(PERMISSIONS.ANDROID.CAMERA, PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION);

    const permissionsToRequest = Platform.select({
        ios: [PERMISSIONS.IOS.PHOTO_LIBRARY_ADD_ONLY, PERMISSIONS.IOS.CAMERA, PERMISSIONS.IOS.LOCATION_WHEN_IN_USE],
        android: androidPermissions,
    });

    let allGranted = true;

    for (const permission of permissionsToRequest) {
        const status = await check(permission);

        if (status === RESULTS.GRANTED) continue;

        if (status === RESULTS.BLOCKED) {
            Alert.alert('Permission Blocked', 'Some permissions are blocked. Please enable them in device Settings.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Open Settings', onPress: () => openSettings() },
            ]);
            allGranted = false;
            continue;
        }

        const result = await request(permission);

        if (result !== RESULTS.GRANTED) {
            Alert.alert('Permission Denied', `App needs permission: ${permission.split('.').pop()} to function properly.`);
            allGranted = false;
        }
    }
    if (allGranted) {
        await AsyncStorage.setItem('permissionsAskedOnce', 'true');
    }
};

export function convertStringToHTML(htmlString) {
    // Create a map of HTML entities and their corresponding characters
    const entitiesMap = {
        '&lt;': '<',
        '&gt;': '>',
        '&quot;': '"',
        '&amp;': '&',
        '&apos;': "'",
        '&cent;': '¢',
        '&pound;': '£',
        '&yen;': '¥',
        '&euro;': '€',
        '&copy;': '©',
        '&reg;': '®',
        '&nbsp;': ' ',
        '&iexcl;': '¡',
        '&laquo;': '«',
        '&raquo;': '»',
        '&middot;': '·',
        '&para;': '¶',
        '&sect;': '§',
        '&trade;': '™',
    };

    // Use a regular expression to replace all entities in the map
    const decodedString = htmlString.replace(/&[a-zA-Z]+;/g, match => entitiesMap[match] || match);

    return decodedString;
}

export const isHTML = str => {
    // Regular expression to match HTML tags
    const htmlRegex = /<\/?[a-z][\s\S]*>/i;
    return htmlRegex.test(str);
};

export const openLink = async (link = '', color = '#fff') => {
    try {
        const url = link;
        if (await InAppBrowser.isAvailable()) {
            const result = await InAppBrowser.open(url, {
                // iOS Properties
                dismissButtonStyle: 'cancel',
                preferredBarTintColor: color,
                preferredControlTintColor: 'white',
                readerMode: false,
                animated: true,
                modalPresentationStyle: 'fullScreen',
                modalTransitionStyle: 'coverVertical',
                modalEnabled: true,
                enableBarCollapsing: false,
                // Android Properties
                showTitle: true,
                toolbarColor: color,
                secondaryToolbarColor: 'black',
                navigationBarColor: 'black',
                navigationBarDividerColor: 'white',
                enableUrlBarHiding: true,
                enableDefaultShare: true,
                forceCloseOnRedirection: false,
                // Specify full animation resource identifier(package:anim/name)
                // or only resource name(in case of animation bundled with app).
                animations: {
                    startEnter: 'slide_in_right',
                    startExit: 'slide_out_left',
                    endEnter: 'slide_in_left',
                    endExit: 'slide_out_right',
                },
                headers: {
                    'my-custom-header': 'my custom header value',
                },
            });
            // await this.sleep(800);
            // Alert.alert(JSON.stringify(result));
        } else Linking.openURL(url);
    } catch (error) {
        // Alert.alert(error.message);
    }
};

export const getDisplayValue = (columnValue, columnData, rowData, timeSettings) => {
    columnData?.Type === INPUTS_CONSTANTS.DATE_PICKER && console.log('columnData?.Type', columnData?.Type, columnValue, columnData);
    switch (columnData?.Type) {
        case INPUTS_CONSTANTS.FILE_UPLOAD:
            return rowData?.Attachment || columnValue || '---';

        case INPUTS_CONSTANTS.DATE_PICKER:
            return columnValue ? moment(columnValue, DATE_FORMAT.MM_DD_YYYY).format(DATE_FORMAT[timeSettings || 'DD/MM/YYYY']) : '---';

        default:
            if (rowData?.UploadStatus === IMAGE_UPLOAD_STATUS.InProgress) {
                return 'Upload in progress';
            }
            return columnValue ?? '---';
    }
};
// export const getICList = async (userId, siteId, online = true) => {
//     const OpList = await getInspectionDataByUserAndSite(userId, siteId);
//     const completedList = OpList?.filter(item => item?.status === 'Completed' || item?.status === 'In Progress');
//     const ICAPIURL = await localStorage.getData(LOCAL_STORAGE_VARIABLES.IC_API_URL);
//     let apiData;
//     if (online) {
//         const formData = new FormData();
//         formData.append('userId', userId);
//         formData.append('siteId', siteId);
//         try {
//             const res = await fetch(`${ICAPIURL}${ApiUrl.ICTABCOUNT}`, {
//                 method: 'POST',
//                 body: formData, // No need to set headers; fetch auto-sets multipart boundary
//             });
//             const data = await res.json();
//             apiData = data?.Data;
//         } catch (error) {
//             console.error('Fetch Error:', error);
//         }
//     } else {
//         const countIC = await AsyncStorage.getItem('countIC');
//         const data = JSON.parse(countIC);
//         apiData = {
//             InspectionSchedule: data?.inspection,
//             SearchInspection: data?.search,
//             SupervisorSchedule: data?.supervisor,
//         };
//     }
//     const OverAllCount = {
//         inspection: apiData?.InspectionSchedule || 0, // api data need to add
//         search: apiData?.SearchInspection || 0, // api data need to add
//         completed: completedList?.length || 0,
//         operatorList: OpList?.length || 0,
//         supervisor: apiData?.SupervisorSchedule || 0,
//     };
//     AsyncStorage.setItem('countIC', JSON.stringify(OverAllCount));
// };
export const getICList = async (userId, siteId, online = true) => {
    console.log(userId, siteId,'apiDatautils')
    const OpList = await getInspectionDataByUserAndSite(userId, siteId);
    const opddlist = await getInspectionCountByUserAndSite(userId, siteId);
    const completedList = OpList?.filter(item => item?.status === 'Completed');
    const ICAPIURL = await localStorage.getData(LOCAL_STORAGE_VARIABLES.IC_API_URL);
    let apiData;
    if (online) {
        const formData = new FormData();
        formData.append('userId', userId);
        formData.append('siteId', siteId);
        // formData.append('LanguageID', 1);
        // formData.append('StartDate', moment(startDate).format('MM/DD/YYYY'));
        // formData.append('EndDate', moment(endDate).format('MM/DD/YYYY'));
        try {
            const res = await fetch(`${ICAPIURL}${ApiUrl.IC_LIST_COUNT}`, {
                method: 'POST',
                body: formData, // No need to set headers; fetch auto-sets multipart boundary
            });
            const data = await res.json();
            console.log('IC_LIST_COUNT', data);
            apiData = {
                InspectionSchedule: data?.Data?.InspectionSchedule || 0,
                SearchInspection: data?.Data?.SearchInspection || 0,
                SupervisorSchedule: data?.Data?.SupervisorSchedule || 0,
            };
        } catch (error) {
            console.error('Fetch Error:', error);
        }
    } else {
        const countIC = await AsyncStorage.getItem('countIC');
        const data = JSON.parse(countIC);
        apiData = {
            InspectionSchedule: data?.inspection,
            SearchInspection: data?.search,
            SupervisorSchedule: data?.supervisor,
        };
    }
    const OverAllCount = {
        inspection: apiData?.InspectionSchedule || 0, // api data need to add
        search: apiData?.SearchInspection || 0, // api data need to add
        completed: completedList?.length || 0,
        operatorList: opddlist?.total || 0,
        supervisor: apiData?.SupervisorSchedule || 0,
    };
    console.log('apiDatautils', OverAllCount, OpList?.length, completedList?.length, apiData, opddlist);

    AsyncStorage.setItem('countIC', JSON.stringify(OverAllCount));
};
export const getICSettingsData = async (userId, siteId) => {
    const APIURL = await localStorage.getData(LOCAL_STORAGE_VARIABLES.IC_API_URL);
    const newFormData = new FormData();
    newFormData.append('UserID', userId);
    newFormData.append('SiteID', siteId);
    try {
        const res = await fetch(`${APIURL}${ApiUrl.IC_SETTINGS}`, {
            method: 'POST',
            body: newFormData,
        });

        const data = await res.json();
        if (data?.Success) {
            const settings = {
                ...data?.Data?.[0],
            };
            return settings;
        }
    } catch (error) {
        console.error('Fetch Error:', error);
        return {};
    }
};
// export const getICSettingsData = async (userId, siteId) => {
//     const APIURL = await localStorage.getData(LOCAL_STORAGE_VARIABLES.IC_API_URL);
//     const newFormData = new FormData();
//     newFormData.append('UserID', userId);
//     newFormData.append('SiteID', siteId);
//     try {
//         const res = await fetch(`${APIURL}${ApiUrl.IC_SETTINGS}`, {
//             method: 'POST',
//             body: newFormData,
//         });

//         const data = await res.json();
//         if (data?.Success) {
//             const settings = {
//                 ...data?.Data?.[0],
//             };
//             return settings;
//         }
//     } catch (error) {
//         console.error('Fetch Error:', error);
//         return {};
//     }
// };
export async function requestNotificationPermission() {
    const firebaseApp = getApp();
    const messaging = getMessaging(firebaseApp);
    let permissionRequestInFlight = null;
    // --- 1. ANDROID 13+ ---
    if (Platform.OS === 'android' && Platform.Version >= 33) {
        const androidPermission = 'android.permission.POST_NOTIFICATIONS';
        let status = await check(androidPermission);

        if (status === RESULTS.DENIED) {
            status = await request(androidPermission);
        }

        if (status === RESULTS.GRANTED) {
            console.log('✅ Android Notification Permission Granted');
            const token = await getToken(messaging);
            console.log('FCM Token:', token);
            return true;
        }

        if (status === RESULTS.BLOCKED) {
            Alert.alert('Notifications Disabled', 'Enable notifications from settings.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Open Settings', onPress: openSettings },
            ]);
        }
        return false;
    }

    // if (Platform.OS === 'ios') {
    //     try {
    //         // ✅ Always force register — skip the isRegistered check entirely
    //         await registerDeviceForRemoteMessages(messaging);
    //         console.log('✅ Device registered for remote messages', messaging);

    //         const authStatus = await requestPermission(messaging);
    //         const enabled = authStatus === 1 || authStatus === 2;
    //         console.log('iOS Permission Status:', authStatus);

    //         if (!enabled) {
    //             Alert.alert('Notifications Disabled', 'Please enable notifications in settings.', [
    //                 { text: 'Cancel', style: 'cancel' },
    //                 { text: 'Open Settings', onPress: openSettings },
    //             ]);
    //             return false;
    //         }

    //         // ✅ Wait for APNS token with a retry loop (can take a moment on real devices)
    //         let apnsToken = null;
    //         let retries = 0;
    //         while (!apnsToken && retries < 5) {
    //             apnsToken = await getAPNSToken(messaging);
    //             if (!apnsToken) {
    //                 await new Promise(res => setTimeout(res, 1000)); // wait 1s
    //                 retries++;
    //             }
    //         }

    //         if (!apnsToken) {
    //             console.warn('❌ APNS token still null after retries — cannot get FCM token on iOS');
    //             return false; // Don't proceed if APNS token never arrived
    //         }

    //         console.log('✅ APNS Token:', apnsToken);

    //         const fcmToken = await getToken(messaging);
    //         console.log('✅ FCM Token:', fcmToken);

    //         return true;
    //     } catch (error) {
    //         console.error('❌ iOS Notification Setup Error:', error);
    //         return false;
    //     }
    // }
    if (Platform.OS === 'ios') {
    try {
        // Check current status first — avoids re-triggering requestAuthorization
        // when it's already been determined (granted or denied).
        const currentStatus = await hasPermission(messaging); // messaging().hasPermission()
        let authStatus = currentStatus;

        const alreadyEnabled = currentStatus === 1 || currentStatus === 2;

        if (!alreadyEnabled) {
            authStatus = await requestPermission(messaging);
        }

        const enabled = authStatus === 1 || authStatus === 2;
        console.log('iOS Permission Status:', authStatus);

        if (!enabled) {
            Alert.alert('Notifications Disabled', 'Please enable notifications in settings.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Open Settings', onPress: openSettings },
            ]);
            return false;
        }

        await registerDeviceForRemoteMessages(messaging);
        console.log('✅ Device registered for remote messages');

        let apnsToken = null;
        let retries = 0;
        while (!apnsToken && retries < 5) {
            apnsToken = await getAPNSToken(messaging);
            if (!apnsToken) {
                await new Promise(res => setTimeout(res, 1000));
                retries++;
            }
        }

        if (!apnsToken) {
            console.warn('❌ APNS token still null after retries');
            return false;
        }

        const fcmToken = await getToken(messaging);
        console.log('✅ FCM Token:', fcmToken);
        return true;
    } catch (error) {
        console.error('❌ iOS Notification Setup Error:', error);
        return false;
    }
}
    // --- 3. ANDROID < 13 ---
    console.log('✅ Older Android: Permission auto granted');
    const token = await getToken(messaging);
    console.log('FCM Token:', token);

    return true;
}

const calRound = (num, decimals = 4) => {
    return Number(num.toFixed(decimals));
};
export const calculateCapability = (actualValues, lsl, usl) => {
    const n = actualValues.length;

    // --- Mean ---
    const mean = n > 0 ? actualValues.reduce((sum, v) => sum + v, 0) / n : 0;

    // --- Overall Std Dev (sample std dev, n-1) -> Pp/Ppk ---
    const sumSqDiff = actualValues.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0);
    const stdDevOverall = n > 1 ? Math.sqrt(sumSqDiff / (n - 1)) : 0;

    // --- Moving Range Std Dev -> Cp/Cpk ---
    const movingRanges = [];
    for (let i = 1; i < n; i++) {
        movingRanges.push(Math.abs(actualValues[i] - actualValues[i - 1]));
    }
    const mrBar = movingRanges.length > 0 ? movingRanges.reduce((sum, v) => sum + v, 0) / movingRanges.length : 0;

    const d2 = 1.128; // constant for moving range of 2 consecutive points
    const stdDevShortTerm = mrBar / d2;

    // --- Guard against divide-by-zero ---
    const safeOverall = stdDevOverall === 0 ? null : stdDevOverall;
    const safeShortTerm = stdDevShortTerm === 0 ? null : stdDevShortTerm;

    const pp = safeOverall ? (usl - lsl) / (6 * safeOverall) : null;
    const ppk = safeOverall ? Math.min((usl - mean) / (3 * safeOverall), (mean - lsl) / (3 * safeOverall)) : null;

    const cp = safeShortTerm ? (usl - lsl) / (6 * safeShortTerm) : null;
    const cpk = safeShortTerm ? Math.min((usl - mean) / (3 * safeShortTerm), (mean - lsl) / (3 * safeShortTerm)) : null;

    return {
        sampleSize: n,
        mean: calRound(mean),
        stdDevOverall: calRound(stdDevOverall),
        stdDevShortTerm: calRound(stdDevShortTerm),
        pp: pp !== null ? calRound(pp) : null,
        ppk: ppk !== null ? calRound(ppk) : null,
        cp: cp !== null ? calRound(cp) : null,
        cpk: cpk !== null ? calRound(cpk) : null,
    };
};
