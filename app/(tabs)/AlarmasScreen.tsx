import React, { useEffect, useState } from "react";
import {
    FlatList,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
    Alert,
    ActivityIndicator,
    RefreshControl,
    SectionList,
    useWindowDimensions,
} from "react-native";
import { Ionicons, FontAwesome } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { RootStackParamList } from "@/types/navigation";
import { get } from "@/services/api";
import { PaperProvider } from "react-native-paper";
import { t } from "@/i18n/i18nConfig";
import { useIsFocused } from "@react-navigation/native";
import { socketService } from "@/services/socketService";
import { MaterialCommunityIcons } from '@expo/vector-icons';
//import { useGeneralSocketListener } from "@/hooks/useSocketListener";
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from "react-native-safe-area-context";




//  NUEVA INTERFAZ BASADA EN LA RESPUESTA DEL ENDPOINT
interface AlarmaDisparada {
    mac: number;
    farmName: string;
    siteName: string;
    town: string;
    province: string;
    country: string;
    idSite: number;
    longitude: number;
    latitude: number;
    buildingPortalRef: number;
    idAlarm: number;
    textAlarm: string;
}

export default function Alarmas() {
    const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
    const [alarmasDisparadas, setAlarmasDisparadas] = useState<AlarmaDisparada[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [hasError, setHasError] = useState(false);
    const [errorShown, setErrorShown] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const isFocused = useIsFocused();
    const insets = useSafeAreaInsets();
    const { width } = useWindowDimensions();

    // Colores según el estado
    const tono =
        alarmasDisparadas.length > 0
            ? { fondo: "#FECACA", curva: "#FCA5A5", texto: "#B91C1C" }   // hay alarmas
            : isLoading || hasError
                ? { fondo: "#E2E8F0", curva: "#CBD5E1", texto: "#334155" }   // cargando o sin conexión
                : { fondo: "#CCE6CC", curva: "#99CC99", texto: "#166534" };  // todo bien

    // Medidas de la curva
    const midY = insets.top + 30;
    const splitX = width * 0.72;
    const franja = 10;

    const header = (
        <View style={[styles.header, {
            paddingTop: insets.top,
            height: 60 + insets.top,
            backgroundColor: tono.fondo,
        }]}>
            {/* Curva, mitad de arriba */}
            <View style={[styles.curvaArriba, { left: splitX, borderTopLeftRadius: midY, backgroundColor: "#fff" }]} />
            <View style={[styles.curvaArriba, { left: splitX + franja, borderTopLeftRadius: midY, backgroundColor: tono.curva }]} />

            {/* Curva, mitad de abajo */}
            <View style={[styles.curvaAbajo, { top: midY, width: splitX + franja, backgroundColor: tono.curva }]}>
                <View style={[styles.curvaAbajo, { top: 0, width: splitX + franja, borderBottomRightRadius: 30, backgroundColor: "#fff" }]} />
                <View style={[styles.curvaAbajo, { top: 0, width: splitX, borderBottomRightRadius: 30, backgroundColor: tono.fondo }]} />
            </View>

            <Text style={[styles.headerTitle, { color: tono.texto }]}>{t("TabBar.Alarmas")}</Text>
            {alarmasDisparadas.length > 0 && (
                <View style={styles.headerBadge}>
                    <Text style={styles.headerBadgeText}>{alarmasDisparadas.length}</Text>
                </View>
            )}
        </View>
    );

    const capitalize = (str: string) =>
        str ? str.charAt(0).toUpperCase() + str.slice(1).toLowerCase() : "";

    //  FUNCIÓN SIMPLIFICADA PARA OBTENER ALARMAS
    const fetchAlarmas = async (isManualRefresh = false) => {
        try {
            if (isManualRefresh) {
                setIsRefreshing(true);
            }

            const storedUserId = await AsyncStorage.getItem("userId");

            //  UNA SOLA LLAMADA AL ENDPOINT QUE YA DEVUELVE ALARMAS DISPARADAS
            const alarmasData: AlarmaDisparada[] = await get(`alarmtc/sites/user/list/${storedUserId}`);

            console.log(" Alarmas recibidas:", alarmasData);

            //? TODO BIEN - Solo mapear si necesitas transformar algo
            const alarmasFormateadas = alarmasData.map(alarma => ({
                ...alarma,
                textAlarm: capitalize(alarma.textAlarm), // Capitalizar el texto de la alarma
                town: capitalize(alarma.town || ""),
                province: capitalize(alarma.province || ""),
            }));

            setAlarmasDisparadas(alarmasFormateadas);
            setHasError(false);
            setIsLoading(false);
            setIsRefreshing(false);

        } catch (error) {
            console.error(" Error al cargar alarmas:", error);

            //  MOSTRAR ALERT SOLO UNA VEZ EN CARGA INICIAL
            if (!errorShown && !isManualRefresh) {
                setErrorShown(true);
                Alert.alert(
                    t("AlarmasScreen.errorTitle"),
                    t("AlarmasScreen.errorMessage"),
                    [{ text: "OK" }]
                );
            }

            setHasError(true);
            setIsLoading(false);
            setIsRefreshing(false);
        }
    };

    const PALETTE = { red1: '#EF4444', red2: '#B91C1C' } as const; type GradientTuple = readonly [string, string];
    const RED_GRADIENT: GradientTuple = [PALETTE.red1, PALETTE.red2];


    //!Los Eventos Pruebas ------
    useEffect(() => {
        const handleAlarmEvent = (payload: any) => {
            // El backend puede enviar string, número u objeto
            const eventMac =
                typeof payload === "string" || typeof payload === "number"
                    ? String(payload)
                    : String(
                        payload?.mac ||
                        payload?.device?.mac ||
                        payload?.macAddress ||
                        ""
                    );

            if (eventMac) {
                console.log("📡 Evento alarma en pantalla 2 Tabs Alarmas →", eventMac, "→ fetchAlarmas");
                fetchAlarmas(true);            // true = refresh silencioso
            }
        };

        /* Escucha tanto cambios de MAC como alarma disparada */
        socketService.on("register_macs", handleAlarmEvent);
        //socketService.on("alarm_triggered", handleAlarmEvent);


        return () => {
            socketService.off("register_macs", handleAlarmEvent);
            //socketService.off("alarm_triggered", handleAlarmEvent);
        };
    }, []);           // sin isFocused en la dependencia

    // useGeneralSocketListener(
    //     'register_macs',
    //     (payload) => {
    //         const eventMac = typeof payload === 'string' || typeof payload === 'number'
    //             ? String(payload)
    //             : String(
    //                 payload?.mac ||
    //                 payload?.device?.mac ||
    //                 payload?.macAddress ||
    //                 ''
    //             );

    //         if (eventMac) {
    //             console.log("📡 Evento alarma en pantalla Alarmas →", eventMac);
    //             fetchAlarmas(true);
    //         }
    //     }
    //     // No requiere foco, por eso no se pasan los últimos parámetros
    // );


    //!---------------------------------


    // CARGAR SOLO UNA VEZ AL INICIO
    useEffect(() => {
        fetchAlarmas(false); // Carga inicial
    }, []);

    // INTERVAL CADA 15 SEGUNDOS PARA AUTO-REFRESH SIN LOADING
    useEffect(() => {
        const interval = setInterval(() => {
            fetchAlarmas(true);
        }, 7000);

        return () => clearInterval(interval);
    }, []);

    //  FUNCIÓN PARA REFRESH MANUAL
    // const onRefresh = () => {
    //     setErrorShown(false); // Permitir mostrar errores nuevos
    //     setIsRefreshing(true);
    //     //fetchAlarmas(false); // Refresh manual (puede mostrar loading)
    // };

    /* util pequeño */
    const groupBy = <T, K extends PropertyKey>(arr: T[], key: (i: T) => K) =>
        arr.reduce((acc, cur) => {
            const k = key(cur);
            (acc[k] ||= []).push(cur);
            return acc;
        }, {} as Record<K, T[]>);


    const goToDetails = (a: AlarmaDisparada) => {
        navigation.navigate("DeviceDetails", {
            device: {
                mac: a.mac,
                farmName: a.farmName,
                siteName: a.siteName,
                latitude: a.latitude,
                longitude: a.longitude,
                idSite: a.idSite,
                buildingPortalRef: a.buildingPortalRef,
                alarmType: 1,
                armed: true,
            }
        });
    };


    const secciones = Object.entries(
        groupBy(alarmasDisparadas, a => a.farmName)
    ).map(([farm, data]) => ({ title: farm, data }));


    const renderSectionHeader = ({ section }: { section: { title: string } }) => (
        <View style={styles.sectionHeaderContainer}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Ionicons name="home-outline" size={18} color="#111827" />
                <Text style={styles.sectionHeaderText}>{section.title}</Text>
            </View>
            <View style={styles.sectionHeaderLine} />
        </View>
    );


    const renderItem = ({ item }: { item: AlarmaDisparada }) => (
        <TouchableOpacity onPress={() => goToDetails(item)} activeOpacity={0.9}>
            <LinearGradient
                colors={RED_GRADIENT}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}   // equivalente a bg-gradient-to-r
                style={styles.card}
            >
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <View style={styles.iconHolder}>
                        <MaterialCommunityIcons name="bell-ring" size={20} color="#F9FAFB" />
                    </View>
                    <View style={{ flex: 1 }}>
                        <Text numberOfLines={1} style={styles.siteName}>{item.siteName}</Text>
                        <Text style={styles.alarmText}>{item.textAlarm}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color="#F9FAFB" />
                </View>
            </LinearGradient>
        </TouchableOpacity>
    );


    // PANTALLA DE CARGA INICIAL
    if (isLoading) {
        return (
            <PaperProvider>
                {header}
                <View style={styles.centered}>
                    <ActivityIndicator size="large" color="#DC2626" />
                    <Text style={styles.noAlarmSubtext}>
                        {t("AlarmasScreen.loadingAlarms")}
                    </Text>
                </View>
            </PaperProvider>
        );
    }

    //  PANTALLA DE ERROR
    if (hasError && alarmasDisparadas.length === 0) {
        return (
            <PaperProvider>
                {header}
                <View style={styles.centered}>
                    <FontAwesome name="wifi" size={48} color="#ef4444" />
                    <Text style={styles.errorTitle}>
                        {t("AlarmasScreen.errorTitle")}
                    </Text>
                    <Text style={styles.errorMessage}>
                        {t("AlarmasScreen.connectionErrorMessage")}
                    </Text>
                    {/* <TouchableOpacity style={styles.retryButton} onPress={onRefresh}>
                        <Ionicons name="refresh" size={20} color="#fff" />
                        <Text style={styles.retryButtonText}>
                            {t("AlarmasScreen.retry") }
                        </Text>
                    </TouchableOpacity> */}
                </View>
            </PaperProvider>
        );
    }

    //  CONTENIDO NORMAL
    return (
        <PaperProvider>
            {header}
            {alarmasDisparadas.length === 0 ? (
                <View style={styles.centered}>
                    <FontAwesome name="bell-slash-o" size={48} color="#4ade80" />
                    <Text style={styles.noAlarmText}>
                        {t("AlarmasScreen.noAlarms")}
                    </Text>
                    <Text style={styles.noAlarmSubtext}>
                        {t("AlarmasScreen.noAlarmsMessage")}
                    </Text>
                </View>
            ) : (
                <SectionList
                    sections={secciones}
                    keyExtractor={item => `${item.mac}-${item.idAlarm}`}
                    renderSectionHeader={renderSectionHeader}
                    renderItem={renderItem}
                    contentContainerStyle={{ padding: 16 }}
                    stickySectionHeadersEnabled={false}
                />

            )}
        </PaperProvider>
    );
}

