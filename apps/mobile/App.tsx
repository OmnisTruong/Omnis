import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { AccessibilityInfo, Modal, Pressable, SafeAreaView, StyleSheet, Text, TextInput, View } from "react-native";

type ScreenKey = "Today" | "Inbox" | "Calendar" | "More";

const navigationItems: ScreenKey[] = ["Today", "Inbox", "Calendar", "More"];

const screenDescriptions: Record<ScreenKey, string> = {
    Today: "Your next commitment and daily agenda will appear here when Today data is connected.",
    Inbox: "Captured tasks will appear here when Inbox processing is connected.",
    Calendar: "Events and scheduled tasks will appear here when calendar data is connected.",
    More: "Settings and additional utilities will appear here when they are connected."
};

/**
 * Renders the daily companion shell without requesting device permissions at startup.
 *
 * @returns {JSX.Element} The mobile shell with navigation and Quick Add.
 */
export default function App() {
    const [activeScreen, setActiveScreen] = useState<ScreenKey>("Today");
    const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
    const [quickAddTitle, setQuickAddTitle] = useState("");
    const [captureStatus, setCaptureStatus] = useState("");

    async function saveQuickAdd() {
        setCaptureStatus("Saving...");
        try {
            const response = await fetch("http://localhost:3000/api/v1/capture", {
                body: JSON.stringify({
                    type: "task",
                    title: quickAddTitle,
                    idempotencyKey: `capture-${crypto.randomUUID()}`
                }),
                headers: { "Content-Type": "application/json" },
                method: "POST"
            });
            setCaptureStatus(response.ok ? "Saved." : "Could not save. Sign in first.");
        } catch {
            setCaptureStatus("Could not connect. Try again.");
        }
    }

    function openQuickAdd() {
        setIsQuickAddOpen(true);
        AccessibilityInfo.announceForAccessibility("Quick Add opened");
    }

    function closeQuickAdd() {
        setIsQuickAddOpen(false);
        setQuickAddTitle("");
    }

    return (
        <SafeAreaView style={styles.safeArea}>
            <View style={styles.container}>
                <StatusBar style="dark" />
                <View style={styles.header}>
                    <View>
                        <Text style={styles.eyebrow}>Omnis</Text>
                        <Text accessibilityRole="header" style={styles.title}>
                            {activeScreen}
                        </Text>
                    </View>
                    <Pressable
                        accessibilityLabel="Open Quick Add"
                        accessibilityRole="button"
                        onPress={openQuickAdd}
                        style={({ pressed }) => [styles.quickAddButton, pressed && styles.pressed]}
                    >
                        <Text style={styles.quickAddButtonText}>+</Text>
                        <Text style={styles.quickAddButtonLabel}>Quick Add</Text>
                    </Pressable>
                </View>

                <View accessibilityLiveRegion="polite" style={styles.content}>
                    <Text style={styles.emptyTitle}>Nothing here yet</Text>
                    <Text style={styles.description}>{screenDescriptions[activeScreen]}</Text>
                </View>

                <View accessibilityRole="tablist" style={styles.navigation}>
                    {navigationItems.map((item) => {
                        const isActive = item === activeScreen;

                        return (
                            <Pressable
                                accessibilityLabel={`${item} tab`}
                                accessibilityRole="tab"
                                accessibilityState={{ selected: isActive }}
                                key={item}
                                onPress={() => setActiveScreen(item)}
                                style={({ pressed }) => [styles.navigationItem, pressed && styles.pressed]}
                            >
                                <Text style={isActive ? styles.navigationLabelActive : styles.navigationLabel}>
                                    {item}
                                </Text>
                            </Pressable>
                        );
                    })}
                </View>

                <Modal
                    accessibilityViewIsModal
                    animationType="slide"
                    onRequestClose={closeQuickAdd}
                    transparent
                    visible={isQuickAddOpen}
                >
                    <View style={styles.modalBackdrop}>
                        <View accessibilityViewIsModal style={styles.modalCard}>
                            <View style={styles.modalHeader}>
                                <View>
                                    <Text style={styles.eyebrow}>Capture</Text>
                                    <Text accessibilityRole="header" style={styles.modalTitle}>
                                        Quick Add
                                    </Text>
                                </View>
                                <Pressable
                                    accessibilityLabel="Close Quick Add"
                                    accessibilityRole="button"
                                    onPress={closeQuickAdd}
                                    style={styles.closeButton}
                                >
                                    <Text style={styles.closeButtonText}>Close</Text>
                                </Pressable>
                            </View>
                            <Text style={styles.fieldLabel}>Title or message</Text>
                            <TextInput
                                accessibilityLabel="Title or message"
                                autoFocus
                                onChangeText={setQuickAddTitle}
                                placeholder="What do you want to remember?"
                                placeholderTextColor="#52606d"
                                style={styles.input}
                                value={quickAddTitle}
                            />
                            {captureStatus ? (
                                <Text accessibilityLiveRegion="polite" style={styles.captureStatus}>
                                    {captureStatus}
                                </Text>
                            ) : null}
                            <View style={styles.modalActions}>
                                <Pressable
                                    accessibilityRole="button"
                                    onPress={closeQuickAdd}
                                    style={styles.cancelButton}
                                >
                                    <Text style={styles.cancelButtonText}>Cancel</Text>
                                </Pressable>
                                <Pressable accessibilityRole="button" onPress={saveQuickAdd} style={styles.saveButton}>
                                    <Text style={styles.saveButtonText}>Save</Text>
                                </Pressable>
                            </View>
                        </View>
                    </View>
                </Modal>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        backgroundColor: "#f4f7f9",
        flex: 1
    },
    container: {
        flex: 1
    },
    header: {
        alignItems: "center",
        backgroundColor: "#ffffff",
        borderBottomColor: "#cbd5dc",
        borderBottomWidth: 1,
        flexDirection: "row",
        justifyContent: "space-between",
        paddingHorizontal: 16,
        paddingVertical: 12
    },
    eyebrow: {
        color: "#52606d",
        fontSize: 12,
        fontWeight: "700",
        letterSpacing: 1,
        textTransform: "uppercase"
    },
    title: {
        color: "#17212b",
        fontSize: 28,
        fontWeight: "700",
        marginTop: 4
    },
    quickAddButton: {
        alignItems: "center",
        backgroundColor: "#0b5cab",
        borderRadius: 4,
        justifyContent: "center",
        minHeight: 56,
        minWidth: 80,
        paddingHorizontal: 12,
        paddingVertical: 8
    },
    quickAddButtonText: {
        color: "#ffffff",
        fontSize: 20,
        fontWeight: "700",
        lineHeight: 20
    },
    quickAddButtonLabel: {
        color: "#ffffff",
        fontSize: 12,
        fontWeight: "700",
        marginTop: 2
    },
    content: {
        flex: 1,
        justifyContent: "center",
        padding: 24
    },
    emptyTitle: {
        color: "#17212b",
        fontSize: 22,
        fontWeight: "700",
        marginBottom: 8
    },
    description: {
        color: "#52606d",
        fontSize: 16,
        lineHeight: 24
    },
    navigation: {
        backgroundColor: "#ffffff",
        borderTopColor: "#cbd5dc",
        borderTopWidth: 1,
        flexDirection: "row",
        justifyContent: "space-around",
        paddingHorizontal: 8,
        paddingVertical: 8
    },
    navigationItem: {
        alignItems: "center",
        justifyContent: "center",
        minHeight: 48,
        minWidth: 72,
        paddingHorizontal: 8
    },
    navigationLabel: {
        color: "#52606d",
        fontSize: 13,
        fontWeight: "600"
    },
    navigationLabelActive: {
        color: "#0b5cab",
        fontSize: 13,
        fontWeight: "800"
    },
    pressed: {
        opacity: 0.7
    },
    modalBackdrop: {
        backgroundColor: "rgba(23, 33, 43, 0.45)",
        flex: 1,
        justifyContent: "flex-end"
    },
    modalCard: {
        backgroundColor: "#ffffff",
        borderTopLeftRadius: 12,
        borderTopRightRadius: 12,
        padding: 24
    },
    modalHeader: {
        alignItems: "center",
        flexDirection: "row",
        justifyContent: "space-between",
        marginBottom: 24
    },
    modalTitle: {
        color: "#17212b",
        fontSize: 24,
        fontWeight: "700",
        marginTop: 4
    },
    closeButton: {
        minHeight: 44,
        justifyContent: "center",
        paddingHorizontal: 8
    },
    closeButtonText: {
        color: "#0b5cab",
        fontSize: 14,
        fontWeight: "700"
    },
    fieldLabel: {
        color: "#17212b",
        fontSize: 15,
        fontWeight: "700",
        marginBottom: 8
    },
    input: {
        borderColor: "#cbd5dc",
        borderRadius: 4,
        borderWidth: 1,
        color: "#17212b",
        fontSize: 16,
        minHeight: 48,
        paddingHorizontal: 12
    },
    captureStatus: {
        color: "#176b3a",
        fontSize: 14,
        marginTop: 12
    },
    modalActions: {
        flexDirection: "row",
        gap: 12,
        justifyContent: "flex-end",
        marginTop: 24
    },
    cancelButton: {
        justifyContent: "center",
        minHeight: 48,
        paddingHorizontal: 16
    },
    cancelButtonText: {
        color: "#0b5cab",
        fontSize: 15,
        fontWeight: "700"
    },
    saveButton: {
        alignItems: "center",
        backgroundColor: "#0b5cab",
        borderRadius: 4,
        justifyContent: "center",
        minHeight: 48,
        paddingHorizontal: 16
    },
    saveButtonText: {
        color: "#ffffff",
        fontSize: 15,
        fontWeight: "700"
    }
});
