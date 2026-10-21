/**
 * SafePaws AI — Cloud Functions for Firebase
 * Server-side triggers, audit logging, role enforcement, and notification dispatch.
 */

import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

admin.initializeApp();
const db = admin.firestore();

/**
 * Trigger: When a new stray dog or welfare report is submitted.
 * 1. Audits submission.
 * 2. Elevates priority to 'emergency' if bite or critical accident.
 * 3. Dispatches notifications to response teams.
 */
export const onReportCreated = functions.firestore
  .document('reports/{reportId}')
  .onCreate(async (snap, context) => {
    const reportId = context.params.reportId;
    const data = snap.data();
    if (!data) return null;

    const now = admin.firestore.FieldValue.serverTimestamp();

    // 1. Audit log entry
    await db.collection('auditLogs').add({
      action: 'REPORT_CREATED',
      targetId: reportId,
      targetCollection: 'reports',
      actorId: data.reportedBy || 'system',
      actorRole: 'citizen',
      details: {
        reportType: data.reportType,
        priority: data.priority,
        address: data.address,
      },
      timestamp: now,
    });

    // 2. Auto-escalate bite or accident incident to emergency priority if needed
    if (['dog_bite', 'accident'].includes(data.reportType) && data.priority !== 'emergency') {
      await snap.ref.update({
        priority: 'emergency',
        updatedAt: new Date().toISOString(),
      });
    }

    // 3. Dispatch notification to NGO volunteers & Municipal desk
    const notifPayload = {
      title: `New Incident Reported: ${data.reportType?.replace('_', ' ')?.toUpperCase() || 'DOG REPORT'}`,
      body: `Location: ${data.address || 'GPS coordinates registered'}. Priority: ${data.priority}`,
      type: 'report_created',
      reportId: reportId,
      read: false,
      createdAt: new Date().toISOString(),
    };

    // Broadcast to users with privileged roles
    const privilegedUsers = await db
      .collection('users')
      .where('role', 'in', ['ngo', 'government', 'admin'])
      .limit(50)
      .get();

    const batch = db.batch();
    privilegedUsers.docs.forEach((u) => {
      const notifRef = db.collection('notifications').doc();
      batch.set(notifRef, {
        ...notifPayload,
        userId: u.id,
      });
    });

    return batch.commit();
  });

/**
 * Trigger: When report status updates.
 * Emits real-time notification to the original citizen reporter.
 */
export const onReportStatusChanged = functions.firestore
  .document('reports/{reportId}')
  .onUpdate(async (change, context) => {
    const before = change.before.data();
    const after = change.after.data();
    const reportId = context.params.reportId;

    if (!before || !after || before.status === after.status) {
      return null;
    }

    const reporterUid = after.reportedBy;
    const newStatus = after.status;
    const now = new Date().toISOString();

    // 1. Record in audit trail
    await db.collection('auditLogs').add({
      action: 'REPORT_STATUS_CHANGED',
      targetId: reportId,
      targetCollection: 'reports',
      actorId: context.auth?.uid || 'system_responder',
      details: {
        fromStatus: before.status,
        toStatus: newStatus,
        assignedNgo: after.assignedNgo,
      },
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });

    // 2. Notify the citizen reporter
    if (reporterUid && reporterUid !== 'anonymous-citizen') {
      await db.collection('notifications').add({
        userId: reporterUid,
        title: `Report #${reportId} Status Update`,
        body: `Your street dog welfare report status changed to "${newStatus.replace(/_/g, ' ').toUpperCase()}".`,
        reportId: reportId,
        type: 'status_update',
        read: false,
        createdAt: now,
      });
    }

    return null;
  });

/**
 * Trigger: Emergency Dog Bite Incident.
 * Immediately notifies municipal rabies control and emergency patrol units.
 */
