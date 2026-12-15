--
-- PostgreSQL database dump
--


-- Dumped from database version 18.6 (Debian 18.6-1.pgdg13+2)
-- Dumped by pg_dump version 18.6




--
-- Name: account; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.account (
    id text NOT NULL,
    "accountId" text NOT NULL,
    "providerId" text NOT NULL,
    "userId" text NOT NULL,
    "accessToken" text,
    "refreshToken" text,
    "idToken" text,
    "accessTokenExpiresAt" timestamp without time zone,
    "refreshTokenExpiresAt" timestamp without time zone,
    scope text,
    password text,
    "createdAt" timestamp without time zone NOT NULL,
    "updatedAt" timestamp without time zone NOT NULL
);


--
-- Name: app_roles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.app_roles (
    id text NOT NULL,
    user_id text NOT NULL,
    role text DEFAULT 'user'::text NOT NULL,
    created_at text NOT NULL,
    updated_at text NOT NULL,
    CONSTRAINT app_roles_role_check CHECK ((role = ANY (ARRAY['user'::text, 'investigator'::text, 'office_staff'::text, 'supervisor'::text, 'admin'::text, 'support'::text, 'backend'::text])))
);


--
-- Name: attendance_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.attendance_logs (
    id text NOT NULL,
    user_id text NOT NULL,
    event_type text NOT NULL,
    event_at text NOT NULL,
    latitude real,
    longitude real,
    accuracy real,
    customer_id text,
    client_id text,
    site_id text,
    CONSTRAINT attendance_logs_organization_check CHECK ((((client_id IS NULL) OR (customer_id IS NOT NULL)) AND ((site_id IS NULL) OR ((customer_id IS NOT NULL) AND (client_id IS NOT NULL)))))
);


--
-- Name: billing_contract_rates; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.billing_contract_rates (
    id text NOT NULL,
    contract_id text NOT NULL,
    classification text NOT NULL,
    billing_rate numeric(12,2) NOT NULL,
    effective_from date NOT NULL,
    effective_to date,
    CONSTRAINT billing_contract_rates_billing_rate_check CHECK ((billing_rate >= (0)::numeric)),
    CONSTRAINT billing_contract_rates_check CHECK (((effective_to IS NULL) OR (effective_to >= effective_from))),
    CONSTRAINT billing_contract_rates_classification_check CHECK ((classification = ANY (ARRAY['officer'::text, 'supervisor'::text, 'manager'::text])))
);


--
-- Name: billing_contracts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.billing_contracts (
    id text NOT NULL,
    customer_id text NOT NULL,
    name text NOT NULL,
    active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: case_file_notes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.case_file_notes (
    id text NOT NULL,
    customer_id text NOT NULL,
    case_file_id text NOT NULL,
    author_id text NOT NULL,
    note text NOT NULL,
    created_at text NOT NULL
);


--
-- Name: case_files; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.case_files (
    id text NOT NULL,
    user_id text NOT NULL,
    case_number text NOT NULL,
    title text NOT NULL,
    status text DEFAULT 'Open'::text NOT NULL,
    lead_officer text,
    created_at text NOT NULL,
    updated_at text NOT NULL,
    customer_id text,
    client_id text,
    site_id text,
    CONSTRAINT case_files_organization_check CHECK ((((client_id IS NULL) OR (customer_id IS NOT NULL)) AND ((site_id IS NULL) OR ((customer_id IS NOT NULL) AND (client_id IS NOT NULL)))))
);


--
-- Name: clients; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.clients (
    id text NOT NULL,
    customer_id text NOT NULL,
    client_code text NOT NULL,
    name text NOT NULL,
    status text DEFAULT 'active'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: custody_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.custody_events (
    id text NOT NULL,
    user_id text NOT NULL,
    evidence_id text NOT NULL,
    action text NOT NULL,
    actor text NOT NULL,
    note text,
    event_at text NOT NULL
);


--
-- Name: customer_report_sequences; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.customer_report_sequences (
    customer_id text NOT NULL,
    report_year integer NOT NULL,
    last_sequence integer DEFAULT 0 NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT customer_report_sequences_last_sequence_check CHECK (((last_sequence >= 0) AND (last_sequence <= 9999))),
    CONSTRAINT customer_report_sequences_report_year_check CHECK (((report_year >= 2000) AND (report_year <= 9999)))
);


--
-- Name: customer_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.customer_settings (
    id text NOT NULL,
    customer_code text NOT NULL,
    name text NOT NULL,
    website_slug text NOT NULL,
    status text DEFAULT 'active'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT customer_status_check CHECK ((status = ANY (ARRAY['active'::text, 'suspended'::text, 'inactive'::text])))
);


--
-- Name: equipment; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.equipment (
    id text NOT NULL,
    user_id text NOT NULL,
    name text NOT NULL,
    serial_number text NOT NULL,
    status text DEFAULT 'Available'::text NOT NULL,
    assigned_to text,
    updated_at text NOT NULL,
    customer_id text,
    client_id text,
    site_id text,
    CONSTRAINT equipment_organization_check CHECK ((((client_id IS NULL) OR (customer_id IS NOT NULL)) AND ((site_id IS NULL) OR ((customer_id IS NOT NULL) AND (client_id IS NOT NULL)))))
);


--
-- Name: equipment_transactions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.equipment_transactions (
    id text NOT NULL,
    customer_id text NOT NULL,
    equipment_id text NOT NULL,
    action text NOT NULL,
    employee_id text,
    actor_id text NOT NULL,
    condition_note text DEFAULT ''::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT equipment_transactions_action_check CHECK ((action = ANY (ARRAY['issue'::text, 'return'::text])))
);


--
-- Name: evidence; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.evidence (
    id text NOT NULL,
    user_id text NOT NULL,
    item_number text NOT NULL,
    description text NOT NULL,
    location text NOT NULL,
    status text DEFAULT 'In custody'::text NOT NULL,
    created_at text NOT NULL,
    incident_id text,
    customer_id text,
    client_id text,
    site_id text,
    CONSTRAINT evidence_organization_check CHECK ((((client_id IS NULL) OR (customer_id IS NOT NULL)) AND ((site_id IS NULL) OR ((customer_id IS NOT NULL) AND (client_id IS NOT NULL)))))
);


--
-- Name: incidents; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.incidents (
    id text NOT NULL,
    user_id text NOT NULL,
    report_number text NOT NULL,
    incident_date text NOT NULL,
    location text NOT NULL,
    subject_name text NOT NULL,
    subject_phone text,
    subject_dob text,
    violent_flag integer DEFAULT 0 NOT NULL,
    ban_bar_flag integer DEFAULT 0 NOT NULL,
    incident_codes text NOT NULL,
    disposition text NOT NULL,
    narrative text NOT NULL,
    created_at text NOT NULL,
    approval_status text DEFAULT 'Pending'::text NOT NULL,
    approved_by text,
    approved_at text,
    city text DEFAULT ''::text NOT NULL,
    state text DEFAULT ''::text NOT NULL,
    zip_code text DEFAULT ''::text NOT NULL,
    case_file_id text,
    parent_incident_id text,
    report_type text DEFAULT 'Original'::text NOT NULL,
    review_feedback text,
    reviewed_by text,
    reviewed_at text,
    customer_id text,
    client_id text,
    site_id text,
    CONSTRAINT incidents_organization_check CHECK ((((client_id IS NULL) OR (customer_id IS NOT NULL)) AND ((site_id IS NULL) OR ((customer_id IS NOT NULL) AND (client_id IS NOT NULL)))))
);


--
-- Name: notification_outbox; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notification_outbox (
    id text NOT NULL,
    customer_id text NOT NULL,
    notification_type text NOT NULL,
    reference_id text NOT NULL,
    recipient_user_id text NOT NULL,
    recipient_email text NOT NULL,
    payload jsonb NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    attempts integer DEFAULT 0 NOT NULL,
    next_attempt_at timestamp with time zone DEFAULT now() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    sent_at timestamp with time zone,
    last_error text,
    CONSTRAINT notification_attempts_check CHECK ((attempts >= 0)),
    CONSTRAINT notification_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'processing'::text, 'sent'::text, 'failed'::text])))
);