const styles = StyleSheet.create({
    card: {
        borderRadius: 16,
        paddingHorizontal: 16,
        paddingVertical: 14,
        marginBottom: 8,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.2,
        shadowRadius: 6,
        elevation: 4,
        overflow: 'hidden',
    },


    centered: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: 30,
    },

    errorTitle: {
        fontSize: 20,
        color: "#ef4444",
        fontWeight: "bold",
        marginTop: 16,
        textAlign: "center",
    },
    errorMessage: {
        fontSize: 16,
        color: "#666",
        marginTop: 12,
        textAlign: "center",
        lineHeight: 22,
    },

    noAlarmText: {
        fontSize: 20,
        color: "#4ade80",
        fontWeight: "600",
        marginTop: 16,
        textAlign: "center",
    },
    noAlarmSubtext: {
        fontSize: 14,
        color: "#666",
        marginTop: 8,
        textAlign: "center",
    },

    iconHolder: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },

    siteName: {
        color: "#F9FAFB",
        fontSize: 17,
        fontWeight: "600",
    },

    alarmText: {
        color: "#F9FAFB", // Purbeas de color testo #f7f7f7 - #e3ddd1 - #ffffff - #F9FAFB
        fontSize: 15,
        fontWeight: "500"
    },

    sectionHeaderContainer: {
        marginTop: 8,
        marginBottom: 8,
    },
    sectionHeaderText: {
        fontSize: 16,
        fontWeight: "700",
        color: "#111827",
        textTransform: "uppercase",
    },
    sectionHeaderLine: {
        marginTop: 4,
        height: 1,
        backgroundColor: "#CBD5E1",
        width: '100%',
    },

    // Cabecera
    header: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        elevation: 2,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
    },
    headerTitle: { fontSize: 22, fontWeight: "bold" },
    headerBadge: {
        minWidth: 24,
        height: 24,
        borderRadius: 12,
        paddingHorizontal: 7,
        backgroundColor: "#DC2626",
        alignItems: "center",
        justifyContent: "center",
    },
    headerBadgeText: { color: "#fff", fontSize: 13, fontWeight: "700" },
    curvaArriba: { position: "absolute", top: 0, right: 0, bottom: 0 },
    curvaAbajo: { position: "absolute", left: 0, height: 30 },

});