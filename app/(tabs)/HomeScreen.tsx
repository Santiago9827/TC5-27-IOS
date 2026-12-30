// HomeScreen.tsx
import React from 'react';
import { View, Text, StyleSheet, ImageBackground, TouchableOpacity, StatusBar, useWindowDimensions } from 'react-native';
import { useNavigation, DrawerActions, useIsFocused } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '@/store/authStore';
import { useAppExtra } from '@/hooks/useAppExtra';   // ← nuevo
import DeviceList from '@/components/DeviceList';
import { t } from '@/i18n/i18nConfig';

// Colores puros: letras e icono del menú
const LETRA_CTI = "#0038FF";      // azul
const LETRA_CONTROL = "#008000";  // verde

// Los mismos colores, más claros: fondo
const VERDE = "#99CC99";          // fondo izquierdo, 40 %
const AZUL = "#B3C3FF";           // fondo derecho, 30 %
const FRANJA = "#FFFFFF";         // franja del medio

const ALTO_CABECERA = 60;         // alto sin contar el notch

export default function HomeScreen() {
    const navigation = useNavigation();
    const insets = useSafeAreaInsets();
    const isFocused = useIsFocused();
    const { width } = useWindowDimensions();
    const isDev = useAuthStore(state => state.isDeveloperMode);
    const { devBuildNumber } = useAppExtra();        // ← aquí

    const handleOpenDrawer = () => navigation.dispatch(DrawerActions.openDrawer());

    // Medidas de la curva
    const midY = insets.top + ALTO_CABECERA / 2;     // altura de las letras
    const splitX = width / 2 - 29;    // hueco entre "CTI" y "Control" (fuente de iOS; en Android es 27)
    const franja = 10;                // grosor de la franja del medio

    return (
        <View style={styles.container}>
            {isFocused && <StatusBar barStyle="dark-content" />}
            <View style={[styles.customHeader, {
                paddingTop: insets.top,
                height: ALTO_CABECERA + insets.top,
            }]}>
                {/* Curva, mitad de arriba */}
                <View style={[styles.curvaArriba, { left: splitX, borderTopLeftRadius: midY, backgroundColor: FRANJA }]} />
                <View style={[styles.curvaArriba, { left: splitX + franja, borderTopLeftRadius: midY, backgroundColor: AZUL }]} />

                {/* Curva, mitad de abajo */}
                <View style={[styles.curvaAbajo, { top: midY, width: splitX + franja, backgroundColor: AZUL }]}>
                    <View style={[styles.curvaAbajo, { top: 0, width: splitX + franja, borderBottomRightRadius: 30, backgroundColor: FRANJA }]} />
                    <View style={[styles.curvaAbajo, { top: 0, width: splitX, borderBottomRightRadius: 30, backgroundColor: VERDE }]} />
                </View>

                <TouchableOpacity style={styles.drawerButton} onPress={handleOpenDrawer}>
                    <Ionicons name="menu" size={24} color={LETRA_CTI} />
                </TouchableOpacity>
                <View style={[styles.titleContainer, { top: insets.top }]}>
                    <Text style={styles.headerTitle} allowFontScaling={false}>
                        <Text style={styles.cti}>{t("HomeScreen.cti")}</Text>
                        <Text style={styles.control}>{t("HomeScreen.control")}</Text>
                    </Text>
                </View>
                {isDev && (
                    <View style={[styles.devBadge, { top: insets.top + 18 }]}>
                        <Text style={styles.devBadgeText}>
                            Dev{devBuildNumber != null ? ` v${devBuildNumber}` : ''}
                        </Text>
                    </View>
                )}
                <View style={styles.headerSpacer} />
            </View>
            <ImageBackground
                source={require("../../assets/images/pigs.png")}
                style={styles.background}
                resizeMode="contain"
            >
                <View style={styles.overlay}>
                    <DeviceList />
                </View>
            </ImageBackground>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: "#f2f2f2" },
    customHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        position: 'relative',
        backgroundColor: VERDE,
        elevation: 4,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
    },
    curvaArriba: { position: 'absolute', top: 0, right: 0, bottom: 0 },
    curvaAbajo: { position: 'absolute', left: 0, height: ALTO_CABECERA / 2 },
    drawerButton: {
        width: 44,
        height: 44,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10,
    },
    titleContainer: {
        position: 'absolute',
        left: 0,
        right: 0,
        height: ALTO_CABECERA,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 80,
    },

    // Letras de CTIControl
    headerTitle: {
        fontSize: 30,
        fontWeight: 'bold',
        letterSpacing: 0.5,
        paddingHorizontal: 6,
    },
    cti: { color: LETRA_CTI },
    control: { color: LETRA_CONTROL },
    headerSpacer: { width: 44 },

    // 🔥 Badge Dev
    devBadge: {
        position: 'absolute',
        right: 14,
        height: 24,
        borderRadius: 12,
        backgroundColor: '#FF3B30',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 8,
        zIndex: 20,
    },
    devBadgeText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: 'bold',
    },

    background: { flex: 1 },
    overlay: {
        flex: 1,
        backgroundColor: "#f2f2f2",
        paddingHorizontal: 12,
        paddingTop: 4,
        paddingBottom: 12,
    },
});