--
-- Name: payroll_contract_pay_rates; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payroll_contract_pay_rates (
    id text NOT NULL,
    contract_id text NOT NULL,
    employee_id text NOT NULL,
    pay_rate numeric(12,2) NOT NULL,
    effective_from date NOT NULL,
    effective_to date,
    CONSTRAINT payroll_contract_pay_rates_check CHECK (((effective_to IS NULL) OR (effective_to >= effective_from))),
    CONSTRAINT payroll_contract_pay_rates_pay_rate_check CHECK ((pay_rate >= (0)::numeric))
);


--
-- Name: payroll_export_profiles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payroll_export_profiles (
    id text NOT NULL,
    customer_id text NOT NULL,
    name text NOT NULL,
    kind text NOT NULL,
    destination text DEFAULT 'standalone'::text NOT NULL,
    columns jsonb NOT NULL,
    delimiter text DEFAULT ','::text NOT NULL,
    include_header boolean DEFAULT true NOT NULL,
    date_format text DEFAULT 'iso'::text NOT NULL,
    created_by text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT payroll_export_profiles_date_format_check CHECK ((date_format = ANY (ARRAY['iso'::text, 'us'::text]))),
    CONSTRAINT payroll_export_profiles_kind_check CHECK ((kind = ANY (ARRAY['payroll'::text, 'billing'::text])))
);


--
-- Name: payroll_work_entries; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payroll_work_entries (
    id text NOT NULL,
    customer_id text NOT NULL,
    contract_id text NOT NULL,
    employee_id text NOT NULL,
    work_date date NOT NULL,
    classification text NOT NULL,
    actual_hours numeric(8,2) NOT NULL,
    billable_hours numeric(8,2) NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    notes text DEFAULT ''::text NOT NULL,
    created_by text NOT NULL,
    approved_by text,
    approved_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT payroll_work_entries_actual_hours_check CHECK (((actual_hours >= (0)::numeric) AND (actual_hours <= (24)::numeric))),
    CONSTRAINT payroll_work_entries_billable_hours_check CHECK (((billable_hours >= (0)::numeric) AND (billable_hours <= (24)::numeric))),
    CONSTRAINT payroll_work_entries_classification_check CHECK ((classification = ANY (ARRAY['officer'::text, 'supervisor'::text, 'manager'::text]))),
    CONSTRAINT payroll_work_entries_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'approved'::text])))
);


--
-- Name: pending_user_invitations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pending_user_invitations (
    id text NOT NULL,
    email text NOT NULL,
    display_name text NOT NULL,
    requested_role text NOT NULL,
    invited_by text NOT NULL,
    created_at text NOT NULL,
    updated_at text NOT NULL
);


--
-- Name: personnel_administrative_reports; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.personnel_administrative_reports (
    id text NOT NULL,
    customer_id text NOT NULL,
    subject_user_id text,
    author_id text NOT NULL,
    title text NOT NULL,
    narrative text NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    reviewer_id text,
    review_note text,
    reviewed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    incident_date date,
    report_reason text DEFAULT 'administrative'::text NOT NULL,
    other_reason text DEFAULT ''::text NOT NULL,
    incident_location text DEFAULT ''::text NOT NULL,
    involved_person text DEFAULT ''::text NOT NULL,
    witnesses text DEFAULT ''::text NOT NULL,
    actions_taken text DEFAULT ''::text NOT NULL,
    incident_id text,
    CONSTRAINT personnel_administrative_reports_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'pending_manager'::text, 'approved'::text, 'rejected'::text])))
);


--
-- Name: personnel_application_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.personnel_application_events (
    id text NOT NULL,
    customer_id text NOT NULL,
    application_id text NOT NULL,
    actor_id text,
    action text NOT NULL,
    from_stage text,
    to_stage text,
    note text DEFAULT ''::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: personnel_candidates; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.personnel_candidates (
    id text NOT NULL,
    customer_id text NOT NULL,
    user_id text NOT NULL,
    full_name text NOT NULL,
    email text NOT NULL,
    stage text DEFAULT 'onboarding'::text NOT NULL,
    created_by text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    job_title text
);


--
-- Name: personnel_interviews; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.personnel_interviews (
    id text NOT NULL,
    customer_id text NOT NULL,
    application_id text NOT NULL,
    scheduled_at timestamp with time zone NOT NULL,
    interviewer text NOT NULL,
    notes text DEFAULT ''::text NOT NULL,
    created_by text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: personnel_job_applications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.personnel_job_applications (
    id text NOT NULL,
    customer_id text NOT NULL,
    posting_id text NOT NULL,
    candidate_id text NOT NULL,
    stage text DEFAULT 'application_received'::text NOT NULL,
    disposition text DEFAULT 'active'::text NOT NULL,
    cover_note text DEFAULT ''::text NOT NULL,
    internal_reason text DEFAULT ''::text NOT NULL,
    follow_up_on date,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    application_data jsonb,
    CONSTRAINT personnel_job_applications_disposition_check CHECK ((disposition = ANY (ARRAY['active'::text, 'deferred'::text, 'rejected'::text, 'hired'::text])))
);


--
-- Name: personnel_job_posting_templates; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.personnel_job_posting_templates (
    id text NOT NULL,
    customer_id text NOT NULL,
    name text NOT NULL,
    description text DEFAULT ''::text NOT NULL,
    qualifications text DEFAULT ''::text NOT NULL,
    location text DEFAULT ''::text NOT NULL,
    employment_type text DEFAULT ''::text NOT NULL,
    compensation text DEFAULT ''::text NOT NULL,
    onboarding_job_title text DEFAULT ''::text NOT NULL,
    posting_duration_days integer DEFAULT 30 NOT NULL,
    created_by text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    archived_at timestamp with time zone,
    CONSTRAINT personnel_job_posting_templates_posting_duration_days_check CHECK (((posting_duration_days >= 1) AND (posting_duration_days <= 365)))
);


--
-- Name: personnel_job_postings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.personnel_job_postings (
    id text NOT NULL,
    customer_id text NOT NULL,
    slug text NOT NULL,
    title text NOT NULL,
    description text DEFAULT ''::text NOT NULL,
    qualifications text DEFAULT ''::text NOT NULL,
    location text DEFAULT ''::text NOT NULL,
    employment_type text DEFAULT ''::text NOT NULL,
    compensation text DEFAULT ''::text NOT NULL,
    onboarding_job_title text DEFAULT ''::text NOT NULL,
    status text DEFAULT 'draft'::text NOT NULL,
    created_by text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    posting_duration_days integer DEFAULT 30 NOT NULL,
    expires_at timestamp with time zone,
    CONSTRAINT personnel_job_postings_status_check CHECK ((status = ANY (ARRAY['draft'::text, 'published'::text, 'closed'::text, 'archived'::text])))
);


--
-- Name: personnel_onboarding_steps; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.personnel_onboarding_steps (
    id text NOT NULL,
    customer_id text NOT NULL,
    candidate_id text NOT NULL,
    title text NOT NULL,
    completed_at timestamp with time zone,
    completed_by text,
    notes text DEFAULT ''::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    requirement_kind text DEFAULT 'other'::text NOT NULL,
    required boolean DEFAULT true NOT NULL,
    source_template_id text
);


--
-- Name: personnel_onboarding_template_requirements; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.personnel_onboarding_template_requirements (
    id text NOT NULL,
    template_id text NOT NULL,
    title text NOT NULL,
    kind text NOT NULL,
    required boolean DEFAULT true NOT NULL,
    "position" integer DEFAULT 0 NOT NULL,
    CONSTRAINT personnel_onboarding_template_requirements_kind_check CHECK ((kind = ANY (ARRAY['physical'::text, 'document'::text, 'certification'::text, 'background_check'::text, 'training'::text, 'other'::text])))
);


--
-- Name: personnel_onboarding_templates; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.personnel_onboarding_templates (
    id text NOT NULL,
    customer_id text NOT NULL,
    name text NOT NULL,
    job_title text,
    active boolean DEFAULT true NOT NULL,
    created_by text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: personnel_time_off_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.personnel_time_off_requests (
    id text NOT NULL,
    customer_id text NOT NULL,
    user_id text NOT NULL,
    start_date date NOT NULL,
    end_date date NOT NULL,
    reason text DEFAULT ''::text NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    reviewer_id text,
    review_note text,
    reviewed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT personnel_time_off_requests_check CHECK ((end_date >= start_date)),
    CONSTRAINT personnel_time_off_requests_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'approved'::text, 'rejected'::text])))
);