export const onBiteIncidentReported = functions.firestore
  .document('incidents/{incidentId}')
  .onCreate(async (snap, context) => {
    const incidentId = context.params.incidentId;
    const data = snap.data();
    if (!data) return null;

    // 1. Audit high-priority safety event
    await db.collection('auditLogs').add({
      action: 'EMERGENCY_BITE_REPORTED',
      targetId: incidentId,
      targetCollection: 'incidents',
      actorId: data.reportedBy || 'emergency_reporter',
      details: {
        severity: data.injurySeverity,
        location: data.locationAddress,
        medicalSought: data.medicalAttentionSought,
      },
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });

    // 2. Dispatch urgent notifications to municipal administrators
    const adminUsers = await db
      .collection('users')
      .where('role', 'in', ['government', 'admin'])
      .get();

    const batch = db.batch();
    adminUsers.docs.forEach((doc) => {
      const ref = db.collection('notifications').doc();
      batch.set(ref, {
        userId: doc.id,
        title: `🚨 EMERGENCY: Dog Bite Incident Reported`,
        body: `Severity: ${data.injurySeverity?.toUpperCase()} at ${data.locationAddress}. Urgent response required.`,
        incidentId: incidentId,
        type: 'emergency_bite',
        read: false,
        createdAt: new Date().toISOString(),
      });
    });

    return batch.commit();
  });

/**
 * HTTPS Callable: Set User Role.
 * Enforces server-side authorization so citizens cannot promote themselves to administrators.
 */
export const setUserRole = functions.https.onCall(async (data, context) => {
  // 1. Verify caller is authenticated
  if (!context.auth) {
    throw new functions.https.HttpsError(
      'unauthenticated',
      'You must be authenticated to invoke role assignments.'
    );
  }

  // 2. Verify caller has admin privileges in Firestore
  const callerDoc = await db.collection('users').doc(context.auth.uid).get();
  const callerData = callerDoc.data();

  if (!callerData || callerData.role !== 'admin') {
    throw new functions.https.HttpsError(
      'permission-denied',
      'Only administrators are authorized to update user roles.'
    );
  }

  const { targetUserId, newRole } = data;
  const validRoles = ['citizen', 'ngo', 'veterinary', 'government', 'admin'];

  if (!targetUserId || !validRoles.includes(newRole)) {
    throw new functions.https.HttpsError(
      'invalid-argument',
      `Invalid role parameter. Must be one of: ${validRoles.join(', ')}`
    );
  }

  // 3. Update target user record
  await db.collection('users').doc(targetUserId).update({
    role: newRole,
    updatedAt: new Date().toISOString(),
  });

  // 4. Audit role change
  await db.collection('auditLogs').add({
    action: 'USER_ROLE_UPDATED',
    targetId: targetUserId,
    targetCollection: 'users',
    actorId: context.auth.uid,
    actorRole: 'admin',
    details: {
      newRole: newRole,
    },
    timestamp: admin.firestore.FieldValue.serverTimestamp(),
  });

  return { success: true, targetUserId, newRole };
});

/**
 * HTTPS Callable: Export Reports Data with PII Masking.
 * Restricts sensitive citizen phone numbers and names from bulk data exports.
 */
export const exportReportsData = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Authentication required.');
  }

  const callerDoc = await db.collection('users').doc(context.auth.uid).get();
  const callerRole = callerDoc.data()?.role;

  if (!['admin', 'government'].includes(callerRole)) {
    throw new functions.https.HttpsError(
      'permission-denied',
      'Only municipal officials and administrators can export welfare records.'
    );
  }

  const snapshot = await db.collection('reports').orderBy('createdAt', 'desc').limit(200).get();

  const sanitizedReports = snapshot.docs.map((d) => {
    const r = d.data();
    return {
      reportId: r.reportId,
      reportType: r.reportType,
      priority: r.priority,
      status: r.status,
      address: r.address,
      latitude: r.latitude,
      longitude: r.longitude,
      assignedNgo: r.assignedNgo || 'Unassigned',
      assignedVeterinarian: r.assignedVeterinarian || 'None',
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
      // PII redacted
      reportedBy: '[REDACTED_PRIVACY]',
      reporterName: '[REDACTED_PRIVACY]',
      reporterPhone: '[REDACTED_PRIVACY]',
    };
  });

  return { reports: sanitizedReports, total: sanitizedReports.length };
});
