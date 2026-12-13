
import { useState } from 'react'
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  LayoutDashboard,
  LockKeyhole,
  Menu,
  Shield,
  ShieldCheck,
  Users,
  UserRoundSearch,
  X,
  Zap,
} from 'lucide-react'

import './CorporateHome.css'

const LOGIN_URL = 'https://login.safeguard-rms.com'
const CONTACT_EMAIL = 'info@safeguard-rms.com'

const features = [
  {
    icon: CalendarDays,
    title: 'Workforce Management',
    description:
      'Coordinate personnel, schedules, assignments, staffing requirements, and workforce availability from one centralized platform.',
  },
  {
    icon: Users,
    title: 'Personnel Management',
    description:
      'Maintain employee records, qualifications, certifications, training documentation, and personnel information.',
  },
  {
    icon: UserRoundSearch,
    title: 'Recruitment & Onboarding',
    description:
      'Manage job postings, applications, candidate evaluations, hiring decisions, and employee onboarding.',
  },
  {
    icon: FileText,
    title: 'Records & Incident Management',
    description:
      'Centralize incident reports, operational documentation, investigations, and administrative review workflows.',
  },
  {
    icon: BarChart3,
    title: 'Analytics & Reporting',
    description:
      'Transform operational information into meaningful insights through centralized dashboards and performance reporting.',
  },
  {
    icon: ShieldCheck,
    title: 'Administrative Controls',
    description:
      'Manage organizational permissions, customer-specific environments, and role-based access to operational resources.',
  },
]

const audiences = [
  {
    icon: Shield,
    title: 'Private Security',
    description:
      'Support security companies with personnel administration, workforce coordination, recruitment, and operational reporting.',
  },
  {
    icon: ShieldCheck,
    title: 'Public Safety',
    description:
      'Support public safety organizations with structured reporting, personnel management, and administrative oversight.',
  },
  {
    icon: LayoutDashboard,
    title: 'Enterprise Security',
    description:
      'Connect distributed security teams, operational resources, and administrative processes across your organization.',
  },
]

function Brand() {
  return (
    <a href="/" className="sg-brand" aria-label="SafeGuard-RMS home">
      <span className="sg-brand-icon">
        <ShieldCheck size={28} />
      </span>

      <span className="sg-brand-name">
        SafeGuard<span>-RMS</span>
      </span>
    </a>
  )
}

function DashboardPreview() {
  return (
    <div className="sg-preview">
      <div className="sg-dashboard">
        <aside className="sg-dashboard-sidebar">
          <ShieldCheck size={25} />

          {[
            LayoutDashboard,
            Users,
            CalendarDays,
            FileText,
            BarChart3,
          ].map((Icon, index) => (
            <div
              key={index}
              className={`sg-dashboard-nav ${
                index === 0 ? 'sg-dashboard-active' : ''
              }`}
            >
              <Icon size={19} />
            </div>
          ))}
        </aside>

        <div className="sg-dashboard-main">
          <div className="sg-dashboard-header">
            <div>
              <small>SAFEGUARD-RMS / OVERVIEW</small>
              <h3>Operations Dashboard</h3>
            </div>
            <div className="sg-avatar">SG</div>
          </div>

          <div className="sg-dashboard-metrics">
            {[
              {
                label: 'Personnel',
                value: '248',
                detail: 'Workforce overview',
              },
              {
                label: 'On Duty',
                value: '86',
                detail: 'Active assignments',
              },
              {
                label: 'Reports',
                value: '32',
                detail: 'Reporting activity',
              },
            ].map((metric) => (
              <div className="sg-metric" key={metric.label}>
                <span>{metric.label}</span>
                <strong>{metric.value}</strong>
                <small>{metric.detail}</small>
              </div>
            ))}
          </div>

          <div className="sg-chart">
            <div className="sg-chart-header">
              <div>
                <strong>Operational Activity</strong>
                <small>Weekly overview</small>
              </div>
              <span>7 DAYS</span>
            </div>

            <div className="sg-chart-bars">
              {[42, 67, 54, 80, 62, 95, 76].map(
                (height, index) => (
                  <div className="sg-chart-column" key={index}>
                    <div
                      className="sg-chart-bar"
                      style={{ height: `${height}%` }}
                    />
                    <span>
                      {['M', 'T', 'W', 'T', 'F', 'S', 'S'][index]}
                    </span>
                  </div>
                ),
              )}
            </div>
          </div>

          <div className="sg-dashboard-panels">
            <div>
              <ClipboardCheck size={20} />
              <span>
                <strong>Task Management</strong>
                <small>Coordinated workflows</small>
              </span>
            </div>

            <div>
              <ShieldCheck size={20} />
              <span>
                <strong>Access Control</strong>
                <small>Role-based permissions</small>
              </span>
            </div>
          </div>

          <p className="sg-preview-caption">
            Illustrative platform preview — sample data
          </p>
        </div>
      </div>

      <div className="sg-floating-card">
        <CheckCircle2 size={28} />
        <div>
          <strong>Connected Operations</strong>
          <small>One unified workspace</small>
        </div>
      </div>
    </div>
  )
}

