import { StyleSheet, Dimensions } from 'react-native';

const { width } = Dimensions.get('window');

export const reportStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fce7f3',
  },
  
  // Header
  headerContainer: {
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#fbcfe8',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backButton: {
    padding: 8,
  },
  headerTitleContainer: {
    flex: 1,
    marginLeft: 12,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1f2937',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
  },
  exportButton: {
    backgroundColor: '#10b981',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    marginLeft: 12,
  },
  exportButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  
  // Menu
  menuContainer: {
    position: 'relative',
  },
  menuButton: {
    padding: 8,
  },
  menuDropdown: {
    position: 'absolute',
    top: 45,
    right: 0,
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#fbcfe8',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
    minWidth: 150,
    zIndex: 1000,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#fbcfe8',
  },
  menuItemLast: {
    borderBottomWidth: 0,
  },
  menuItemText: {
    marginLeft: 10,
    fontSize: 14,
    fontWeight: '500',
    color: '#1f2937',
  },
  
  // Loading
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6b7280',
  },
  
  // ScrollView
  scrollView: {
    flex: 1,
  },
  
  // Filter Section
  filterSection: {
    backgroundColor: '#fff',
    paddingVertical: 12,
    paddingLeft: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#fbcfe8',
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#fbcfe8',
    backgroundColor: '#fff',
    marginRight: 8,
  },
  filterButtonActive: {
    backgroundColor: '#ec4899',
    borderColor: '#ec4899',
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  filterButtonTextActive: {
    color: '#fff',
  },
  
  // Stats Container
  statsContainer: {
    padding: 16,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  statCard: {
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  statCardHalf: {
    flex: 1,
    marginHorizontal: 6,
  },
  statCardFull: {
    width: '100%',
  },
  statIconContainer: {
    marginBottom: 8,
  },
  statLabel: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1f2937',
  },
  
  // Date Range Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    width: width - 40,
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1f2937',
    marginBottom: 16,
    textAlign: 'center',
  },
  dateInputContainer: {
    marginBottom: 16,
  },
  dateInputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  dateInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: '#1f2937',
    backgroundColor: '#f9fafb',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 4,
  },
  modalButtonCancel: {
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  modalButtonApply: {
    backgroundColor: '#ec4899',
  },
  modalButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  modalButtonTextCancel: {
    color: '#374151',
  },
  modalButtonTextApply: {
    color: '#fff',
  },
  
  // Card
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#fbcfe8',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1f2937',
    marginBottom: 16,
  },
  emptyMessage: {
    textAlign: 'center',
    color: '#9ca3af',
    fontSize: 14,
    paddingVertical: 20,
  },
  
  // Service Items
  serviceItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fdf2f8',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  serviceInfo: {
    flex: 1,
  },
  serviceName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 2,
  },
  serviceCount: {
    fontSize: 13,
    color: '#6b7280',
  },
  serviceRevenue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#059669',
  },
  
  // Payment Items
  paymentItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fdf2f8',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  paymentMethod: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  paymentIcon: {
    fontSize: 24,
    marginRight: 10,
  },
  paymentMethodText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1f2937',
  },
  paymentAmount: {
    fontSize: 16,
    fontWeight: '700',
    color: '#059669',
  },
  
  // Stylist Grid
  stylistGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6,
  },
  stylistCard: {
    width: (width - 64) / 2,
    flexDirection: 'row',
    backgroundColor: '#fdf2f8',
    padding: 12,
    borderRadius: 10,
    margin: 6,
  },
  stylistAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#ec4899',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  stylistAvatarText: {
    fontSize: 22,
    fontWeight: '700',
    color: '#fff',
  },
  stylistInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  stylistName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 2,
  },
  stylistCount: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 4,
  },
  stylistRevenue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#059669',
  },
  
  // Transaction Items
  transactionItem: {
    backgroundColor: '#fdf2f8',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  transactionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  orderNumber: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ec4899',
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: '700',
    color: '#059669',
  },
  transactionDate: {
    fontSize: 13,
    color: '#6b7280',
    marginBottom: 4,
  },
  transactionClient: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 2,
  },
  transactionStylist: {
    fontSize: 13,
    color: '#6b7280',
    marginBottom: 8,
  },
  servicesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 8,
  },
  serviceBadge: {
    backgroundColor: '#dbeafe',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    marginRight: 6,
    marginBottom: 4,
  },
  serviceBadgeText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#1e40af',
  },
  paymentBadge: {
    backgroundColor: '#d1fae5',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  paymentBadgeText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#065f46',
  },
  // Add these styles to your ReportScreenStyles.js file

// Selected Dates Display
selectedDatesContainer: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
  backgroundColor: '#fdf2f8',
  padding: 12,
  borderRadius: 8,
  marginBottom: 20,
},
selectedDateBox: {
  flex: 1,
  alignItems: 'center',
},
selectedDateLabel: {
  fontSize: 12,
  fontWeight: '600',
  color: '#6b7280',
  marginBottom: 4,
  textTransform: 'uppercase',
},
selectedDateText: {
  fontSize: 14,
  fontWeight: '600',
  color: '#1f2937',
},

// Month Navigation
monthNavigation: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
  marginBottom: 16,
  paddingVertical: 8,
},
monthButton: {
  padding: 8,
  borderRadius: 6,
},
monthText: {
  fontSize: 16,
  fontWeight: '600',
  color: '#1f2937',
},

// Day Headers
dayHeaders: {
  flexDirection: 'row',
  marginBottom: 8,
},
dayHeaderText: {
  flex: 1,
  textAlign: 'center',
  fontSize: 12,
  fontWeight: '600',
  color: '#6b7280',
  paddingVertical: 8,
},

// Calendar Grid
calendarGrid: {
  flexDirection: 'row',
  flexWrap: 'wrap',
  marginBottom: 20,
},
dayCell: {
  width: (width - 80) / 7,
  aspectRatio: 1,
  justifyContent: 'center',
  alignItems: 'center',
  borderRadius: 8,
  margin: 2,
  backgroundColor: 'transparent',
},
dayCellSelected: {
  backgroundColor: '#ec4899',
},
dayCellInRange: {
  backgroundColor: '#fbcfe8',
},
dayText: {
  fontSize: 14,
  fontWeight: '500',
  color: '#1f2937',
},
dayTextSelected: {
  color: '#ffffff',
  fontWeight: '700',
},
dayTextToday: {
  color: '#ec4899',
  fontWeight: '700',
},
});