import React from 'react';
import { Image, ImageBackground, LayoutAnimation, Platform, StyleSheet, TouchableOpacity, View } from 'react-native';
import { RFPercentage } from 'react-native-responsive-fontsize';
import { IMAGES } from 'assets/images';
import { AnimatableView, GradientButton, IconComponent, ImageComponent, KeyboardAwareScrollViewComponent, TextComponent } from 'components';
import SelectLanguage from 'components/select-language';
import strings from 'config/localization';
import { APP_VARIABLES, FONT_TYPE, ICON_TYPE, OPACITY_ANIMATION, OPACITY_TRANSLATE_Y_ANIMATION, ROUTES } from 'constants/app-constant';
import { COLORS, FONT_SIZE, SPACING } from 'constants/theme-constants';
import useTheme from 'theme/useTheme';
import LoginInput from './login-input';
import { RFValue } from 'helpers/utils';

const LoginPresentational = ({
    selectLanguageModal,
    setSelectLanguageModal,
    handleInputChange,
    handleSubmit,
    loginDetails,
    navigation,
    isRegistered,
    loginLogo,
    ssoConfigs,
    loginWithSSO,
    selectedLoginType,
    setSelectedLoginType,
}) => {
    console.log(loginDetails?.loggingIn,'loginDetails?.loggingIn')
    const LOGIN_TYPE = ssoConfigs?.clientId && ssoConfigs?.SSOActive ? [APP_VARIABLES.SSO, APP_VARIABLES.EWQIMS] : [APP_VARIABLES.EWQIMS];
    const { theme } = useTheme();
    return (
        <View style={{ flex: 1, backgroundColor: COLORS.white }}>
            {Platform.OS === 'ios' ? (
                <View style={{ padding: SPACING.MEDIUM, flexDirection: 'row' }} />
            ) : (
                <View style={{ padding: SPACING.NORMAL, flexDirection: 'row' }} />
            )}
            {/* need image with transparent background */}
            <ImageComponent resizeMode="stretch" style={styles.backgroundImage} source={IMAGES.loginBackground} />
            <KeyboardAwareScrollViewComponent keyboardShouldPersistTaps="always" style={{ flex: 1, backgroundColor: COLORS.transparent }}>
                <AnimatableView
                    style={[styles.translateIcon, { backgroundColor: theme.colors.primaryThemeColor }]}
                    delay={1000}
                    animationConfig={OPACITY_ANIMATION}>
                    <TouchableOpacity activeOpacity={0.8} style={styles.icon} onPress={() => navigation.navigate(ROUTES.GLOBAL_REGISTER)}>
                        {/* <TouchableOpacity activeOpacity={0.8} style={styles.icon} onPress={() => setSelectLanguageModal(true)}> */}
                        <IconComponent name={'setting'} type={ICON_TYPE.AntDesign} color={COLORS.white} size={FONT_SIZE.LARGE} />
                    </TouchableOpacity>
                </AnimatableView>
                <AnimatableView animationConfig={OPACITY_TRANSLATE_Y_ANIMATION} style={styles.topArea}>
                    {/* {Boolean(loginLogo?.length) ? (
                        <Image source={{ uri: `data:image/jpeg;base64,${loginLogo}` }} style={{ height: RFPercentage(10), width: '100%' }} resizeMode="contain" />
                    ) : (
                        <ImageComponent source={IMAGES.omnexLogo} resizeMode="contain" style={{ height: RFPercentage(10), width: '100%' }} />
                    )} */}
                    <ImageComponent source={IMAGES.EQMS_Logo} resizeMode="contain" style={{ height: RFPercentage(10), width: '100%' }} />
                </AnimatableView>
                <AnimatableView animationConfig={OPACITY_TRANSLATE_Y_ANIMATION} delay={500} style={styles.formSection}>
                    {/* <LoginInput {...{ placeholder: strings.Username, name: 'username', onChangeText: handleInputChange }} />
                    <LoginInput
                        {...{
                            placeholder: strings.Password,
                            name: 'password',
                            type: 'password',
                            onChangeText: handleInputChange,
                            returnKeyType: 'done',
                            onSubmitEditing: () => loginDetails?.username?.length > 1 && loginDetails?.password?.length > 1 && handleSubmit(),
                        }}
                    />
                    <GradientButton
                        loading={loginDetails?.loggingIn}
                        disabled={!(loginDetails?.username?.length > 1 && loginDetails?.password?.length > 1)}
                        onPress={handleSubmit}>
                        {strings.Login}
                    </GradientButton> */}
                    <View
                        style={{
                            flexDirection: 'row',
                            justifyContent: 'center',
                            paddingBottom: SPACING.NORMAL,
                        }}>
                        {ssoConfigs?.clientId &&
                            ssoConfigs?.SSOActive &&
                            LOGIN_TYPE?.map((type, index) => (
                                <TouchableOpacity
                                    activeOpacity={1}
                                    onPress={() => {
                                        setSelectedLoginType(type);
                                    }}
                                    key={index}
                                    style={{
                                        flexDirection: 'row',
                                        alignItems: 'center',
                                        marginRight: SPACING.NORMAL,
                                    }}>
                                    <IconComponent
                                        color={theme.colors.primaryThemeColor}
                                        type={ICON_TYPE.Ionicons}
                                        name={selectedLoginType === type ? 'radio-button-on' : 'radio-button-off'}
                                        size={FONT_SIZE.X_LARGE}
                                    />
                                    <TextComponent
                                        type={FONT_TYPE.BOLD}
                                        fontSize={RFValue(15)}
                                        style={{
                                            marginLeft: SPACING.SMALL,
                                        }}>
                                        {type}
                                    </TextComponent>
                                </TouchableOpacity>
                            ))}
                    </View>
                    {selectedLoginType === APP_VARIABLES.SSO && ssoConfigs?.clientId ? (
                        <GradientButton disabled={!isRegistered} onPress={loginWithSSO} loading={loginDetails?.loggingIn}>
                            Login
                        </GradientButton>
                    ) : (
                        <>
                            <LoginInput {...{ placeholder: strings.Username, name: 'username', onChangeText: handleInputChange }} />
                            <LoginInput
                                {...{
                                    placeholder: strings.Password,
                                    name: 'password',
                                    type: 'password',
                                    onChangeText: handleInputChange,
                                    returnKeyType: 'done',
                                    onSubmitEditing: () => loginDetails?.username?.length > 1 && loginDetails?.password?.length > 1 && handleSubmit(),
                                }}
                            />
                            <GradientButton
                                loading={loginDetails?.loggingIn}
                                disabled={!(loginDetails?.username?.length > 1 && loginDetails?.password?.length > 1)}
                                onPress={handleSubmit}>
                                {strings.Login}
                            </GradientButton>
                        </>
                    )}
                </AnimatableView>
                <SelectLanguage modalVisible={selectLanguageModal} onRequestClose={() => setSelectLanguageModal(false)} />
            </KeyboardAwareScrollViewComponent>
            {!isRegistered ? (
                <TouchableOpacity
                    activeOpacity={1}
                    onPress={() => navigation.navigate(ROUTES.GLOBAL_REGISTER)}
                    style={{
                        backgroundColor: COLORS.red,
                        flexDirection: 'row',
                        alignItems: 'center',
                        padding: SPACING.NORMAL,
                        margin: SPACING.NORMAL,
                        borderRadius: SPACING.SMALL,
                    }}>
                    <View style={{ paddingRight: SPACING.SMALL }}>
                        <IconComponent color={COLORS.white} name="infocirlceo" type={ICON_TYPE.AntDesign} />
                    </View>
                    <View>
                        <TextComponent color={COLORS.white} type={FONT_TYPE.BOLD} fontSize={FONT_SIZE.XX_SMALL}>
                            Please Register API URL to Login.
                        </TextComponent>
                        <TextComponent color={COLORS.white} fontSize={FONT_SIZE.XX_SMALL}>
                            Click here to Register.
                        </TextComponent>
                    </View>
                </TouchableOpacity>
            ) : null}
        </View>
    );
};

export default LoginPresentational;

const styles = StyleSheet.create({
    backgroundImage: {
        width: '100%',
        height: '112%',
        position: 'absolute',
        top: -RFPercentage(6),
        zIndex: 0,
    },
    translateIcon: {
        position: 'absolute',
        top: SPACING.NORMAL,
        right: SPACING.NORMAL,
        width: RFPercentage(4),
        height: RFPercentage(4),
        borderRadius: SPACING.SMALL,
        zIndex: 1,
    },
    icon: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    topArea: { flex: 4, alignItems: 'center', justifyContent: 'center' },
    formSection: {
        flex: 6,
        width: '100%',
        alignSelf: 'center',
        maxWidth: 520,
        paddingHorizontal: SPACING.NORMAL,
    },
    image: {
        width: 200,
        height: 200,
    },
});