function PlatformGraphic() {
  return (
    <div className="sg-platform-graphic" aria-hidden="true">
      <div className="sg-orbit sg-orbit-outer" />
      <div className="sg-orbit sg-orbit-inner" />

      <div className="sg-platform-core">
        <ShieldCheck size={64} strokeWidth={1.4} />
        <strong>SafeGuard-RMS</strong>
        <small>UNIFIED OPERATIONS</small>
      </div>

      <div className="sg-orbit-icon sg-orbit-top">
        <Users size={28} />
      </div>

      <div className="sg-orbit-icon sg-orbit-right">
        <FileText size={28} />
      </div>

      <div className="sg-orbit-icon sg-orbit-bottom">
        <CalendarDays size={28} />
      </div>

      <div className="sg-orbit-icon sg-orbit-left">
        <BarChart3 size={28} />
      </div>
    </div>
  )
}

export default function CorporateHome() {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="sg-corporate">
      <header className="sg-header">
        <div className="sg-container sg-navigation">
          <Brand />

          <nav
            id="sg-main-navigation"
            aria-label="Main navigation"
            className={`sg-nav-links ${
              menuOpen ? 'sg-menu-open' : ''
            }`}
          >
            {[
              ['Platform', '#platform'],
              ['Features', '#features'],
              ['Solutions', '#solutions'],
              ['About', '#about'],
              ['Contact', '#contact'],
            ].map(([label, href]) => (
              <a
                key={label}
                href={href}
                onClick={() => setMenuOpen(false)}
              >
                {label}
              </a>
            ))}
          </nav>

          <div className="sg-nav-actions">
            <a href={LOGIN_URL} className="sg-login-button">
              <LockKeyhole size={16} />
              Login Portal
              <ArrowRight size={16} />
            </a>

            <button
              type="button"
              className="sg-menu-toggle"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              aria-controls="sg-main-navigation"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {menuOpen ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>

      <main>
        <section className="sg-hero" id="platform">
          <div className="sg-container sg-hero-layout">
            <div className="sg-hero-copy">
              <div className="sg-eyebrow sg-hero-eyebrow">
                <span className="sg-status-dot" />
                THE FUTURE OF SECURITY OPERATIONS
              </div>

              <h1>
                One Platform.
                <br />
                Total Operational
                <br />
                <span>Control.</span>
              </h1>

              <p>
                Simplify your operations. Empower your workforce.
                Make informed decisions. SafeGuard-RMS brings
                security operations, workforce management, and
                administrative oversight into one connected platform.
              </p>

              <div className="sg-hero-actions">
                <a href="#features" className="sg-primary-button">
                  Explore the Platform
                  <ArrowRight size={19} />
                </a>

                <a href="#contact" className="sg-outline-button">
                  Request Information
                </a>
              </div>

              <div className="sg-hero-trust">
                <ShieldCheck size={26} />
                <span>
                  Built for security professionals.
                  <br />
                  Designed for operational excellence.
                </span>
              </div>
            </div>

            <DashboardPreview />
          </div>
        </section>

        <section className="sg-value-strip">
          <div className="sg-container sg-value-grid">
            <div>
              <ShieldCheck />
              Security Focused
            </div>
            <div>
              <Zap />
              Streamlined Workflows
            </div>
            <div>
              <LayoutDashboard />
              Unified Platform
            </div>
            <div>
              <Users />
              Workforce Focused
            </div>
          </div>
        </section>

        <section
          className="sg-section sg-features-section"
          id="features"
        >
          <div className="sg-container">
            <div className="sg-section-heading">
              <div className="sg-eyebrow">PLATFORM CAPABILITIES</div>

              <h2>
                Connected tools.
                <br />
                <span>Stronger operations.</span>
              </h2>

              <p>
                SafeGuard-RMS is designed to replace disconnected
                systems, scattered spreadsheets, and inefficient
                administrative processes with a unified operational
                management experience.
              </p>
            </div>

            <div className="sg-features-grid">
              {features.map(({ icon: Icon, title, description }) => (
                <article className="sg-feature-card" key={title}>
                  <div className="sg-feature-icon">
                    <Icon size={27} strokeWidth={1.8} />
                  </div>

                  <h3>{title}</h3>
                  <p>{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section
          className="sg-section sg-solutions-section"
          id="solutions"
        >
          <div className="sg-container sg-solutions-layout">
            <PlatformGraphic />

            <div className="sg-solutions-copy">
              <div className="sg-eyebrow">CONNECTED BY DESIGN</div>

              <h2>
                Your operation is complex.
                <br />
                <span>Your software shouldn't be.</span>
              </h2>

              <p>
                Security organizations depend on accurate
                information, coordinated personnel, and effective
                communication. SafeGuard-RMS is designed to bring
                these essential functions together.
              </p>

              <div className="sg-capabilities">
                {[
                  'Centralized operational visibility',
                  'Customer-specific workspaces',
                  'Streamlined administrative processes',
                  'Recruitment lifecycle management',
                  'Workforce scheduling and coordination',
                  'Structured reporting and accountability',
                ].map((item) => (
                  <div key={item}>
                    <CheckCircle2 size={20} />
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              <a href="#contact" className="sg-text-link">
                Discover SafeGuard-RMS
                <ArrowRight size={18} />
              </a>
            </div>
          </div>
        </section>

        <section
          className="sg-section sg-audience-section"
          id="about"
        >
          <div className="sg-container">
            <div className="sg-section-heading">
              <div className="sg-eyebrow">WHO WE SERVE</div>

              <h2>
                Built for those who
                <br />
                <span>protect and serve.</span>
              </h2>

              <p>
                Purpose-built for organizations where readiness,
                accountability, and workforce coordination matter.
              </p>
            </div>

            <div className="sg-audience-grid">
              {audiences.map(({ icon: Icon, title, description }) => (
                <article className="sg-audience-card" key={title}>
                  <Icon size={34} strokeWidth={1.7} />
                  <h3>{title}</h3>
                  <p>{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="sg-contact-section" id="contact">
          <div className="sg-container sg-contact-layout">
            <div>
              <div className="sg-eyebrow">
                TAKE CONTROL OF YOUR OPERATIONS
              </div>

              <h2>Ready for a smarter way to operate?</h2>

              <p>
                Discover how SafeGuard-RMS can help simplify
                your organization's day-to-day operations.
              </p>
            </div>

            <a
              className="sg-contact-button"
              href={`mailto:${CONTACT_EMAIL}?subject=SafeGuard-RMS%20Inquiry`}
            >
              Contact Our Team
              <ArrowRight size={19} />
            </a>
          </div>
        </section>
      </main>

      <footer className="sg-footer">
        <div className="sg-container sg-footer-main">
          <div className="sg-footer-brand">
            <Brand />

            <p>
              Integrated security operations, records, and
              workforce management technology.
            </p>
          </div>

          <div className="sg-footer-links">
            <div>
              <strong>Platform</strong>
              <a href="#features">Features</a>
              <a href="#solutions">Solutions</a>
              <a href={LOGIN_URL}>Client Portal</a>
            </div>

            <div>
              <strong>Company</strong>
              <a href="#about">About</a>
              <a href="#contact">Contact</a>
              <a href={`mailto:${CONTACT_EMAIL}`}>Email Us</a>
              <a href="/privacy">Privacy Policy</a>
              <a href="/terms">Terms of Service</a>
            </div>
          </div>
        </div>

        <div className="sg-container sg-footer-bottom">
          <span>
            © {new Date().getFullYear()} SafeGuard-RMS.
            All rights reserved.
          </span>

          <span>
            Security. Accountability. Operational Excellence.
          </span>
        </div>
      </footer>
    </div>
  )
}
