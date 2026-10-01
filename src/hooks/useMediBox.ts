import { useSyncExternalStore } from 'react';
import { store } from '../services/store';

export function useMediBox() {
  useSyncExternalStore(
    (onStoreChange) => store.subscribe(onStoreChange),
    () => store.currentUser ? store.currentUser.id + store.currentUser.role + store.medicines.length + store.medicationLogs.length + store.stockTransactions.length + store.notifications.length + store.deviceEvents.length + store.auditLogs.length + store.device.battery + store.isOffline + store.hasFirestoreError : 'guest'
  );

  return {
    currentUser: store.currentUser,
    doctor: store.doctor,
    emergencyContact: store.emergencyContact,
    medicines: store.medicines,
    supplements: store.supplements,
    stockTransactions: store.stockTransactions,
    medicationLogs: store.medicationLogs,
    device: store.device,
    deviceEvents: store.deviceEvents,
    notifications: store.notifications,
    auditLogs: store.auditLogs,
    adherenceStats: store.getAdherenceStats(),
    nextMedication: store.getNextMedication(),

    // Connection & Network Status
    isOffline: store.isOffline,
    hasFirestoreError: store.hasFirestoreError,
    lastFirestoreErrorMessage: store.lastFirestoreErrorMessage,
    clearFirestoreError: store.clearFirestoreError.bind(store),

    // Authorization & Permissions
    effectivePermissions: store.getEffectivePermissions(),
    canViewMedications: store.canViewMedications(),
    canViewAdherence: store.canViewAdherence(),
    canViewInventory: store.canViewInventory(),
    canViewDevice: store.canViewDevice(),
    canEditMedications: store.canEditMedications(),
    canEditInventory: store.canEditInventory(),

    // Actions
    signUp: store.signUp.bind(store),
    signIn: store.signIn.bind(store),
    signInAsDemo: store.signInAsDemo.bind(store),
    signOut: store.signOut.bind(store),
    switchDemoRole: store.switchDemoRole.bind(store),
    updateProfile: store.updateProfile.bind(store),
    updateDoctor: store.updateDoctor.bind(store),
    deleteDoctor: store.deleteDoctor.bind(store),
    updateEmergencyContact: store.updateEmergencyContact.bind(store),
    deleteEmergencyContact: store.deleteEmergencyContact.bind(store),
    addMedicine: store.addMedicine.bind(store),
    updateMedicine: store.updateMedicine.bind(store),
    deleteMedicine: store.deleteMedicine.bind(store),
    addStock: store.addStock.bind(store),
    correctStock: store.correctStock.bind(store),
    addSupplement: store.addSupplement.bind(store),
    updateSupplement: store.updateSupplement.bind(store),
    deleteSupplement: store.deleteSupplement.bind(store),
    addSupplementStock: store.addSupplementStock.bind(store),
    markDoseTaken: store.markDoseTaken.bind(store),
    skipDose: store.skipDose.bind(store),
    rescheduleDose: store.rescheduleDose.bind(store),
    addLogCorrection: store.addLogCorrection.bind(store),
    inviteCaregiver: store.inviteCaregiver.bind(store),
    updateCaregiverPermissions: store.updateCaregiverPermissions.bind(store),
    revokeCaregiver: store.revokeCaregiver.bind(store),
    updatePassword: store.updatePassword.bind(store),
    updateEmail: store.updateEmail.bind(store),
    verifyEmail: store.verifyEmail.bind(store),
    deleteAccount: store.deleteAccount.bind(store),
    updateAccessibility: store.updateAccessibility.bind(store),
    setAccessibilityPreset: store.setAccessibilityPreset.bind(store),
    updateDevice: store.updateDevice.bind(store),
    syncDevice: store.syncDevice.bind(store),
    sendAuthorizedDeviceCommand: store.sendAuthorizedDeviceCommand.bind(store),
    processEsp32Event: store.processEsp32Event.bind(store),
    signInWithGoogleAccount: store.signInWithGoogleAccount.bind(store),
    syncGoogleProfile: store.syncGoogleProfile.bind(store),
    addAuditLog: store.addAuditLog.bind(store),
  };
}
