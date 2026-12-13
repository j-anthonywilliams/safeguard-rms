import './CorporateHome.css'
import './LegalPage.css'
const policies = {
  "privacy": [
    [
      "Scope and responsibilities",
      "SafeGuard-RMS provides hosted security operations and records management software. This policy explains how SafeGuard-RMS handles personal information in its website, authentication and hosted services. Customer organizations determine the purposes for which they collect and use operational records; requests concerning those records should ordinarily be directed to the relevant organization."
    ],
    [
      "Information we process",
      "Information may include account names, email addresses, profile images, authentication identifiers, session information, customer configuration, support correspondence and technical or audit records. Depending on enabled modules, customers may submit incident and investigation records, evidence and property information, schedules, payroll and billing records, training records, employee and applicant information and other operational data. Customers should submit only information necessary for authorized purposes."
    ],
    [
      "Google sign-in",
      "When you choose Google sign-in, SafeGuard-RMS uses Google-provided identity information, such as your account identifier, name, email address and profile image, to authenticate you, associate your account and administer authorized access. We do not request access to Gmail, Drive or Calendar for this sign-in purpose. We do not sell Google user data or use it for advertising. Our use and transfer of information received from Google APIs will adhere to the Google API Services User Data Policy, including the Limited Use requirements where applicable."
    ],
    [
      "How information is used",
      "We process information to provide and maintain the service, authenticate users, enforce customer and role permissions, support customers, investigate security issues, maintain audit records and comply with applicable legal obligations. Customer operational information is processed to provide the contracted service and as otherwise authorized by the customer or required by law."
    ],
    [
      "Sharing and service providers",
      "Information may be available to authorized customer personnel and SafeGuard-RMS personnel performing authorized service or support functions. Hosting, database, authentication, DNS and email service providers may process information as needed to deliver the service. We may disclose information when legally required or to protect rights, safety or security, subject to applicable law. We do not sell personal information."
    ],
    [
      "Security and cookies",
      "The service uses authentication sessions, role-based access controls and customer-specific database separation. Cookies and similar storage support sign-in, security and user preferences. No system can guarantee absolute security. Customers and users must protect credentials and promptly report suspected unauthorized access."
    ],
    [
      "Retention and deletion",
      "Information is retained as needed to provide the service, meet customer instructions and applicable contractual or legal obligations, resolve disputes and maintain security. Retention periods depend on the record type and applicable requirements. Deletion may be subject to backup cycles, legal holds and required recordkeeping. Disabling a module does not itself delete its records."
    ],
    [
      "Privacy choices and rights",
      "Depending on applicable law, individuals may have rights to access, correct, delete or obtain a copy of personal information or object to certain processing. Contact your organization for customer-controlled records or contact us for platform account information. We may verify identity and authority before acting on a request. You can manage Google account permissions through your Google account settings."
    ],
    [
      "International processing and children",
      "Service providers may process information in jurisdictions other than your own. The service is intended for organizational and professional use, not for direct use by children. Customers are responsible for lawful handling of any records concerning minors."
    ],
    [
      "Changes and contact",
      "We may update this policy as the service or legal requirements change. The current version will be posted here. Contact privacy@safeguard-rms.com with privacy questions or requests."
    ]
  ],
  "terms": [
    [
      "Agreement and scope",
      "These terms govern use of the SafeGuard-RMS website and hosted application, subject to any separately executed customer agreement. By using the service you agree to applicable terms; if acting for an organization, you must have authority to do so. A signed customer agreement controls in the event of conflict."
    ],
    [
      "Accounts and authorized access",
      "Users must provide accurate account information, protect credentials, use only authorized accounts and promptly report suspected compromise. Customer administrators are responsible for managing their authorized users. Access is subject to customer configuration and role permissions; no user may bypass those controls."
    ],
    [
      "Service and modules",
      "The service provides security operations, records and workforce management features. Available modules depend on customer configuration and applicable agreements. Disabling a module restricts access without itself deleting records. Subscription charges, payment terms and service commitments are governed by the applicable customer agreement."
    ],
    [
      "Acceptable use",
      "Do not use the service unlawfully, access another customer’s data without authorization, interfere with service security or availability, distribute malicious code, or submit information you lack authority to process. Do not attempt to circumvent authentication or authorization controls."
    ],
    [
      "Customer data and confidentiality",
      "As between the parties, customers retain their rights in submitted customer records. Customers authorize processing necessary to provide, secure and support the service and comply with law. Each party must protect confidential information in accordance with applicable law and agreements. Customer data is not transferred to SafeGuard-RMS as intellectual property merely by uploading it."
    ],
    [
      "Customer responsibilities",
      "Customers are responsible for the accuracy, legality, retention and authorized use of their records, including employment, investigative, evidence and payroll information. Customers must determine whether the service meets their regulatory and operational requirements. The service does not replace emergency response procedures, professional judgment or required legal reporting."
    ],
    [
      "Intellectual property",
      "SafeGuard-RMS and its licensors retain rights in the software, branding and documentation. Customers receive the right to use the service within their authorized subscription and agreement. Third-party services remain subject to their own terms."
    ],
    [
      "Availability and security",
      "We may perform maintenance, update features and address security issues. Availability may be affected by third-party services or events outside our control. Any binding service levels or security commitments are specified in the applicable customer agreement. Report security concerns to security@safeguard-rms.com."
    ],
    [
      "Suspension and termination",
      "Access may be restricted for security, unlawful use, material breach or as permitted by the applicable agreement. Data export, return, retention and deletion following termination are subject to that agreement and applicable law. Customers should arrange authorized exports before access ends."
    ],
    [
      "Warranties and liability",
      "To the extent permitted by law and except for express commitments in a signed agreement, the service is provided as available without implied warranties. Neither party is relieved of obligations or liability that cannot lawfully be excluded. Any negotiated liability limits, indemnities and dispute procedures are governed by the applicable customer agreement and law."
    ],
    [
      "Changes and contact",
      "We may update these website terms and post the current version here. Changes to signed customer agreements are governed by those agreements. Contact support@safeguard-rms.com for service or terms questions. Privacy practices are described in our Privacy Policy."
    ]
  ]
}
export default function LegalPage({kind}: {kind: 'privacy' | 'terms'}) {
 const title = kind === 'privacy' ? 'Privacy Policy' : 'Terms of Service'
 return <div className="sg-legal"><header><a href="https://safeguard-rms.com">SafeGuard-RMS</a><a href="https://safeguard-rms.com">Return to homepage</a></header><main><p className="sg-legal-kicker">LEGAL INFORMATION</p><h1>{title}</h1><p>Effective and last updated: December 13, 2026</p>{policies[kind].map(([heading,body])=><section key={heading}><h2>{heading}</h2><p>{body}</p></section>)}{kind==='privacy' && <p><a href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</a></p>}</main><footer><a href="https://safeguard-rms.com/privacy">Privacy Policy</a><a href="https://safeguard-rms.com/terms">Terms of Service</a><span>SafeGuard-RMS</span></footer></div>
}
