import { equipmentAccess, resourcesEnabled } from './equipment-access.server'
import { validateIncidentPeople, type IncidentPerson } from '@/lib/incident-people'
import { createServerFn } from '@tanstack/react-start'
import { getSession } from '@/lib/auth'
import { getDb } from '@/lib/db.server'
import type { AccessLevel } from '@/lib/access-control'
import {
  requireActiveUser,
  requireRole,
} from '@/lib/authorization.server'
import { getCustomerContext } from '@/lib/customer-context.server'
import {
  generateOriginalReportNumber,
  generateSupplementalReportNumber,
} from '@/lib/report-numbering.server'

export interface DashboardIncident {
  id: string
  userId: string
  reportNumber: string
  incidentDate: string
  location: string
  city: string
  state: string
  zipCode: string
  subjectName: string
  subjectPhone: string | null
  subjectDob: string | null
  violentFlag: number
  banBarFlag: number
  incidentCodes: string
  disposition: string
  narrative: string
  approvalStatus: 'Pending' | 'Approved' | 'Rejected'
  approvedBy: string | null
  approvedAt: string | null
  reviewFeedback: string | null
  reviewedBy: string | null
  reviewedAt: string | null
  createdAt: string
  caseFileId: string | null
  parentIncidentId: string | null
  reportType: string
  clientId: string | null
  siteId: string | null
}

export interface DashboardCaseFile {
  id: string
  userId: string
  caseNumber: string
  title: string
  status: string
  leadOfficer: string | null
  createdAt: string
  updatedAt: string
}

export interface DashboardEquipment {
  id: string
  userId: string
  name: string
  serialNumber: string
  status: string
  assignedTo: string | null
  updatedAt: string
}

export interface DashboardEvidence {
  id: string
  userId: string
  itemNumber: string
  description: string
  location: string
  status: string
  incidentId: string | null
  createdAt: string
}

export interface DashboardCustodyEvent {
  id: string
  userId: string
  evidenceId: string
  action: string
  actor: string
  note: string | null
  eventAt: string
}

export interface DashboardAttendanceLog {
  id: string
  userId: string
  eventType: string
  eventAt: string
  latitude: number | null
  longitude: number | null
  accuracy: number | null
}

export interface DashboardDirectoryUser {
  id: string
  email: string
  displayName: string | null
}

export const getDashboardData = createServerFn({
  method: 'GET',
}).handler(async () => {

  const authorizedUser = await requireRole([
    'user',
    'supervisor',
    'admin',
    'backend',
  ])

  const customer = await getCustomerContext()
  const userId = authorizedUser.id
  const accessLevel = authorizedUser.role
  const db = await getDb()


  const equipmentEnabled = await resourcesEnabled(customer.id)
  const canViewAllIncidents = [
    'admin',
    'backend',
  ].includes(accessLevel)

  const incidentQuery = canViewAllIncidents
    ? db.query<DashboardIncident>(`
        SELECT
          id,
          user_id AS "userId",
          report_number AS "reportNumber",
          incident_date AS "incidentDate",
          location,
          city,
          state,
          zip_code AS "zipCode",
          subject_name AS "subjectName",
          subject_phone AS "subjectPhone",
          subject_dob AS "subjectDob",
          violent_flag AS "violentFlag",
          ban_bar_flag AS "banBarFlag",
          incident_codes AS "incidentCodes",
          disposition,
          narrative,
          approval_status AS "approvalStatus",
          approved_by AS "approvedBy",
          approved_at AS "approvedAt",
          review_feedback AS "reviewFeedback",
          reviewed_by AS "reviewedBy",
          reviewed_at AS "reviewedAt",
          created_at AS "createdAt",
          case_file_id AS "caseFileId",
          parent_incident_id AS "parentIncidentId",
          report_type AS "reportType",
            client_id AS "clientId",
            site_id AS "siteId"
                FROM incidents
                WHERE customer_id = $1
                ORDER BY created_at DESC
                LIMIT 100
              `,
              [customer.id],
            )
    : db.query<DashboardIncident>(
        `
          SELECT
            id,
            user_id AS "userId",
            report_number AS "reportNumber",
            incident_date AS "incidentDate",
            location,
            city,
            state,
            zip_code AS "zipCode",
            subject_name AS "subjectName",
            subject_phone AS "subjectPhone",
            subject_dob AS "subjectDob",
            violent_flag AS "violentFlag",
            ban_bar_flag AS "banBarFlag",
            incident_codes AS "incidentCodes",
            disposition,
            narrative,
            approval_status AS "approvalStatus",
            approved_by AS "approvedBy",
            approved_at AS "approvedAt",
            review_feedback AS "reviewFeedback",
            reviewed_by AS "reviewedBy",
            reviewed_at AS "reviewedAt",
            created_at AS "createdAt",
            case_file_id AS "caseFileId",
            parent_incident_id AS "parentIncidentId",
            report_type AS "reportType",
            client_id AS "clientId",
            site_id AS "siteId"
          FROM incidents i
          WHERE i.customer_id = $2
            AND (
              i.user_id = $1
              OR
              EXISTS (
                SELECT 1
                FROM user_customer_assignments uca
                WHERE uca.user_id = $1
                  AND uca.customer_id = i.customer_id
              )
              OR EXISTS (
                SELECT 1
                FROM user_client_assignments ucla
                JOIN clients c
                  ON c.id = ucla.client_id
                AND c.customer_id = ucla.customer_id
                WHERE ucla.user_id = $1
                  AND ucla.customer_id = i.customer_id
                  AND ucla.client_id = i.client_id
                  AND c.status = 'active'
              )
              OR EXISTS (
                SELECT 1
                FROM user_site_assignments usa
                JOIN sites s
                  ON s.id = usa.site_id
                AND s.client_id = usa.client_id
                AND s.customer_id = usa.customer_id
                WHERE usa.user_id = $1
                  AND usa.customer_id = i.customer_id
                  AND usa.client_id = i.client_id
                  AND usa.site_id = i.site_id
                  AND s.status = 'active'
              )
            )
          ORDER BY i.created_at DESC
          LIMIT 100
        `,
        [userId, customer.id],
      )

  const [
    incidentsResult,
    caseFilesResult,
    equipmentResult,
    evidenceResult,
    custodyResult,
    attendanceResult,
    usersResult,
  ] = await Promise.all([
    incidentQuery,

    db.query<DashboardCaseFile>(
      `
        SELECT
          id,
          user_id AS "userId",
          case_number AS "caseNumber",
          title,
          status,
          lead_officer AS "leadOfficer",
          created_at AS "createdAt",
          updated_at AS "updatedAt"
          FROM case_files
          WHERE customer_id = $2
            AND (
              user_id = $1
              OR $3 IN ('admin', 'backend')
              OR (
                $3 = 'supervisor'
                AND (
                  EXISTS (
                    SELECT 1
                    FROM user_customer_assignments a
                    WHERE a.user_id = $1
                      AND a.customer_id = $2
                  )
                  OR EXISTS (
                    SELECT 1
                    FROM user_client_assignments a
                    WHERE a.user_id = $1
                      AND a.customer_id = $2
                      AND a.client_id = case_files.client_id
                  )
                  OR EXISTS (
                    SELECT 1
                    FROM user_site_assignments a
                    WHERE a.user_id = $1
                      AND a.customer_id = $2
                      AND a.client_id = case_files.client_id
                      AND a.site_id = case_files.site_id
                  )
                )
              )
            )
          ORDER BY updated_at DESC
          LIMIT 100
        `,
        [userId, customer.id, accessLevel],
      ),

    db.query<DashboardEquipment>(
      `
        SELECT
          id,
          user_id AS "userId",
          name,
          serial_number AS "serialNumber",
          status,
          assigned_to AS "assignedTo",
          updated_at AS "updatedAt"
        FROM equipment
        WHERE customer_id = $2
          AND (
            $1::text IS NOT NULL AND $3 IN ('admin', 'backend', 'supervisor') AND $4::boolean
          )
        ORDER BY updated_at DESC
        LIMIT 8
      `,
      [userId, customer.id, accessLevel, equipmentEnabled],
    ),

    db.query<DashboardEvidence>(
      `
        SELECT
          id,
          user_id AS "userId",
          item_number AS "itemNumber",
          description,
          location,
          status,
          incident_id AS "incidentId",
          created_at AS "createdAt"
        FROM evidence
        WHERE customer_id = $1
          AND (
            user_id = $2
            OR $3 IN ('admin', 'backend')
          )
        ORDER BY created_at DESC
        LIMIT 100
      `,
      [customer.id, userId, accessLevel],
    ),

    db.query<DashboardCustodyEvent>(
      `
        SELECT
          ce.id,
          ce.user_id AS "userId",
          ce.evidence_id AS "evidenceId",
          ce.action,
          ce.actor,
          ce.note,
          ce.event_at AS "eventAt"
          FROM custody_events ce
          WHERE ce.user_id = $1
            AND EXISTS (
              SELECT 1
              FROM evidence e
              WHERE e.id = ce.evidence_id
                AND e.customer_id = $2
            )
          ORDER BY ce.event_at DESC
          LIMIT 10
        `,
        [userId, customer.id],
    ),

    db.query<DashboardAttendanceLog>(
      `
        SELECT
          id,
          user_id AS "userId",
          event_type AS "eventType",
          event_at AS "eventAt",
          latitude,
          longitude,
          accuracy
        FROM attendance_logs
        WHERE user_id = $1
          AND customer_id = $2
        ORDER BY event_at DESC
        LIMIT 10
      `,
      [userId, customer.id],
    ),

    db.query<DashboardDirectoryUser>(
      `
        SELECT
          u.id,
          u.email,
          u.display_name AS "displayName"
        FROM users u
        WHERE COALESCE(u.is_archived, 0) = 0
          AND (
            u.id = $2
            OR EXISTS (
              SELECT 1
              FROM user_customer_assignments uca
              WHERE uca.user_id = u.id
                AND uca.customer_id = $1
            )
          )
        ORDER BY u.created_at ASC
        LIMIT 100
      `,
      [customer.id, userId],
    ),
  ])

  return {
    user: {
      id: authorizedUser.id,
      email: authorizedUser.email,
      displayName:
        usersResult.rows.find(user => user.id === authorizedUser.id)
          ?.displayName ?? null,
    },
    accessLevel,
    incidents: incidentsResult.rows,
    caseFiles: caseFilesResult.rows,
    equipment: equipmentResult.rows,
    evidence: evidenceResult.rows,
    events: custodyResult.rows,
    attendanceLogs: attendanceResult.rows,
    directoryUsers: usersResult.rows,
  }
})