--
-- Name: personnel_training_assignments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.personnel_training_assignments (
    id text NOT NULL,
    customer_id text NOT NULL,
    class_id text NOT NULL,
    user_id text NOT NULL,
    status text DEFAULT 'assigned'::text NOT NULL,
    completed_at timestamp with time zone,
    verified_by text,
    assigned_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT personnel_training_assignments_status_check CHECK ((status = ANY (ARRAY['assigned'::text, 'completed'::text])))
);


--
-- Name: personnel_training_classes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.personnel_training_classes (
    id text NOT NULL,
    customer_id text NOT NULL,
    title text NOT NULL,
    description text DEFAULT ''::text NOT NULL,
    prerequisites text DEFAULT ''::text NOT NULL,
    content text DEFAULT ''::text NOT NULL,
    recurrence_days integer,
    expiration_days integer,
    passing_score integer,
    created_by text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT personnel_training_classes_expiration_days_check CHECK (((expiration_days IS NULL) OR (expiration_days > 0))),
    CONSTRAINT personnel_training_classes_passing_score_check CHECK (((passing_score IS NULL) OR ((passing_score >= 0) AND (passing_score <= 100)))),
    CONSTRAINT personnel_training_classes_recurrence_days_check CHECK (((recurrence_days IS NULL) OR (recurrence_days > 0)))
);


