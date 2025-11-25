import { StyleSheet, Dimensions, Platform, StatusBar } from "react-native"

const { width, height } = Dimensions.get("window")

// Get the status bar height for proper padding
const STATUSBAR_HEIGHT = Platform.OS === 'ios' ? 44 : StatusBar.currentHeight || 0

export const adminDashboardStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  scrollView: {
    flex: 1,
  },
  headerContainer: {
    backgroundColor: "#ffffff",
    borderBottomWidth: 0,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
    paddingTop: Platform.OS === 'ios' ? 0 : 8,
  },
  header: {
    paddingTop: 34,
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  headerContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  logo: {
    flexDirection: "row",
    alignItems: "center",
  },
  logoImageContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: "hidden",
    marginRight: 12,
    borderWidth: 2,
    borderColor: "#db2777",
    backgroundColor: "#f3e8ff",
  },
  logoImage: {
    width: "100%",
    height: "100%",
  },
  logoTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1f2937",
    letterSpacing: 0.3,
    fontFamily: "LobsterTwo-Italic",
  },
  adminBadge: {
    fontSize: 10,
    fontWeight: "700",
    color: "#db2777",
    letterSpacing: 1,
    marginTop: 2,
  },
  rightButtons: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  hamburgerButton: {
    padding: 10,
    borderRadius: 12,
    backgroundColor: "#f3f4f6",
  },
  hamburgerLine: {
    width: 22,
    height: 2.5,
    backgroundColor: "#1f2937",
    marginVertical: 3.5,
    borderRadius: 2,
  },
  contentContainer: {
    paddingBottom: 40,
  },

  // Welcome Section
  welcomeSection: {
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 24,
    backgroundColor: "#ffffff",
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  greetingText: {
    fontSize: 15,
    color: "#9ca3af",
    marginBottom: 6,
    fontWeight: "500",
    letterSpacing: 0.3,
  },
  userName: {
    fontSize: 32,
    fontWeight: "800",
    color: "#1f2937",
    marginBottom: 4,
    letterSpacing: -0.5,
  },
  welcomeSubtitle: {
    fontSize: 14,
    color: "#6b7280",
    fontWeight: "500",
    letterSpacing: 0.2,
  },

  // Admin Actions Section
  adminActionsSection: {
    paddingHorizontal: 20,
    paddingVertical: 24,
    backgroundColor: "#fafbfc",
  },
  sectionTitleText: {
    fontSize: 20,
    fontWeight: "800",
    color: "#1f2937",
    marginBottom: 20,
    letterSpacing: 0.3,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  actionButtonContent: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  actionTextContainer: {
    flex: 1,
  },
  actionButtonTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1f2937",
    marginBottom: 4,
    letterSpacing: 0.2,
  },
  actionButtonSubtitle: {
    fontSize: 13,
    color: "#6b7280",
    fontWeight: "500",
    lineHeight: 18,
  },

  // Side Menu
  menuOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    zIndex: 98,
  },
  sideMenu: {
    position: "absolute",
    top: 0,
    left: 0,
    width: width * 0.8,
    height: "100%",
    backgroundColor: "#ffffff",
    paddingTop: Platform.OS === 'ios' ? 60 : STATUSBAR_HEIGHT + 20,
    shadowColor: "#000",
    shadowOffset: { width: 2, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 10,
    zIndex: 99,
  },
  menuHeader: {
    paddingHorizontal: 20,
    paddingVertical: 24,
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  menuTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: "#1f2937",
    letterSpacing: 0.3,
  },
  menuItems: {
    paddingTop: 8,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#f9fafb",
  },
  menuItemText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1f2937",
    letterSpacing: 0.3,
  },
})

export { width, height, STATUSBAR_HEIGHT }