export const createAttendanceLog = createServerFn({
  method: 'POST',
})
  .inputValidator(
    (data: {
      eventType: 'clock_in' | 'clock_out'
      latitude: number | null
      longitude: number | null
      accuracy: number | null
    }) => data,
  )
  .handler(async ({ data }) => {
    const authorizedUser = await requireActiveUser()
    const customer = await getCustomerContext()

    const db = await getDb()
    const now = new Date().toISOString()

    if (
      data.eventType !== 'clock_in' &&
      data.eventType !== 'clock_out'
    ) {
      throw new Error('Invalid attendance event type')
    }

    const result = await db.query<DashboardAttendanceLog>(
      `
        INSERT INTO attendance_logs (
          id,
          user_id,
          customer_id,
          event_type,
          event_at,
          latitude,
          longitude,
          accuracy
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING
          id,
          user_id AS "userId",
          event_type AS "eventType",
          event_at AS "eventAt",
          latitude,
          longitude,
          accuracy
      `,
      [
        crypto.randomUUID(),
        authorizedUser.id,
        customer.id,
        data.eventType,
        now,
        data.latitude,
        data.longitude,
        data.accuracy,
      ],
    )

    if (!result.rows[0]) {
      throw new Error('Attendance record could not be created')
    }

    return result.rows[0]
  })