--
-- Name: personnel_workflow_audit; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.personnel_workflow_audit (
    id text NOT NULL,
    customer_id text NOT NULL,
    actor_id text NOT NULL,
    record_type text NOT NULL,
    record_id text NOT NULL,
    action text NOT NULL,
    note text DEFAULT ''::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: property_log; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.property_log (
    id text NOT NULL,
    customer_id text NOT NULL,
    user_id text NOT NULL,
    item_number text NOT NULL,
    description text NOT NULL,
    location text NOT NULL,
    status text DEFAULT 'In custody'::text NOT NULL,
    created_at text NOT NULL
);


--
-- Name: pto_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pto_requests (
    id text NOT NULL,
    user_id text NOT NULL,
    pto_type text NOT NULL,
    start_date text NOT NULL,
    end_date text NOT NULL,
    notes text,
    status text DEFAULT 'Pending'::text NOT NULL,
    reviewed_by text,
    reviewed_at text,
    review_notes text,
    created_at text NOT NULL,
    updated_at text NOT NULL,
    customer_id text,
    client_id text,
    site_id text,
    CONSTRAINT pto_requests_organization_check CHECK ((((client_id IS NULL) OR (customer_id IS NOT NULL)) AND ((site_id IS NULL) OR ((customer_id IS NOT NULL) AND (client_id IS NOT NULL)))))
);


--
-- Name: schedule_entries; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.schedule_entries (
    id text NOT NULL,
    user_id text NOT NULL,
    shift_date text NOT NULL,
    start_time text NOT NULL,
    end_time text NOT NULL,
    title text NOT NULL,
    notes text,
    created_at text NOT NULL,
    updated_at text NOT NULL,
    customer_id text,
    client_id text,
    site_id text,
    CONSTRAINT schedule_entries_organization_check CHECK ((((client_id IS NULL) OR (customer_id IS NOT NULL)) AND ((site_id IS NULL) OR ((customer_id IS NOT NULL) AND (client_id IS NOT NULL)))))
);


--
-- Name: session; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.session (
    id text NOT NULL,
    "expiresAt" timestamp without time zone NOT NULL,
    token text NOT NULL,
    "createdAt" timestamp without time zone NOT NULL,
    "updatedAt" timestamp without time zone NOT NULL,
    "ipAddress" text,
    "userAgent" text,
    "userId" text NOT NULL
);


--
-- Name: sites; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sites (
    id text NOT NULL,
    customer_id text NOT NULL,
    client_id text NOT NULL,
    site_code text NOT NULL,
    name text NOT NULL,
    address_line1 text,
    address_line2 text,
    city text,
    state text,
    postal_code text,
    status text DEFAULT 'active'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: user; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."user" (
    id text NOT NULL,
    name text NOT NULL,
    email text NOT NULL,
    "emailVerified" boolean DEFAULT false NOT NULL,
    image text,
    "createdAt" timestamp without time zone NOT NULL,
    "updatedAt" timestamp without time zone NOT NULL
);


--
-- Name: user_client_assignments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_client_assignments (
    id text NOT NULL,
    user_id text NOT NULL,
    customer_id text NOT NULL,
    client_id text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: user_customer_assignments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_customer_assignments (
    id text NOT NULL,
    user_id text NOT NULL,
    customer_id text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: user_site_assignments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_site_assignments (
    id text NOT NULL,
    user_id text NOT NULL,
    customer_id text NOT NULL,
    client_id text NOT NULL,
    site_id text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id text NOT NULL,
    email text NOT NULL,
    email_verified integer DEFAULT 0,
    password_hash text,
    display_name text,
    avatar_url text,
    phone text,
    phone_verified integer DEFAULT 0,
    role text,
    metadata text,
    created_at text NOT NULL,
    updated_at text NOT NULL,
    last_sign_in text NOT NULL,
    is_archived integer DEFAULT 0 NOT NULL,
    archived_at text,
    archived_by text
);


--
-- Name: verification; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.verification (
    id text NOT NULL,
    identifier text NOT NULL,
    value text NOT NULL,
    "expiresAt" timestamp without time zone NOT NULL,
    "createdAt" timestamp without time zone NOT NULL,
    "updatedAt" timestamp without time zone NOT NULL
);


--
-- Name: account account_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.account
    ADD CONSTRAINT account_pkey PRIMARY KEY (id);


--
-- Name: app_roles app_roles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.app_roles
    ADD CONSTRAINT app_roles_pkey PRIMARY KEY (id);


--
-- Name: app_roles app_roles_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.app_roles
    ADD CONSTRAINT app_roles_user_id_key UNIQUE (user_id);


--
-- Name: attendance_logs attendance_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_logs
    ADD CONSTRAINT attendance_logs_pkey PRIMARY KEY (id);


--
-- Name: billing_contract_rates billing_contract_rates_contract_id_classification_effective_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.billing_contract_rates
    ADD CONSTRAINT billing_contract_rates_contract_id_classification_effective_key UNIQUE (contract_id, classification, effective_from);


--
-- Name: billing_contract_rates billing_contract_rates_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.billing_contract_rates
    ADD CONSTRAINT billing_contract_rates_pkey PRIMARY KEY (id);


--
-- Name: billing_contracts billing_contracts_customer_id_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.billing_contracts
    ADD CONSTRAINT billing_contracts_customer_id_name_key UNIQUE (customer_id, name);


--
-- Name: billing_contracts billing_contracts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.billing_contracts
    ADD CONSTRAINT billing_contracts_pkey PRIMARY KEY (id);


--
-- Name: case_file_notes case_file_notes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.case_file_notes
    ADD CONSTRAINT case_file_notes_pkey PRIMARY KEY (id);


--
-- Name: case_files case_files_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.case_files
    ADD CONSTRAINT case_files_pkey PRIMARY KEY (id);


--
-- Name: clients clients_customer_id_client_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.clients
    ADD CONSTRAINT clients_customer_id_client_code_key UNIQUE (customer_id, client_code);


--
-- Name: clients clients_customer_id_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.clients
    ADD CONSTRAINT clients_customer_id_id_key UNIQUE (customer_id, id);


--
-- Name: clients clients_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.clients
    ADD CONSTRAINT clients_pkey PRIMARY KEY (id);


--
-- Name: custody_events custody_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.custody_events
    ADD CONSTRAINT custody_events_pkey PRIMARY KEY (id);


--
-- Name: customer_report_sequences customer_report_sequences_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_report_sequences
    ADD CONSTRAINT customer_report_sequences_pkey PRIMARY KEY (customer_id, report_year);


--
-- Name: customer_settings customer_settings_customer_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_settings
    ADD CONSTRAINT customer_settings_customer_code_key UNIQUE (customer_code);


--
-- Name: customer_settings customer_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_settings
    ADD CONSTRAINT customer_settings_pkey PRIMARY KEY (id);


--
-- Name: customer_settings customer_settings_website_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_settings
    ADD CONSTRAINT customer_settings_website_slug_key UNIQUE (website_slug);


--
-- Name: equipment equipment_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.equipment
    ADD CONSTRAINT equipment_pkey PRIMARY KEY (id);


--
-- Name: equipment_transactions equipment_transactions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.equipment_transactions
    ADD CONSTRAINT equipment_transactions_pkey PRIMARY KEY (id);


--
-- Name: evidence evidence_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.evidence
    ADD CONSTRAINT evidence_pkey PRIMARY KEY (id);


--
-- Name: incidents incidents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.incidents
    ADD CONSTRAINT incidents_pkey PRIMARY KEY (id);


--
-- Name: notification_outbox notification_outbox_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notification_outbox
    ADD CONSTRAINT notification_outbox_pkey PRIMARY KEY (id);


--
-- Name: payroll_contract_pay_rates payroll_contract_pay_rates_contract_id_employee_id_effectiv_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_contract_pay_rates
    ADD CONSTRAINT payroll_contract_pay_rates_contract_id_employee_id_effectiv_key UNIQUE (contract_id, employee_id, effective_from);


--
-- Name: payroll_contract_pay_rates payroll_contract_pay_rates_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_contract_pay_rates
    ADD CONSTRAINT payroll_contract_pay_rates_pkey PRIMARY KEY (id);


--
-- Name: payroll_export_profiles payroll_export_profiles_customer_id_name_kind_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_export_profiles
    ADD CONSTRAINT payroll_export_profiles_customer_id_name_kind_key UNIQUE (customer_id, name, kind);


--
-- Name: payroll_export_profiles payroll_export_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_export_profiles
    ADD CONSTRAINT payroll_export_profiles_pkey PRIMARY KEY (id);


--
-- Name: payroll_work_entries payroll_work_entries_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_work_entries
    ADD CONSTRAINT payroll_work_entries_pkey PRIMARY KEY (id);


--
-- Name: pending_user_invitations pending_user_invitations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pending_user_invitations
    ADD CONSTRAINT pending_user_invitations_pkey PRIMARY KEY (id);


--
-- Name: personnel_administrative_reports personnel_administrative_reports_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_administrative_reports
    ADD CONSTRAINT personnel_administrative_reports_pkey PRIMARY KEY (id);


--
-- Name: personnel_application_events personnel_application_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_application_events
    ADD CONSTRAINT personnel_application_events_pkey PRIMARY KEY (id);


--
-- Name: personnel_candidates personnel_candidates_customer_id_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_candidates
    ADD CONSTRAINT personnel_candidates_customer_id_user_id_key UNIQUE (customer_id, user_id);


--
-- Name: personnel_candidates personnel_candidates_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_candidates
    ADD CONSTRAINT personnel_candidates_pkey PRIMARY KEY (id);


--
-- Name: personnel_interviews personnel_interviews_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_interviews
    ADD CONSTRAINT personnel_interviews_pkey PRIMARY KEY (id);


--
-- Name: personnel_job_applications personnel_job_applications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_job_applications
    ADD CONSTRAINT personnel_job_applications_pkey PRIMARY KEY (id);


--
-- Name: personnel_job_applications personnel_job_applications_posting_id_candidate_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_job_applications
    ADD CONSTRAINT personnel_job_applications_posting_id_candidate_id_key UNIQUE (posting_id, candidate_id);


--
-- Name: personnel_job_posting_templates personnel_job_posting_templates_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_job_posting_templates
    ADD CONSTRAINT personnel_job_posting_templates_pkey PRIMARY KEY (id);


--
-- Name: personnel_job_postings personnel_job_postings_customer_id_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_job_postings
    ADD CONSTRAINT personnel_job_postings_customer_id_slug_key UNIQUE (customer_id, slug);


--
-- Name: personnel_job_postings personnel_job_postings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_job_postings
    ADD CONSTRAINT personnel_job_postings_pkey PRIMARY KEY (id);


--
-- Name: personnel_onboarding_steps personnel_onboarding_steps_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_onboarding_steps
    ADD CONSTRAINT personnel_onboarding_steps_pkey PRIMARY KEY (id);


--
-- Name: personnel_onboarding_template_requirements personnel_onboarding_template_requirements_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_onboarding_template_requirements
    ADD CONSTRAINT personnel_onboarding_template_requirements_pkey PRIMARY KEY (id);


--
-- Name: personnel_onboarding_templates personnel_onboarding_templates_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_onboarding_templates
    ADD CONSTRAINT personnel_onboarding_templates_pkey PRIMARY KEY (id);


--
-- Name: personnel_time_off_requests personnel_time_off_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_time_off_requests
    ADD CONSTRAINT personnel_time_off_requests_pkey PRIMARY KEY (id);


--
-- Name: personnel_training_assignments personnel_training_assignments_customer_id_class_id_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_training_assignments
    ADD CONSTRAINT personnel_training_assignments_customer_id_class_id_user_id_key UNIQUE (customer_id, class_id, user_id);


--
-- Name: personnel_training_assignments personnel_training_assignments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_training_assignments
    ADD CONSTRAINT personnel_training_assignments_pkey PRIMARY KEY (id);


--
-- Name: personnel_training_classes personnel_training_classes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_training_classes
    ADD CONSTRAINT personnel_training_classes_pkey PRIMARY KEY (id);


--
-- Name: personnel_workflow_audit personnel_workflow_audit_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_workflow_audit
    ADD CONSTRAINT personnel_workflow_audit_pkey PRIMARY KEY (id);


--
-- Name: property_log property_log_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.property_log
    ADD CONSTRAINT property_log_pkey PRIMARY KEY (id);


--
-- Name: pto_requests pto_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pto_requests
    ADD CONSTRAINT pto_requests_pkey PRIMARY KEY (id);


--
-- Name: schedule_entries schedule_entries_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.schedule_entries
    ADD CONSTRAINT schedule_entries_pkey PRIMARY KEY (id);


--
-- Name: session session_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.session
    ADD CONSTRAINT session_pkey PRIMARY KEY (id);


--
-- Name: session session_token_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.session
    ADD CONSTRAINT session_token_key UNIQUE (token);


--
-- Name: sites sites_customer_id_client_id_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sites
    ADD CONSTRAINT sites_customer_id_client_id_id_key UNIQUE (customer_id, client_id, id);


--
-- Name: sites sites_customer_id_site_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sites
    ADD CONSTRAINT sites_customer_id_site_code_key UNIQUE (customer_id, site_code);


--
-- Name: sites sites_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sites
    ADD CONSTRAINT sites_pkey PRIMARY KEY (id);


--
-- Name: user_client_assignments user_client_assignments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_client_assignments
    ADD CONSTRAINT user_client_assignments_pkey PRIMARY KEY (id);


--
-- Name: user_client_assignments user_client_assignments_user_id_client_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_client_assignments
    ADD CONSTRAINT user_client_assignments_user_id_client_id_key UNIQUE (user_id, client_id);


--
-- Name: user_customer_assignments user_customer_assignments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_customer_assignments
    ADD CONSTRAINT user_customer_assignments_pkey PRIMARY KEY (id);


--
-- Name: user_customer_assignments user_customer_assignments_user_id_customer_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_customer_assignments
    ADD CONSTRAINT user_customer_assignments_user_id_customer_id_key UNIQUE (user_id, customer_id);


--
-- Name: user user_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."user"
    ADD CONSTRAINT user_email_key UNIQUE (email);


--
-- Name: user user_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."user"
    ADD CONSTRAINT user_pkey PRIMARY KEY (id);


--
-- Name: user_site_assignments user_site_assignments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_site_assignments
    ADD CONSTRAINT user_site_assignments_pkey PRIMARY KEY (id);


--
-- Name: user_site_assignments user_site_assignments_user_id_site_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_site_assignments
    ADD CONSTRAINT user_site_assignments_user_id_site_id_key UNIQUE (user_id, site_id);


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: verification verification_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.verification
    ADD CONSTRAINT verification_pkey PRIMARY KEY (id);


--
-- Name: account_user_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX account_user_id_idx ON public.account USING btree ("userId");


--
-- Name: idx_app_roles_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_app_roles_user_id ON public.app_roles USING btree (user_id);


--
-- Name: idx_attendance_logs_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_attendance_logs_user_id ON public.attendance_logs USING btree (user_id);


--
-- Name: idx_candidates_customer; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_candidates_customer ON public.personnel_candidates USING btree (customer_id);


--
-- Name: idx_case_file_notes_scope; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_case_file_notes_scope ON public.case_file_notes USING btree (customer_id, case_file_id, created_at);


--
-- Name: idx_clients_customer; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_clients_customer ON public.clients USING btree (customer_id);


--
-- Name: idx_custody_events_evidence_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_custody_events_evidence_id ON public.custody_events USING btree (evidence_id);


--
-- Name: idx_equipment_transactions_customer; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_equipment_transactions_customer ON public.equipment_transactions USING btree (customer_id, equipment_id, created_at);


--
-- Name: idx_evidence_incident_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_evidence_incident_id ON public.evidence USING btree (incident_id);


--
-- Name: idx_incidents_report_number; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_incidents_report_number ON public.incidents USING btree (report_number);


--
-- Name: idx_incidents_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_incidents_user_id ON public.incidents USING btree (user_id);


--
-- Name: idx_job_applications_customer; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_job_applications_customer ON public.personnel_job_applications USING btree (customer_id, disposition, stage);


--
-- Name: idx_job_postings_public; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_job_postings_public ON public.personnel_job_postings USING btree (customer_id, status, slug);


--
-- Name: idx_job_templates_customer; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_job_templates_customer ON public.personnel_job_posting_templates USING btree (customer_id, archived_at);


--
-- Name: idx_notification_outbox_pending; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notification_outbox_pending ON public.notification_outbox USING btree (next_attempt_at, created_at) WHERE (status = ANY (ARRAY['pending'::text, 'failed'::text]));


--
-- Name: idx_notification_outbox_recipient; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notification_outbox_recipient ON public.notification_outbox USING btree (recipient_user_id);


--
-- Name: idx_notification_outbox_reference; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notification_outbox_reference ON public.notification_outbox USING btree (notification_type, reference_id);


--
-- Name: idx_onboarding_templates_customer; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_onboarding_templates_customer ON public.personnel_onboarding_templates USING btree (customer_id, active);


--
-- Name: idx_payroll_work_period; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_payroll_work_period ON public.payroll_work_entries USING btree (customer_id, work_date, status);


--
-- Name: idx_personnel_admin_incident; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_personnel_admin_incident ON public.personnel_administrative_reports USING btree (customer_id, incident_id);


--
-- Name: idx_personnel_interviews_customer_date; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_personnel_interviews_customer_date ON public.personnel_interviews USING btree (customer_id, scheduled_at);


--
-- Name: idx_personnel_reports_customer; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_personnel_reports_customer ON public.personnel_administrative_reports USING btree (customer_id);


--
-- Name: idx_property_log_customer; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_property_log_customer ON public.property_log USING btree (customer_id);


--
-- Name: idx_pto_requests_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_pto_requests_user_id ON public.pto_requests USING btree (user_id);


--
-- Name: idx_schedule_entries_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_schedule_entries_user_id ON public.schedule_entries USING btree (user_id);


--
-- Name: idx_sites_client; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_sites_client ON public.sites USING btree (client_id);


--
-- Name: idx_timeoff_customer; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_timeoff_customer ON public.personnel_time_off_requests USING btree (customer_id);


--
-- Name: idx_training_assignments_customer; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_training_assignments_customer ON public.personnel_training_assignments USING btree (customer_id, user_id);


--
-- Name: idx_training_customer; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_training_customer ON public.personnel_training_classes USING btree (customer_id);


--
-- Name: idx_user_client_assignments_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_user_client_assignments_user ON public.user_client_assignments USING btree (user_id);


--
-- Name: idx_user_customer_assignments_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_user_customer_assignments_user ON public.user_customer_assignments USING btree (user_id);


--
-- Name: idx_user_site_assignments_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_user_site_assignments_user ON public.user_site_assignments USING btree (user_id);


--
-- Name: idx_users_is_archived; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_users_is_archived ON public.users USING btree (is_archived);


--
-- Name: session_user_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX session_user_id_idx ON public.session USING btree ("userId");


--
-- Name: uq_active_onboarding_job; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_active_onboarding_job ON public.personnel_onboarding_templates USING btree (customer_id, lower(job_title)) WHERE (active AND (job_title IS NOT NULL));


--
-- Name: uq_active_onboarding_master; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_active_onboarding_master ON public.personnel_onboarding_templates USING btree (customer_id) WHERE (active AND (job_title IS NULL));


--
-- Name: uq_incidents_customer_report_number; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_incidents_customer_report_number ON public.incidents USING btree (customer_id, report_number);


--
-- Name: account account_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.account
    ADD CONSTRAINT "account_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."user"(id) ON DELETE CASCADE;


--
-- Name: attendance_logs attendance_logs_client_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_logs
    ADD CONSTRAINT attendance_logs_client_fk FOREIGN KEY (customer_id, client_id) REFERENCES public.clients(customer_id, id);


--
-- Name: attendance_logs attendance_logs_customer_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_logs
    ADD CONSTRAINT attendance_logs_customer_fk FOREIGN KEY (customer_id) REFERENCES public.customer_settings(id);


--
-- Name: attendance_logs attendance_logs_site_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.attendance_logs
    ADD CONSTRAINT attendance_logs_site_fk FOREIGN KEY (customer_id, client_id, site_id) REFERENCES public.sites(customer_id, client_id, id);


--
-- Name: billing_contract_rates billing_contract_rates_contract_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.billing_contract_rates
    ADD CONSTRAINT billing_contract_rates_contract_id_fkey FOREIGN KEY (contract_id) REFERENCES public.billing_contracts(id);


--
-- Name: billing_contracts billing_contracts_customer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.billing_contracts
    ADD CONSTRAINT billing_contracts_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customer_settings(id);


--
-- Name: case_file_notes case_file_notes_case_file_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.case_file_notes
    ADD CONSTRAINT case_file_notes_case_file_id_fkey FOREIGN KEY (case_file_id) REFERENCES public.case_files(id);


--
-- Name: case_files case_files_client_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.case_files
    ADD CONSTRAINT case_files_client_fk FOREIGN KEY (customer_id, client_id) REFERENCES public.clients(customer_id, id);


--
-- Name: case_files case_files_customer_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.case_files
    ADD CONSTRAINT case_files_customer_fk FOREIGN KEY (customer_id) REFERENCES public.customer_settings(id);


--
-- Name: case_files case_files_site_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.case_files
    ADD CONSTRAINT case_files_site_fk FOREIGN KEY (customer_id, client_id, site_id) REFERENCES public.sites(customer_id, client_id, id);


--
-- Name: clients clients_customer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.clients
    ADD CONSTRAINT clients_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customer_settings(id);


--
-- Name: customer_report_sequences customer_report_sequences_customer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_report_sequences
    ADD CONSTRAINT customer_report_sequences_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customer_settings(id);


--
-- Name: equipment equipment_client_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.equipment
    ADD CONSTRAINT equipment_client_fk FOREIGN KEY (customer_id, client_id) REFERENCES public.clients(customer_id, id);


--
-- Name: equipment equipment_customer_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.equipment
    ADD CONSTRAINT equipment_customer_fk FOREIGN KEY (customer_id) REFERENCES public.customer_settings(id);


--
-- Name: equipment equipment_site_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.equipment
    ADD CONSTRAINT equipment_site_fk FOREIGN KEY (customer_id, client_id, site_id) REFERENCES public.sites(customer_id, client_id, id);


--
-- Name: equipment_transactions equipment_transactions_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.equipment_transactions
    ADD CONSTRAINT equipment_transactions_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES public.users(id);


--
-- Name: equipment_transactions equipment_transactions_customer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.equipment_transactions
    ADD CONSTRAINT equipment_transactions_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customer_settings(id);


--
-- Name: equipment_transactions equipment_transactions_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.equipment_transactions
    ADD CONSTRAINT equipment_transactions_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.users(id);


--
-- Name: equipment_transactions equipment_transactions_equipment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.equipment_transactions
    ADD CONSTRAINT equipment_transactions_equipment_id_fkey FOREIGN KEY (equipment_id) REFERENCES public.equipment(id);


--
-- Name: evidence evidence_client_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.evidence
    ADD CONSTRAINT evidence_client_fk FOREIGN KEY (customer_id, client_id) REFERENCES public.clients(customer_id, id);


--
-- Name: evidence evidence_customer_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.evidence
    ADD CONSTRAINT evidence_customer_fk FOREIGN KEY (customer_id) REFERENCES public.customer_settings(id);


--
-- Name: evidence evidence_site_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.evidence
    ADD CONSTRAINT evidence_site_fk FOREIGN KEY (customer_id, client_id, site_id) REFERENCES public.sites(customer_id, client_id, id);


--
-- Name: incidents incidents_client_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.incidents
    ADD CONSTRAINT incidents_client_fk FOREIGN KEY (customer_id, client_id) REFERENCES public.clients(customer_id, id);


--
-- Name: incidents incidents_customer_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.incidents
    ADD CONSTRAINT incidents_customer_fk FOREIGN KEY (customer_id) REFERENCES public.customer_settings(id);


--
-- Name: incidents incidents_site_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.incidents
    ADD CONSTRAINT incidents_site_fk FOREIGN KEY (customer_id, client_id, site_id) REFERENCES public.sites(customer_id, client_id, id);


--
-- Name: notification_outbox notification_customer_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notification_outbox
    ADD CONSTRAINT notification_customer_fk FOREIGN KEY (customer_id) REFERENCES public.customer_settings(id);


--
-- Name: payroll_contract_pay_rates payroll_contract_pay_rates_contract_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_contract_pay_rates
    ADD CONSTRAINT payroll_contract_pay_rates_contract_id_fkey FOREIGN KEY (contract_id) REFERENCES public.billing_contracts(id);


--
-- Name: payroll_contract_pay_rates payroll_contract_pay_rates_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_contract_pay_rates
    ADD CONSTRAINT payroll_contract_pay_rates_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.users(id);


--
-- Name: payroll_export_profiles payroll_export_profiles_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_export_profiles
    ADD CONSTRAINT payroll_export_profiles_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: payroll_export_profiles payroll_export_profiles_customer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_export_profiles
    ADD CONSTRAINT payroll_export_profiles_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customer_settings(id);


--
-- Name: payroll_work_entries payroll_work_entries_approved_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_work_entries
    ADD CONSTRAINT payroll_work_entries_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES public.users(id);


--
-- Name: payroll_work_entries payroll_work_entries_contract_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_work_entries
    ADD CONSTRAINT payroll_work_entries_contract_id_fkey FOREIGN KEY (contract_id) REFERENCES public.billing_contracts(id);


--
-- Name: payroll_work_entries payroll_work_entries_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_work_entries
    ADD CONSTRAINT payroll_work_entries_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: payroll_work_entries payroll_work_entries_customer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_work_entries
    ADD CONSTRAINT payroll_work_entries_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customer_settings(id);


--
-- Name: payroll_work_entries payroll_work_entries_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payroll_work_entries
    ADD CONSTRAINT payroll_work_entries_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.users(id);


--
-- Name: personnel_administrative_reports personnel_administrative_reports_author_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_administrative_reports
    ADD CONSTRAINT personnel_administrative_reports_author_id_fkey FOREIGN KEY (author_id) REFERENCES public.users(id);


--
-- Name: personnel_administrative_reports personnel_administrative_reports_customer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_administrative_reports
    ADD CONSTRAINT personnel_administrative_reports_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customer_settings(id);


--
-- Name: personnel_administrative_reports personnel_administrative_reports_reviewer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_administrative_reports
    ADD CONSTRAINT personnel_administrative_reports_reviewer_id_fkey FOREIGN KEY (reviewer_id) REFERENCES public.users(id);


--
-- Name: personnel_administrative_reports personnel_administrative_reports_subject_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_administrative_reports
    ADD CONSTRAINT personnel_administrative_reports_subject_user_id_fkey FOREIGN KEY (subject_user_id) REFERENCES public.users(id);


--
-- Name: personnel_application_events personnel_application_events_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_application_events
    ADD CONSTRAINT personnel_application_events_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES public.users(id);


--
-- Name: personnel_application_events personnel_application_events_application_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_application_events
    ADD CONSTRAINT personnel_application_events_application_id_fkey FOREIGN KEY (application_id) REFERENCES public.personnel_job_applications(id);


--
-- Name: personnel_application_events personnel_application_events_customer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_application_events
    ADD CONSTRAINT personnel_application_events_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customer_settings(id);


--
-- Name: personnel_candidates personnel_candidates_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_candidates
    ADD CONSTRAINT personnel_candidates_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: personnel_candidates personnel_candidates_customer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_candidates
    ADD CONSTRAINT personnel_candidates_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customer_settings(id);


--
-- Name: personnel_candidates personnel_candidates_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_candidates
    ADD CONSTRAINT personnel_candidates_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: personnel_interviews personnel_interviews_application_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_interviews
    ADD CONSTRAINT personnel_interviews_application_id_fkey FOREIGN KEY (application_id) REFERENCES public.personnel_job_applications(id);


--
-- Name: personnel_interviews personnel_interviews_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_interviews
    ADD CONSTRAINT personnel_interviews_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: personnel_interviews personnel_interviews_customer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_interviews
    ADD CONSTRAINT personnel_interviews_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customer_settings(id);


--
-- Name: personnel_job_applications personnel_job_applications_candidate_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_job_applications
    ADD CONSTRAINT personnel_job_applications_candidate_id_fkey FOREIGN KEY (candidate_id) REFERENCES public.personnel_candidates(id);


--
-- Name: personnel_job_applications personnel_job_applications_customer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_job_applications
    ADD CONSTRAINT personnel_job_applications_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customer_settings(id);


--
-- Name: personnel_job_applications personnel_job_applications_posting_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_job_applications
    ADD CONSTRAINT personnel_job_applications_posting_id_fkey FOREIGN KEY (posting_id) REFERENCES public.personnel_job_postings(id);


--
-- Name: personnel_job_posting_templates personnel_job_posting_templates_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_job_posting_templates
    ADD CONSTRAINT personnel_job_posting_templates_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: personnel_job_posting_templates personnel_job_posting_templates_customer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_job_posting_templates
    ADD CONSTRAINT personnel_job_posting_templates_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customer_settings(id);


--
-- Name: personnel_job_postings personnel_job_postings_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_job_postings
    ADD CONSTRAINT personnel_job_postings_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: personnel_job_postings personnel_job_postings_customer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_job_postings
    ADD CONSTRAINT personnel_job_postings_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customer_settings(id);


--
-- Name: personnel_onboarding_steps personnel_onboarding_steps_candidate_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_onboarding_steps
    ADD CONSTRAINT personnel_onboarding_steps_candidate_id_fkey FOREIGN KEY (candidate_id) REFERENCES public.personnel_candidates(id);


--
-- Name: personnel_onboarding_steps personnel_onboarding_steps_completed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_onboarding_steps
    ADD CONSTRAINT personnel_onboarding_steps_completed_by_fkey FOREIGN KEY (completed_by) REFERENCES public.users(id);


--
-- Name: personnel_onboarding_steps personnel_onboarding_steps_customer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_onboarding_steps
    ADD CONSTRAINT personnel_onboarding_steps_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customer_settings(id);


--
-- Name: personnel_onboarding_steps personnel_onboarding_steps_source_template_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_onboarding_steps
    ADD CONSTRAINT personnel_onboarding_steps_source_template_id_fkey FOREIGN KEY (source_template_id) REFERENCES public.personnel_onboarding_templates(id);


--
-- Name: personnel_onboarding_template_requirements personnel_onboarding_template_requirements_template_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_onboarding_template_requirements
    ADD CONSTRAINT personnel_onboarding_template_requirements_template_id_fkey FOREIGN KEY (template_id) REFERENCES public.personnel_onboarding_templates(id);


--
-- Name: personnel_onboarding_templates personnel_onboarding_templates_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_onboarding_templates
    ADD CONSTRAINT personnel_onboarding_templates_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: personnel_onboarding_templates personnel_onboarding_templates_customer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_onboarding_templates
    ADD CONSTRAINT personnel_onboarding_templates_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customer_settings(id);


--
-- Name: personnel_time_off_requests personnel_time_off_requests_customer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_time_off_requests
    ADD CONSTRAINT personnel_time_off_requests_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customer_settings(id);


--
-- Name: personnel_time_off_requests personnel_time_off_requests_reviewer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_time_off_requests
    ADD CONSTRAINT personnel_time_off_requests_reviewer_id_fkey FOREIGN KEY (reviewer_id) REFERENCES public.users(id);


--
-- Name: personnel_time_off_requests personnel_time_off_requests_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_time_off_requests
    ADD CONSTRAINT personnel_time_off_requests_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: personnel_training_assignments personnel_training_assignments_class_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_training_assignments
    ADD CONSTRAINT personnel_training_assignments_class_id_fkey FOREIGN KEY (class_id) REFERENCES public.personnel_training_classes(id);


--
-- Name: personnel_training_assignments personnel_training_assignments_customer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_training_assignments
    ADD CONSTRAINT personnel_training_assignments_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customer_settings(id);


--
-- Name: personnel_training_assignments personnel_training_assignments_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_training_assignments
    ADD CONSTRAINT personnel_training_assignments_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: personnel_training_assignments personnel_training_assignments_verified_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_training_assignments
    ADD CONSTRAINT personnel_training_assignments_verified_by_fkey FOREIGN KEY (verified_by) REFERENCES public.users(id);


--
-- Name: personnel_training_classes personnel_training_classes_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_training_classes
    ADD CONSTRAINT personnel_training_classes_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: personnel_training_classes personnel_training_classes_customer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_training_classes
    ADD CONSTRAINT personnel_training_classes_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customer_settings(id);


--
-- Name: personnel_workflow_audit personnel_workflow_audit_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_workflow_audit
    ADD CONSTRAINT personnel_workflow_audit_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES public.users(id);


--
-- Name: personnel_workflow_audit personnel_workflow_audit_customer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personnel_workflow_audit
    ADD CONSTRAINT personnel_workflow_audit_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customer_settings(id);


--
-- Name: property_log property_log_customer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.property_log
    ADD CONSTRAINT property_log_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customer_settings(id);


--
-- Name: property_log property_log_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.property_log
    ADD CONSTRAINT property_log_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: pto_requests pto_requests_client_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pto_requests
    ADD CONSTRAINT pto_requests_client_fk FOREIGN KEY (customer_id, client_id) REFERENCES public.clients(customer_id, id);


--
-- Name: pto_requests pto_requests_customer_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pto_requests
    ADD CONSTRAINT pto_requests_customer_fk FOREIGN KEY (customer_id) REFERENCES public.customer_settings(id);


--
-- Name: pto_requests pto_requests_site_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pto_requests
    ADD CONSTRAINT pto_requests_site_fk FOREIGN KEY (customer_id, client_id, site_id) REFERENCES public.sites(customer_id, client_id, id);


--
-- Name: schedule_entries schedule_entries_client_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.schedule_entries
    ADD CONSTRAINT schedule_entries_client_fk FOREIGN KEY (customer_id, client_id) REFERENCES public.clients(customer_id, id);


--
-- Name: schedule_entries schedule_entries_customer_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.schedule_entries
    ADD CONSTRAINT schedule_entries_customer_fk FOREIGN KEY (customer_id) REFERENCES public.customer_settings(id);


--
-- Name: schedule_entries schedule_entries_site_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.schedule_entries
    ADD CONSTRAINT schedule_entries_site_fk FOREIGN KEY (customer_id, client_id, site_id) REFERENCES public.sites(customer_id, client_id, id);


--
-- Name: session session_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.session
    ADD CONSTRAINT "session_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."user"(id) ON DELETE CASCADE;


--
-- Name: sites sites_customer_id_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sites
    ADD CONSTRAINT sites_customer_id_client_id_fkey FOREIGN KEY (customer_id, client_id) REFERENCES public.clients(customer_id, id);


--
-- Name: user_client_assignments user_client_assignments_customer_id_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_client_assignments
    ADD CONSTRAINT user_client_assignments_customer_id_client_id_fkey FOREIGN KEY (customer_id, client_id) REFERENCES public.clients(customer_id, id);


--
-- Name: user_client_assignments user_client_assignments_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_client_assignments
    ADD CONSTRAINT user_client_assignments_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: user_customer_assignments user_customer_assignments_customer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_customer_assignments
    ADD CONSTRAINT user_customer_assignments_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customer_settings(id);


--
-- Name: user_customer_assignments user_customer_assignments_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_customer_assignments
    ADD CONSTRAINT user_customer_assignments_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: user_site_assignments user_site_assignments_customer_id_client_id_site_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_site_assignments
    ADD CONSTRAINT user_site_assignments_customer_id_client_id_site_id_fkey FOREIGN KEY (customer_id, client_id, site_id) REFERENCES public.sites(customer_id, client_id, id);


--
-- Name: user_site_assignments user_site_assignments_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_site_assignments
    ADD CONSTRAINT user_site_assignments_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- PostgreSQL database dump complete
--


BEGIN;
ALTER TABLE equipment ADD COLUMN IF NOT EXISTS asset_number text NOT NULL DEFAULT '';
ALTER TABLE equipment ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT '';
ALTER TABLE equipment ADD COLUMN IF NOT EXISTS condition_note text NOT NULL DEFAULT '';
CREATE TABLE IF NOT EXISTS equipment_inventory_audit(id text PRIMARY KEY, customer_id text NOT NULL, equipment_id text NOT NULL, actor_id text NOT NULL, action text NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS equipment_requests(id text PRIMARY KEY, customer_id text NOT NULL, user_id text NOT NULL REFERENCES users(id), equipment_type text NOT NULL, quantity integer NOT NULL CHECK(quantity>0), needed_date date, reason text NOT NULL, status text NOT NULL DEFAULT 'Pending', review_note text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now());
CREATE OR REPLACE FUNCTION safeguard_equipment_request_notice() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='INSERT' THEN
 INSERT INTO workflow_notifications(id,customer_id,recipient_id,event_key,event_type,title,body,target_path)
 SELECT gen_random_uuid()::text,NEW.customer_id,u.id,'equipment-request:'||NEW.id,'equipment_request','New equipment request',NEW.equipment_type,'/app/equipment'
 FROM users u WHERE u.is_archived=0 AND EXISTS(SELECT 1 FROM app_roles r WHERE r.user_id=u.id AND r.role IN ('admin','supervisor','backend')) AND EXISTS(SELECT 1 FROM user_customer_assignments a WHERE a.user_id=u.id AND a.customer_id=NEW.customer_id)
 ON CONFLICT(customer_id,recipient_id,event_key) DO NOTHING;
 ELSIF NEW.status<>OLD.status THEN
 INSERT INTO workflow_notifications(id,customer_id,recipient_id,event_key,event_type,title,body,target_path) VALUES(gen_random_uuid()::text,NEW.customer_id,NEW.user_id,'equipment-request:'||NEW.id||':'||NEW.status,'equipment_request','Equipment request '||NEW.status,NEW.review_note,'/app/profile#my-equipment') ON CONFLICT(customer_id,recipient_id,event_key) DO NOTHING;
 END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS equipment_request_notice ON equipment_requests;
CREATE TRIGGER equipment_request_notice AFTER INSERT OR UPDATE OF status ON equipment_requests FOR EACH ROW EXECUTE FUNCTION safeguard_equipment_request_notice();
COMMIT;