export const reviewIncident = createServerFn({
  method: 'POST',
})
  .inputValidator(
    (data: {
      incidentId: string
      decision: 'Approved' | 'Rejected'
      feedback: string
    }) => data,
  )
  .handler(async ({ data }) => {
    const authorizedUser = await requireRole([
      'supervisor',
      'admin',
      'backend',
    ])

    const session = await getSession()

    if (!session?.user || session.user.id !== authorizedUser.id) {
      throw new Error('Authentication required')
    }

    if (
      data.decision !== 'Approved' &&
      data.decision !== 'Rejected'
    ) {
      throw new Error('Invalid review decision')
    }

    const feedback = data.feedback.trim()

    if (data.decision === 'Rejected' && !feedback) {
      throw new Error('Feedback is required when rejecting a report')
    }

    const customer = await getCustomerContext()
    const db = await getDb()

    const reviewedAt = new Date().toISOString()
    const reviewer =
      session.user.name ||
      session.user.email ||
      'Supervisor'

    const client = await db.connect()

    try {
      await client.query('BEGIN')

      // Lock the report to prevent simultaneous review decisions.
      const existingResult = await client.query<{
        id: string
        user_id: string
        report_number: string
        approval_status: string
      }>(
        `
          SELECT
            id,
            user_id,
            report_number,
            approval_status
          FROM incidents
          WHERE id = $1
            AND customer_id = $2
          FOR UPDATE
        `,
        [data.incidentId, customer.id],
      )

      const existing = existingResult.rows[0]

      if (!existing) {
        throw new Error('Incident not found')
      }

      if (authorizedUser.role === 'supervisor') {
        const access = await client.query(
          `
            SELECT 1
            FROM incidents i
            WHERE i.id = $1
              AND i.customer_id = $2
              AND (
                EXISTS (
                  SELECT 1
                  FROM user_customer_assignments a
                  WHERE a.user_id = $3
                    AND a.customer_id = i.customer_id
                )
                OR EXISTS (
                  SELECT 1
                  FROM user_client_assignments a
                  JOIN clients c
                    ON c.id = a.client_id
                  AND c.customer_id = a.customer_id
                  WHERE a.user_id = $3
                    AND a.customer_id = i.customer_id
                    AND a.client_id = i.client_id
                    AND c.status = 'active'
                )
                OR EXISTS (
                  SELECT 1
                  FROM user_site_assignments a
                  JOIN sites s
                    ON s.id = a.site_id
                  AND s.client_id = a.client_id
                  AND s.customer_id = a.customer_id
                  WHERE a.user_id = $3
                    AND a.customer_id = i.customer_id
                    AND a.client_id = i.client_id
                    AND a.site_id = i.site_id
                    AND s.status = 'active'
                )
              )
            LIMIT 1
          `,
          [data.incidentId, customer.id, authorizedUser.id],
        )

        if (access.rows.length === 0) {
          throw new Error(
            'You are not authorized to review this incident',
          )
        }
      }

      if (existing.approval_status !== 'Pending') {
        throw new Error(
          'Only pending reports may be approved or rejected',
        )
      }

      // Resolve the originating officer before changing the report.
      let recipientEmail: string | null = null

      if (data.decision === 'Rejected') {
        const officerResult = await client.query<{
          email: string
        }>(
          `
            SELECT email
            FROM users
            WHERE id = $1
              AND COALESCE(is_archived, 0) = 0
            LIMIT 1
          `,
          [existing.user_id],
        )

        recipientEmail = officerResult.rows[0]?.email ?? null

        if (!recipientEmail) {
          throw new Error(
            'Originating officer has no active email account',
          )
        }
      }

      // Apply the review decision.
      const result = await client.query<DashboardIncident>(
        `
          UPDATE incidents
          SET
            approval_status = $1,
            review_feedback = $2,
            reviewed_by = $3,
            reviewed_at = $4,
            approved_by =
              CASE
                WHEN $1 = 'Approved' THEN $3
                ELSE NULL
              END,
            approved_at =
              CASE
                WHEN $1 = 'Approved' THEN $4
                ELSE NULL
              END
          WHERE id = $5
            AND customer_id = $6
            AND approval_status = 'Pending'
          RETURNING
            id,
            user_id AS "userId",
            report_number AS "reportNumber",
            incident_date AS "incidentDate",
            location,
            city,
            state,
            zip_code AS "zipCode",
            subject_name AS "subjectName",
            subject_phone AS "subjectPhone",
            subject_dob AS "subjectDob",
            violent_flag AS "violentFlag",
            ban_bar_flag AS "banBarFlag",
            incident_codes AS "incidentCodes",
            disposition,
            narrative,
            approval_status AS "approvalStatus",
            approved_by AS "approvedBy",
            approved_at AS "approvedAt",
            review_feedback AS "reviewFeedback",
            reviewed_by AS "reviewedBy",
            reviewed_at AS "reviewedAt",
            created_at AS "createdAt",
            case_file_id AS "caseFileId",
            parent_incident_id AS "parentIncidentId",
            report_type AS "reportType",
            client_id AS "clientId",
            site_id AS "siteId"
        `,
        [
          data.decision,
          feedback || null,
          reviewer,
          reviewedAt,
          data.incidentId,
          customer.id,
        ],
      )

      const incident = result.rows[0]

      if (!incident) {
        throw new Error('Incident review could not be completed')
      }

      // Queue an email only when a report is rejected.
      if (data.decision === 'Rejected' && recipientEmail) {
        const payload = {
          reportNumber: existing.report_number,
          reviewer,
          feedback,
          reviewedAt,
        }

        await client.query(
          `
            INSERT INTO notification_outbox (
              id,
              customer_id,
              notification_type,
              reference_id,
              recipient_user_id,
              recipient_email,
              payload,
              status
            )
            VALUES (
              $1, $2, $3, $4, $5, $6, $7, 'pending'
            )
          `,
          [
            crypto.randomUUID(),
            customer.id,
            'incident_rejected',
            existing.id,
            existing.user_id,
            recipientEmail,
            JSON.stringify(payload),
          ],
        )
      }

      await client.query('COMMIT')

      return incident
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  })

export const getPanelEvidence = createServerFn({
  method: 'GET',
}).handler(async () => {
  const authorizedUser = await requireRole([
    'user',
    'supervisor',
    'admin',
    'backend',
  ])
  const customer = await getCustomerContext()
  const db = await getDb()

  const result = await db.query<DashboardEvidence>(
    `
      SELECT
        id,
        user_id AS "userId",
        item_number AS "itemNumber",
        description,
        location,
        status,
        incident_id AS "incidentId",
        created_at AS "createdAt"
      FROM evidence
      WHERE customer_id = $1
        AND (
          user_id = $2
          OR $3 IN ('admin', 'backend')
        )
      ORDER BY created_at DESC
      LIMIT 100
    `,
    [customer.id, authorizedUser.id, authorizedUser.role],
  )

  return result.rows
})


async function validateOperationalAssignment(
  db: ReturnType<typeof getDb>,
  customerId: string,
  userId: string,
  role: string,
  clientId: string | null,
  siteId: string | null,
) {
  if (!clientId && !siteId) return
  if (siteId && !clientId) throw new Error('Select a client before a site')
  const result = await db.query(
    `SELECT 1 FROM clients c
     LEFT JOIN sites s ON s.id = $2 AND s.client_id = c.id
       AND s.customer_id = c.customer_id AND s.status = 'active'
     WHERE c.id = $1 AND c.customer_id = $3 AND c.status = 'active'
       AND ($2::text IS NULL OR s.id IS NOT NULL)
       AND (
         $5 IN ('admin', 'backend')
         OR EXISTS (SELECT 1 FROM user_customer_assignments a WHERE a.user_id = $4 AND a.customer_id = $3)
         OR ($2::text IS NULL AND EXISTS (SELECT 1 FROM user_client_assignments a WHERE a.user_id = $4 AND a.customer_id = $3 AND a.client_id = c.id))
         OR ($2::text IS NULL AND EXISTS (SELECT 1 FROM user_site_assignments a WHERE a.user_id = $4 AND a.customer_id = $3 AND a.client_id = c.id))
         OR EXISTS (SELECT 1 FROM user_site_assignments a WHERE a.user_id = $4 AND a.customer_id = $3 AND a.client_id = c.id AND a.site_id = $2)
         OR EXISTS (SELECT 1 FROM user_client_assignments a WHERE a.user_id = $4 AND a.customer_id = $3 AND a.client_id = c.id)
       ) LIMIT 1`,
    [clientId, siteId, customerId, userId, role],
  )
  if (!result.rows.length) throw new Error('Client or site is not authorized or active')
}

// Link or unlink an existing original report and all its supplemental reports.
// Report content, approval status and report numbers are not modified.
export const assignIncidentToCaseFile = createServerFn({ method: 'POST' })
  .inputValidator((data: { incidentId: string; caseFileId: string | null }) => data)
  .handler(async ({ data }) => {
    const user = await requireRole(['user', 'supervisor', 'admin', 'backend'])
    const customer = await getCustomerContext()
    const db = await getDb()
    const connection = await db.connect()
    try {
      await connection.query('BEGIN')
      const incidentResult = await connection.query<{
        id: string; user_id: string; parent_incident_id: string | null;
        client_id: string | null; site_id: string | null
      }>(`SELECT id, user_id, parent_incident_id, client_id, site_id
          FROM incidents WHERE id = $1 AND customer_id = $2 FOR UPDATE`,
        [data.incidentId, customer.id])
      const selected = incidentResult.rows[0]
      if (!selected) throw new Error('Incident not found')
      const originalId = selected.parent_incident_id || selected.id
      const originalResult = await connection.query<{
        id: string; user_id: string; client_id: string | null; site_id: string | null
      }>(`SELECT id, user_id, client_id, site_id FROM incidents
          WHERE id = $1 AND customer_id = $2 AND parent_incident_id IS NULL FOR UPDATE`,
        [originalId, customer.id])
      const original = originalResult.rows[0]
      if (!original) throw new Error('Original incident not found')
      const permitted = user.role === 'admin' || user.role === 'backend' || original.user_id === user.id
      if (!permitted) {
        const scope = await connection.query(`SELECT 1 WHERE
          EXISTS (SELECT 1 FROM user_customer_assignments a WHERE a.user_id = $1 AND a.customer_id = $2)
          OR EXISTS (SELECT 1 FROM user_client_assignments a JOIN clients c
            ON c.id = a.client_id AND c.customer_id = a.customer_id AND c.status = 'active'
            WHERE a.user_id = $1 AND a.customer_id = $2 AND a.client_id = $3)
          OR EXISTS (SELECT 1 FROM user_site_assignments a JOIN sites s
            ON s.id = a.site_id AND s.customer_id = a.customer_id AND s.client_id = a.client_id AND s.status = 'active'
            WHERE a.user_id = $1 AND a.customer_id = $2 AND a.client_id = $3 AND a.site_id = $4)`,
          [user.id, customer.id, original.client_id, original.site_id])
        if (user.role !== 'supervisor' || !scope.rowCount) throw new Error('Not authorized to associate this report')
      }
      if (data.caseFileId) {
        const caseResult = await connection.query<{ id: string; client_id: string | null; site_id: string | null }>(
          `SELECT id, client_id, site_id FROM case_files WHERE id = $1 AND customer_id = $2 AND LOWER(status) NOT IN ('archived', 'closed') FOR UPDATE`,
          [data.caseFileId, customer.id])
        const caseFile = caseResult.rows[0]
        if (!caseFile) throw new Error('Active case file not found')
        await validateOperationalAssignment(db, customer.id, user.id, user.role, caseFile.client_id, caseFile.site_id)
        if (caseFile.client_id && original.client_id !== caseFile.client_id) throw new Error('Case file and report must belong to the same client')
        if (caseFile.site_id && original.site_id !== caseFile.site_id) throw new Error('Case file and report must belong to the same site')
      }
      await connection.query(`UPDATE incidents SET case_file_id = $1
        WHERE customer_id = $2 AND (id = $3 OR parent_incident_id = $3)`,
        [data.caseFileId || null, customer.id, originalId])
      // Notify the case owner and supervisors with scoped access only when a report is newly linked.
      if (data.caseFileId) {
        const caseDetails = await connection.query<{case_number:string;user_id:string}>(
          `SELECT case_number,user_id FROM case_files WHERE id=$1 AND customer_id=$2`,[data.caseFileId,customer.id])
        const reportDetails = await connection.query<{report_number:string}>(
          `SELECT report_number FROM incidents WHERE id=$1 AND customer_id=$2`,[originalId,customer.id])
        const caseRecord = caseDetails.rows[0]
        if (caseRecord) {
          await connection.query(`INSERT INTO workflow_notifications
            (id,customer_id,recipient_id,event_key,event_type,title,body,case_file_id,report_id,target_path)
            SELECT gen_random_uuid()::text,$1,u.id,$2,'case_report_added',$3,$4,$5,$6,'/app/cases?caseId='||$5
            FROM users u JOIN app_roles ar ON ar.user_id=u.id
            WHERE COALESCE(u.is_archived,0)=0 AND u.id<>$7
              AND (u.id=$8 OR (ar.role='supervisor' AND EXISTS (
                SELECT 1 FROM user_customer_assignments ca WHERE ca.user_id=u.id AND ca.customer_id=$1)))
            ON CONFLICT(customer_id,recipient_id,event_key) DO NOTHING`,
            [customer.id,`case-report:${data.caseFileId}:${originalId}`,
              `Report added to case ${caseRecord.case_number}`,
              `Report ${reportDetails.rows[0]?.report_number??originalId} was linked to case ${caseRecord.case_number}.`,
              data.caseFileId,originalId,user.id,caseRecord.user_id])
        }
      }
      await connection.query('COMMIT')
      return { incidentId: originalId, caseFileId: data.caseFileId || null }
    } catch (error) {
      await connection.query('ROLLBACK')
      throw error
    } finally { connection.release() }
  })

export const getCaseNotes = createServerFn({ method: 'GET' })
  .inputValidator((data: { caseFileId: string }) => data)
  .handler(async ({ data }) => {
    const user = await requireRole(['user', 'supervisor', 'admin', 'backend'])
    const customer = await getCustomerContext()
    const db = await getDb()
    const file = await db.query<{ id: string; user_id: string; client_id: string | null; site_id: string | null }>(
      `SELECT id, user_id, client_id, site_id FROM case_files WHERE id = $1 AND customer_id = $2`,
      [data.caseFileId, customer.id],
    )
    const record = file.rows[0]
    if (!record) throw new Error('Case file not found')
    if (user.role !== 'admin' && user.role !== 'backend' && user.id !== record.user_id) {
      await validateOperationalAssignment(db, customer.id, user.id, user.role, record.client_id, record.site_id)
    }
    const result = await db.query<{ id: string; note: string; authorId: string; createdAt: string }>(
      `SELECT id, note, author_id AS "authorId", created_at AS "createdAt"
       FROM case_file_notes WHERE case_file_id = $1 AND customer_id = $2 ORDER BY created_at DESC`,
      [data.caseFileId, customer.id],
    )
    return result.rows
  })

export const addCaseNote = createServerFn({ method: 'POST' })
  .inputValidator((data: { caseFileId: string; note: string }) => data)
  .handler(async ({ data }) => {
    const user = await requireRole(['user', 'supervisor', 'admin', 'backend'])
    const customer = await getCustomerContext()
    const db = await getDb()
    const note = data.note.trim()
    if (!note || note.length > 10000) throw new Error('Note must be between 1 and 10000 characters')
    const file = await db.query<{ user_id: string; client_id: string | null; site_id: string | null }>(
      `SELECT user_id, client_id, site_id FROM case_files WHERE id = $1 AND customer_id = $2 AND LOWER(status) NOT IN ('archived', 'closed')`,
      [data.caseFileId, customer.id],
    )
    const record = file.rows[0]
    if (!record) throw new Error('Active case file not found')
    if (user.role !== 'admin' && user.role !== 'backend' && user.id !== record.user_id) {
      if (user.role !== 'supervisor') throw new Error('Not authorized to add notes to this case')
      await validateOperationalAssignment(db, customer.id, user.id, user.role, record.client_id, record.site_id)
    }
    await db.query(
      `INSERT INTO case_file_notes (id, customer_id, case_file_id, author_id, note, created_at)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [crypto.randomUUID(), customer.id, data.caseFileId, user.id, note, new Date().toISOString()],
    )
    return { saved: true }
  })

export const createCaseFile = createServerFn({
  method: 'POST',
})
  .inputValidator(
    (data: {
      caseNumber: string
      title: string
      clientId: string | null
      siteId: string | null
    }) => data,
  )
  .handler(async ({ data }) => {
    const authorizedUser = await requireRole([
      'user',
      'supervisor',
      'admin',
      'backend',
    ])

    const customer = await getCustomerContext()
    const db = await getDb()
    const now = new Date().toISOString()
    const clientId = data.clientId || null
    const siteId = data.siteId || null
    await validateOperationalAssignment(db, customer.id, authorizedUser.id, authorizedUser.role, clientId, siteId)

    const caseNumber = data.caseNumber.trim()
    const title = data.title.trim()

    if (!caseNumber || !title) {
      throw new Error('Case number and title are required')
    }

    const result = await db.query<DashboardCaseFile>(
      `
        INSERT INTO case_files (
          id,
          user_id,
          customer_id,
          client_id,
          site_id,
          case_number,
          title,
          status,
          lead_officer,
          created_at,
          updated_at
        )
        VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11
        )
        RETURNING
          id,
          user_id AS "userId",
          case_number AS "caseNumber",
          title,
          status,
          lead_officer AS "leadOfficer",
          created_at AS "createdAt",
          updated_at AS "updatedAt"
      `,
      [
        crypto.randomUUID(),
        authorizedUser.id,
        customer.id,
        clientId,
        siteId,
        caseNumber,
        title,
        'Open',
        authorizedUser.id,
        now,
        now,
      ],
    )

    if (!result.rows[0]) {
      throw new Error('Case file could not be created')
    }

        return result.rows[0]
      })


export const createEquipment = createServerFn({
  method: 'POST',
})
  .inputValidator(
    (data: {
      name: string
      serialNumber: string
      assignedTo: string
      clientId: string | null
      siteId: string | null
    }) => data,
  )
  .handler(async ({ data }) => {
    const {user: authorizedUser, customer} = await equipmentAccess()
    const db = await getDb()
    const now = new Date().toISOString()
    const clientId = data.clientId || null
    const siteId = data.siteId || null
    await validateOperationalAssignment(db, customer.id, authorizedUser.id, authorizedUser.role, clientId, siteId)

    const name = data.name.trim()
    const serialNumber = data.serialNumber.trim()

    if (!name || !serialNumber) {
      throw new Error(
        'Equipment name and serial number are required',
      )
    }

    const result = await db.query<DashboardEquipment>(
      `
        INSERT INTO equipment (
          id,
          user_id,
          customer_id,
          client_id,
          site_id,
          name,
          serial_number,
          status,
          assigned_to,
          updated_at
        )
        VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10
        )
        RETURNING
          id,
          user_id AS "userId",
          name,
          serial_number AS "serialNumber",
          status,
          assigned_to AS "assignedTo",
          updated_at AS "updatedAt"
      `,
      [
        crypto.randomUUID(),
        authorizedUser.id,
        customer.id,
        clientId,
        siteId,
        name,
        serialNumber,
        'Available',
        data.assignedTo || authorizedUser.id,
        now,
      ],
    )

    if (!result.rows[0]) {
      throw new Error('Equipment could not be created')
    }

    return result.rows[0]
  })


export const createEvidence = createServerFn({
  method: 'POST',
})
  .inputValidator(
    (data: {
      itemNumber: string
      description: string
      location: string
    }) => data,
  )
  .handler(async ({ data }) => {
    const authorizedUser = await requireRole([
      'user',
      'supervisor',
      'admin',
      'backend',
    ])

    const session = await getSession()

    if (!session?.user || session.user.id !== authorizedUser.id) {
      throw new Error('Authentication required')
    }

    const customer = await getCustomerContext()
    const db = await getDb()
    const now = new Date().toISOString()

    const itemNumber = data.itemNumber.trim()
    const description = data.description.trim()
    const location = data.location.trim()

    if (!itemNumber || !description || !location) {
      throw new Error(
        'Item number, description, and location are required',
      )
    }

    const client = await db.connect()

    try {
      await client.query('BEGIN')

      const evidenceResult = await client.query<DashboardEvidence>(
        `
          INSERT INTO evidence (
            id,
            user_id,
            customer_id,
            item_number,
            description,
            location,
            status,
            created_at
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
          RETURNING
            id,
            user_id AS "userId",
            item_number AS "itemNumber",
            description,
            location,
            status,
            incident_id AS "incidentId",
            created_at AS "createdAt"
        `,
        [
          crypto.randomUUID(),
          authorizedUser.id,
          customer.id,
          itemNumber,
          description,
          location,
          'In custody',
          now,
        ],
      )

      const evidence = evidenceResult.rows[0]

      if (!evidence) {
        throw new Error('Evidence record could not be created')
      }

      await client.query(
        `
          INSERT INTO custody_events (
            id,
            user_id,
            evidence_id,
            action,
            actor,
            note,
            event_at
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7)
        `,
        [
          crypto.randomUUID(),
          authorizedUser.id,
          evidence.id,
          'Item received',
          session.user.name ||
            session.user.email ||
            'Current officer',
          'Initial intake',
          now,
        ],
      )

      await client.query('COMMIT')

      return evidence
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  })


export const updateEvidenceIncident = createServerFn({
  method: 'POST',
})
  .inputValidator(
    (data: {
      evidenceId: string
      incidentId: string | null
    }) => data,
  )
  .handler(async ({ data }) => {
    const authorizedUser = await requireRole([
      'user',
      'supervisor',
      'admin',
      'backend',
    ])

    const customer = await getCustomerContext()
    const db = await getDb()

    const result = await db.query<DashboardEvidence>(
      `
        UPDATE evidence
        SET incident_id = $1
        WHERE id = $2
          AND customer_id = $4
          AND (
            user_id = $3
            OR $5 IN ('admin', 'backend')
          )
          AND (
            $1::text IS NULL
            OR EXISTS (
              SELECT 1
              FROM incidents
              WHERE incidents.id = $1
                AND incidents.customer_id = $4
                AND (
                  $5 IN ('admin', 'backend')
                  OR incidents.user_id = $3
                  OR (
                    $5 = 'supervisor'
                    AND (
                      EXISTS (
                        SELECT 1 FROM user_customer_assignments a
                        WHERE a.user_id = $3 AND a.customer_id = incidents.customer_id
                      )
                      OR EXISTS (
                        SELECT 1 FROM user_client_assignments a
                        JOIN clients c ON c.id = a.client_id
                          AND c.customer_id = a.customer_id AND c.status = 'active'
                        WHERE a.user_id = $3 AND a.customer_id = incidents.customer_id
                          AND a.client_id = incidents.client_id
                      )
                      OR EXISTS (
                        SELECT 1 FROM user_site_assignments a
                        JOIN sites s ON s.id = a.site_id
                          AND s.client_id = a.client_id AND s.customer_id = a.customer_id
                          AND s.status = 'active'
                        WHERE a.user_id = $3 AND a.customer_id = incidents.customer_id
                          AND a.client_id = incidents.client_id
                          AND a.site_id = incidents.site_id
                      )
                    )
                  )
                )
            )
          )
        RETURNING
          id,
          user_id AS "userId",
          item_number AS "itemNumber",
          description,
          location,
          status,
          incident_id AS "incidentId",
          created_at AS "createdAt"
      `,
      [
        data.incidentId,
        data.evidenceId,
        authorizedUser.id,
        customer.id,
        authorizedUser.role,
      ],
    )

    if (!result.rows[0]) {
      throw new Error('Evidence item not found')
    }

    return result.rows[0]
  })



async function replaceIncidentPeople(client: import('pg').PoolClient, incidentId: string, customerId: string, people: IncidentPerson[], actorId: string) {
  // Keep existing person identifiers when supplied; enforce ownership through incident_id/customer_id.
  const old = await client.query<{id:string}>(
    'SELECT id FROM incident_involved_persons WHERE incident_id=$1 AND customer_id=$2', [incidentId, customerId])
  const before = await client.query('SELECT * FROM incident_involved_persons WHERE incident_id=$1 AND customer_id=$2 ORDER BY sort_order,id', [incidentId, customerId])
  const oldIds = new Set(old.rows.map(r => r.id))
  const retained = new Set<string>()
  for (const [position, person] of people.entries()) {
    const id = person.id && oldIds.has(person.id) && !retained.has(person.id) ? person.id : crypto.randomUUID()
    retained.add(id)
    await client.query(`INSERT INTO incident_involved_persons
      (id, incident_id, customer_id, name, date_of_birth, phone, email, address, relationships, comments, sort_order)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
      ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name,date_of_birth=EXCLUDED.date_of_birth,
      phone=EXCLUDED.phone,email=EXCLUDED.email,address=EXCLUDED.address,
      relationships=EXCLUDED.relationships,comments=EXCLUDED.comments,sort_order=EXCLUDED.sort_order,
      updated_at=NOW() WHERE incident_involved_persons.incident_id=$2 AND incident_involved_persons.customer_id=$3`,
      [id, incidentId, customerId, person.name, person.dateOfBirth || null, person.phone || null,
       person.email || null, person.address || null, person.relationships, person.comments || '', position])
  }
  await client.query(`INSERT INTO incident_involved_person_audit(id,incident_id,customer_id,actor_id,previous_records,occurred_at)
    VALUES ($1,$2,$3,$4,$5,NOW())`,[crypto.randomUUID(),incidentId,customerId,actorId,JSON.stringify(before.rows)])
  for (const oldId of oldIds) if (!retained.has(oldId)) {
    await client.query('DELETE FROM incident_involved_persons WHERE id=$1 AND incident_id=$2 AND customer_id=$3', [oldId, incidentId, customerId])
  }
}

export const getIncidentPeople = createServerFn({ method: 'GET' })
  .inputValidator((data: { incidentId: string }) => data)
  .handler(async ({data}) => {
    const user = await requireActiveUser()
    if (user.role === 'support') throw new Error('Not authorized')
    const customer = await getCustomerContext()
    const db = await getDb()
    const incident = await db.query('SELECT id FROM incidents WHERE id=$1 AND customer_id=$2', [data.incidentId, customer.id])
    if (!incident.rowCount) throw new Error('Incident not found')
    const result = await db.query(`SELECT id,name,COALESCE(date_of_birth::text,'') AS "dateOfBirth",COALESCE(phone,'') AS phone,
      COALESCE(email,'') AS email,COALESCE(address,'') AS address,relationships,
      COALESCE(comments,'') AS comments FROM incident_involved_persons
      WHERE incident_id=$1 AND customer_id=$2 ORDER BY sort_order,id`, [data.incidentId, customer.id])
    return result.rows as IncidentPerson[]
  })

export const saveIncident = createServerFn({
  method: 'POST',
})
  .inputValidator(
    (data: {
      id: string | null
      reportNumber: string
      incidentDate: string
      location: string
      city: string
      state: string
      zipCode: string
      subjectName: string
      subjectPhone: string | null
      subjectDob: string | null
      violentFlag: number
      banBarFlag: number
      incidentCodes: string
      disposition: string
      narrative: string
      approvalStatus: 'Pending' | 'Approved' | 'Rejected'
      reviewFeedback: string | null
      reviewedBy: string | null
      reviewedAt: string | null
      createdAt: string
      caseFileId: string | null
      parentIncidentId: string | null
      reportType: string
      clientId: string | null
      siteId: string | null
      involvedPeople: IncidentPerson[]
    }) => data,
  )
  .handler(async ({ data }) => {
    const authorizedUser = await requireActiveUser()

    if (authorizedUser.role === 'support') {
      throw new Error('Support cannot modify incident reports')
    }

    const customer = await getCustomerContext()
    const db = await getDb()
    const now = new Date().toISOString()
    const involvedPeople = validateIncidentPeople(data.involvedPeople)

    const client = await db.connect()

    try {
      await client.query('BEGIN')

      let clientId: string | null = null
      let siteId: string | null = null

      // Optional location selection. Never infer a location on the server:
      // an explicit "Not assigned" selection must remain null.
      if (!data.parentIncidentId) {
        clientId = data.clientId || null
        siteId = data.siteId || null

        if (siteId && !clientId) {
          throw new Error('Select a client before selecting a site')
        }

        if (clientId) {
          const authorizedClient = await client.query(
            `
              SELECT 1 FROM clients c
              WHERE c.id = $1 AND c.customer_id = $2
                AND c.status = 'active'
                AND (
                  EXISTS (
                    SELECT 1 FROM user_customer_assignments a
                    WHERE a.user_id = $3 AND a.customer_id = c.customer_id
                  )
                  OR EXISTS (
                    SELECT 1 FROM user_client_assignments a
                    WHERE a.user_id = $3 AND a.customer_id = c.customer_id
                      AND a.client_id = c.id
                  )
                  OR EXISTS (
                    SELECT 1 FROM user_site_assignments a
                    WHERE a.user_id = $3 AND a.customer_id = c.customer_id
                      AND a.client_id = c.id
                  )
                )
              LIMIT 1
            `,
            [clientId, customer.id, authorizedUser.id],
          )
          if (authorizedClient.rowCount !== 1) {
            throw new Error('Client is not authorized or active')
          }
        }

        if (siteId) {
          const authorizedSite = await client.query(
            `
              SELECT 1 FROM sites s
              JOIN clients c ON c.id = s.client_id
                AND c.customer_id = s.customer_id
              WHERE s.id = $1 AND s.client_id = $2
                AND s.customer_id = $3 AND s.status = 'active'
                AND c.status = 'active'
                AND (
                  EXISTS (
                    SELECT 1 FROM user_customer_assignments a
                    WHERE a.user_id = $4 AND a.customer_id = s.customer_id
                  )
                  OR EXISTS (
                    SELECT 1 FROM user_client_assignments a
                    WHERE a.user_id = $4 AND a.customer_id = s.customer_id
                      AND a.client_id = s.client_id
                  )
                  OR EXISTS (
                    SELECT 1 FROM user_site_assignments a
                    WHERE a.user_id = $4 AND a.customer_id = s.customer_id
                      AND a.client_id = s.client_id AND a.site_id = s.id
                  )
                )
              LIMIT 1
            `,
            [siteId, clientId, customer.id, authorizedUser.id],
          )
          if (authorizedSite.rowCount !== 1) {
            throw new Error('Site is not authorized or active')
          }
        }
      }

      // --------------------------------------------------
      // EDIT EXISTING INCIDENT
      // --------------------------------------------------

      if (data.id) {
        const existingResult = await client.query<{
          id: string
          user_id: string
          approval_status: string
          client_id: string | null
          site_id: string | null
        }>(
          `
            SELECT
              id,
              user_id,
              approval_status,
              client_id,
              site_id
            FROM incidents
            WHERE id = $1
              AND customer_id = $2
            FOR UPDATE
          `,
          [data.id, customer.id],
        )

        const existing = existingResult.rows[0]

        if (!existing) {
          throw new Error('Incident not found')
        }

        if (
          existing.user_id !== authorizedUser.id &&
          authorizedUser.role !== 'backend'
        ) {
          throw new Error(
            'You cannot edit another officer’s report',
          )
        }

        if (data.parentIncidentId) {
          clientId = existing.client_id
          siteId = existing.site_id
        }

        if (existing.approval_status === 'Approved') {
          throw new Error(
            'Approved reports cannot be edited. Create a supplemental report.',
          )
        }

        const result = await client.query<DashboardIncident>(
          `
            UPDATE incidents
            SET
              incident_date = $1,
              location = $2,
              city = $3,
              state = $4,
              zip_code = $5,
              subject_name = $6,
              subject_phone = $7,
              subject_dob = $8,
              violent_flag = $9,
              ban_bar_flag = $10,
              incident_codes = $11,
              disposition = $12,
              narrative = $13,
              approval_status = 'Pending',
              review_feedback = NULL,
              reviewed_by = NULL,
              reviewed_at = NULL,
              client_id = $16,
              site_id = $17
            WHERE id = $14
              AND customer_id = $15
            RETURNING
              id,
              user_id AS "userId",
              report_number AS "reportNumber",
              incident_date AS "incidentDate",
              location,
              city,
              state,
              zip_code AS "zipCode",
              subject_name AS "subjectName",
              subject_phone AS "subjectPhone",
              subject_dob AS "subjectDob",
              violent_flag AS "violentFlag",
              ban_bar_flag AS "banBarFlag",
              incident_codes AS "incidentCodes",
              disposition,
              narrative,
              approval_status AS "approvalStatus",
              approved_by AS "approvedBy",
              approved_at AS "approvedAt",
              review_feedback AS "reviewFeedback",
              reviewed_by AS "reviewedBy",
              reviewed_at AS "reviewedAt",
              created_at AS "createdAt",
              case_file_id AS "caseFileId",
              parent_incident_id AS "parentIncidentId",
              report_type AS "reportType",
            client_id AS "clientId",
            site_id AS "siteId"
          `,
          [
            data.incidentDate,
            data.location,
            data.city,
            data.state,
            data.zipCode,
            data.subjectName,
            data.subjectPhone,
            data.subjectDob,
            data.violentFlag,
            data.banBarFlag,
            data.incidentCodes,
            data.disposition,
            data.narrative,
            data.id,
            customer.id,
            clientId,
            siteId,
          ],
        )

        const updatedIncident = result.rows[0]

        if (!updatedIncident) {
          throw new Error('Incident update failed')
        }

        await replaceIncidentPeople(client, updatedIncident.id, customer.id, involvedPeople, authorizedUser.id)
        await client.query('COMMIT')

        return updatedIncident
      }

      // --------------------------------------------------
      // CREATE NEW ORIGINAL OR SUPPLEMENTAL
      // --------------------------------------------------

      const isSupplemental = Boolean(data.parentIncidentId)

      let reportNumber: string
      let parentIncidentId: string | null = null

      let caseFileId: string | null = null

      if (!isSupplemental && data.caseFileId) {
        const chosenCase = await client.query<{ client_id: string | null; site_id: string | null }>(
          `SELECT client_id, site_id FROM case_files
           WHERE id = $1 AND customer_id = $2 AND LOWER(status) NOT IN ('closed', 'archived')`,
          [data.caseFileId, customer.id],
        )
        const target = chosenCase.rows[0]
        if (!target) throw new Error('Active case file not found')
        await validateOperationalAssignment(db, customer.id, authorizedUser.id, authorizedUser.role, target.client_id, target.site_id)
        if (target.client_id && target.client_id !== clientId) throw new Error('Case file client does not match report client')
        if (target.site_id && target.site_id !== siteId) throw new Error('Case file site does not match report site')
        caseFileId = data.caseFileId
      }

      if (isSupplemental) {
        // Resolve the original incident even if the user
        // selected an existing supplemental.

        const selectedResult = await client.query<{
          id: string
          parent_incident_id: string | null
        }>(
          `
            SELECT
              id,
              parent_incident_id
            FROM incidents
            WHERE id = $1
              AND customer_id = $2
          `,
          [data.parentIncidentId, customer.id],
        )

        const selected = selectedResult.rows[0]

        if (!selected) {
          throw new Error('Selected incident not found')
        }

        parentIncidentId =
          selected.parent_incident_id || selected.id

        // The original incident is authoritative for
        // organizational and case-file associations.
        const originalResult = await client.query<{
          id: string
          client_id: string | null
          site_id: string | null
          case_file_id: string | null
        }>(
          `
            SELECT
              id,
              client_id,
              site_id,
              case_file_id
            FROM incidents
            WHERE id = $1
              AND customer_id = $2
              AND parent_incident_id IS NULL
            FOR UPDATE
          `,
          [parentIncidentId, customer.id],
        )
        const original = originalResult.rows[0]

          if (!original) {
            throw new Error('Original incident not found')
          }

          const parentAccess = await client.query(
            `
              SELECT 1
              FROM incidents i
              WHERE i.id = $1
                AND i.customer_id = $2
                AND (
                  i.user_id = $3
                  OR $4 = 'backend'
                  OR EXISTS (
                    SELECT 1
                    FROM user_customer_assignments a
                    WHERE a.user_id = $3
                      AND a.customer_id = i.customer_id
                  )
                  OR EXISTS (
                    SELECT 1
                    FROM user_client_assignments a
                    JOIN clients c ON c.id = a.client_id
                    WHERE a.user_id = $3
                      AND a.customer_id = i.customer_id
                      AND a.client_id = i.client_id
                      AND c.customer_id = i.customer_id
                      AND c.status = 'active'
                  )
                  OR EXISTS (
                    SELECT 1
                    FROM user_site_assignments a
                    JOIN sites s ON s.id = a.site_id
                    WHERE a.user_id = $3
                      AND a.customer_id = i.customer_id
                      AND a.client_id = i.client_id
                      AND a.site_id = i.site_id
                      AND s.customer_id = i.customer_id
                      AND s.status = 'active'
                  )
                )
              LIMIT 1
            `,
            [
              original.id,
              customer.id,
              authorizedUser.id,
              authorizedUser.role,
            ],
          )

          if (parentAccess.rows.length === 0) {
            throw new Error(
              'You are not authorized to create a supplemental report for this incident',
            )
          }

        clientId = original.client_id
        siteId = original.site_id
        caseFileId = original.case_file_id

        // Numbering is serialized by locking the
        // original incident within this transaction.

        reportNumber =
          await generateSupplementalReportNumber(
            client,
            customer.id,
            parentIncidentId,
          )
      } else {
        // One annual sequence across the entire customer,
        // regardless of client or site.

        const reportYear = new Date().getFullYear()

        const generated =
          await generateOriginalReportNumber(
            client,
            customer.id,
            reportYear,
          )

        reportNumber = generated.reportNumber
      }

      // --------------------------------------------------
      // INSERT INCIDENT
      // --------------------------------------------------

      const result = await client.query<DashboardIncident>(
        `
          INSERT INTO incidents (
            id,
            user_id,
            customer_id,
            report_number,
            incident_date,
            location,
            city,
            state,
            zip_code,
            subject_name,
            subject_phone,
            subject_dob,
            violent_flag,
            ban_bar_flag,
            incident_codes,
            disposition,
            narrative,
            approval_status,
            review_feedback,
            reviewed_by,
            reviewed_at,
            created_at,
            client_id,
            site_id,
            case_file_id,
            parent_incident_id,
            report_type
          )
          VALUES (
            $1, $2, $3, $4, $5,
            $6, $7, $8, $9, $10,
            $11, $12, $13, $14, $15,
            $16, $17, 'Pending', NULL,
            NULL, NULL, $18, $19, $20,
            $21, $22, $23
          )
          RETURNING
            id,
            user_id AS "userId",
            report_number AS "reportNumber",
            incident_date AS "incidentDate",
            location,
            city,
            state,
            zip_code AS "zipCode",
            subject_name AS "subjectName",
            subject_phone AS "subjectPhone",
            subject_dob AS "subjectDob",
            violent_flag AS "violentFlag",
            ban_bar_flag AS "banBarFlag",
            incident_codes AS "incidentCodes",
            disposition,
            narrative,
            approval_status AS "approvalStatus",
            approved_by AS "approvedBy",
            approved_at AS "approvedAt",
            review_feedback AS "reviewFeedback",
            reviewed_by AS "reviewedBy",
            reviewed_at AS "reviewedAt",
            created_at AS "createdAt",
            case_file_id AS "caseFileId",
            parent_incident_id AS "parentIncidentId",
            report_type AS "reportType",
            client_id AS "clientId",
            site_id AS "siteId"
        `,
        [
          crypto.randomUUID(),
          authorizedUser.id,
          customer.id,
          reportNumber,
          data.incidentDate || now.slice(0, 10),
          data.location,
          data.city,
          data.state,
          data.zipCode,
          data.subjectName,
          data.subjectPhone,
          data.subjectDob,
          data.violentFlag,
          data.banBarFlag,
          data.incidentCodes,
          data.disposition,
          data.narrative,
          now,
          clientId,
          siteId,
          caseFileId,
          parentIncidentId,
          isSupplemental ? 'Supplemental' : 'Original',
        ],
      )

      const incident = result.rows[0]

      if (!incident) {
        throw new Error('Incident could not be created')
      }

      await replaceIncidentPeople(client, incident.id, customer.id, involvedPeople, authorizedUser.id)
      await client.query('COMMIT')

      return incident
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  })
