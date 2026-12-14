'use strict';
// AZ-802 Chapter 6 — Secure Windows Server infrastructure (skill area 6.0, objectives 6.1–6.2).
// Original content for this app; facts checked against Microsoft Learn (December 2026).
module.exports = {
  "topics": [
    {
      "title": "Exploit Protection and Microsoft Defender SmartScreen",
      "paragraphs": [
        "<strong>Exploit protection</strong> is part of Microsoft Defender for Endpoint and is built into Windows Server. It applies memory and process mitigations (the successor to EMET) that make it harder for an attacker to turn a software bug into code execution. You configure it in <strong>Windows Security</strong> under <em>App and browser control &gt; Exploit protection settings</em>, with PowerShell, with Group Policy or with Intune.",
        "<h4>Two levels of settings</h4>",
        "<ul><li><strong>System settings</strong> apply to every process: Control Flow Guard (CFG), Data Execution Prevention (DEP), mandatory and bottom-up ASLR, high-entropy ASLR, SEHOP and heap integrity validation.</li><li><strong>Program settings</strong> apply to one executable (by name or full path) and override the system value for that program. Extra mitigations such as <em>arbitrary code guard</em>, <em>block remote images</em> or <em>import address filtering</em> exist only at program level.</li></ul>",
        "Most mitigations offer an <strong>audit mode</strong> that logs what would have been blocked without breaking the program. Use it first on line-of-business applications, because forcing a mitigation such as mandatory ASLR can crash older code.",
        "<h4>Deploying one configuration to many servers</h4>",
        "<ol><li>Configure and test the settings on a reference server.</li><li>Export them to XML: <code>Get-ProcessMitigation -RegistryConfigFilePath C:\\Policies\\ep.xml</code>.</li><li>Put the file on a share and enable the Group Policy setting <em>Computer Configuration &gt; Administrative Templates &gt; Windows Components &gt; Windows Defender Exploit Guard &gt; Exploit Protection &gt; Use a common set of exploit protection settings</em>, pointing to the file. Locally you can also import with <code>Set-ProcessMitigation -PolicyFilePath</code>.</li></ol>",
        "<h4>Microsoft Defender SmartScreen</h4>",
        "SmartScreen checks downloaded files and apps against Microsoft reputation data and warns users before an unknown or malicious file runs. On servers it matters most on Remote Desktop Session Hosts and admin jump hosts, where people browse or download.",
        "<ul class=\"topic-bullets\"><li>Configure it with Group Policy at <em>Windows Components &gt; Windows Defender SmartScreen &gt; Explorer &gt; Configure Windows Defender SmartScreen</em>.</li><li>Choose <strong>Warn and prevent bypass</strong> so users cannot click through the warning, or <strong>Warn</strong> to allow an override.</li><li>Microsoft Edge has its own SmartScreen policies (for example, preventing bypass of warnings about sites and downloads).</li></ul>",
        "<figure class=\"topic-example\"><div class=\"topic-example-label\">Example</div><p>Contoso tests exploit protection on APP01 in audit mode, sees no events for its payroll app for two weeks, switches the mitigations to on, exports the XML and deploys it to 40 application servers through one GPO. In the same GPO it sets SmartScreen for Explorer to Warn and prevent bypass for its RDS hosts.</p></figure>"
      ],
      "keypoint": "Exploit protection: system settings for all processes, program settings per executable, audit first, export with Get-ProcessMitigation and deploy the XML with GPO. SmartScreen: Warn and prevent bypass stops users clicking through.",
      "code": "Set-ProcessMitigation -System -Enable DEP,SEHOP\nSet-ProcessMitigation -Name payroll.exe -Enable AuditDynamicCode\nGet-ProcessMitigation -RegistryConfigFilePath C:\\Policies\\ep.xml",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Turns on two system-wide mitigations for every process on the server."
        },
        {
          "line": 2,
          "text": "Adds a program-level mitigation in audit mode for one application, so blocked behavior is only logged."
        },
        {
          "line": 3,
          "text": "Exports the current exploit protection configuration to an XML file that Group Policy can deploy."
        }
      ],
      "learnLinks": [
        {
          "title": "Customize exploit protection",
          "url": "https://learn.microsoft.com/defender-endpoint/customize-exploit-protection"
        },
        {
          "title": "Import, export, and deploy exploit protection configurations",
          "url": "https://learn.microsoft.com/defender-endpoint/import-export-exploit-protection-emet-xml"
        },
        {
          "title": "Microsoft Defender SmartScreen available settings",
          "url": "https://learn.microsoft.com/windows/security/operating-system-security/virus-and-threat-protection/microsoft-defender-smartscreen/available-settings"
        }
      ]
    },
    {
      "title": "App Control for Business and Credential Guard",
      "paragraphs": [
        "<strong>App Control for Business</strong> (formerly Windows Defender Application Control, WDAC) is an allowlist: only code that the policy trusts (by publisher, file hash, path, managed installer or reputation) may run. Policies are XML files compiled to binary (<code>ConvertFrom-CIPolicy</code>) and deployed with Group Policy, Intune, scripts or, on Windows Server 2025, <strong>OSConfig</strong>.",
        "<h4>Audit first, then enforce</h4>",
        "<ul><li>In <strong>audit mode</strong> nothing is blocked; each file that would be blocked logs event <strong>3076</strong> in <em>Microsoft-Windows-CodeIntegrity/Operational</em>.</li><li>In <strong>enforcement mode</strong> blocked files log event <strong>3077</strong>.</li><li>Use the audit events (the App Control Wizard can turn them into rules) to build allow rules before switching to enforcement.</li></ul>",
        "<h4>Base and supplemental policies</h4>",
        "A <strong>base policy</strong> defines the trust for a server.",
        "<ul class=\"topic-bullets\"><li>To add apps for some servers without editing the base, create a <strong>supplemental policy</strong> that references the base PolicyID (<code>Set-CIPolicyIdInfo -SupplementsBasePolicyID</code>). The base must include rule option 17, <em>Enabled:Allow Supplemental Policies</em>.</li><li>Code allowed by the base <em>or</em> any of its supplementals runs (union).</li><li>If several <em>base</em> policies are active, code must be allowed by <em>every</em> base policy (intersection).</li></ul>",
        "<h4>Credential Guard</h4>",
        "<strong>Credential Guard</strong> uses virtualization-based security (VBS) to move the secrets that the Local Security Authority holds (NTLM hashes, Kerberos TGTs, saved domain credentials) into an isolated process. Malware with administrator rights cannot read them, which blocks pass-the-hash and pass-the-ticket. Requirements: 64-bit CPU with virtualization extensions, UEFI with Secure Boot; a TPM is recommended.",
        "<ul><li>On Windows Server 2025 it is <strong>enabled by default</strong> on domain-joined servers that meet the requirements and are <em>not</em> domain controllers, without UEFI lock.</li><li>It adds no protection on a <strong>domain controller</strong> (the secrets live in the AD database) and is not recommended there.</li><li>With Credential Guard on, single sign-on stops for NTLMv1, MS-CHAPv2, Digest and CredSSP, and Kerberos refuses unconstrained delegation and DES. Hyper-V live migration that relies on CredSSP fails: switch live migration to Kerberos with <strong>constrained delegation</strong>.</li><li>Enable or disable with Group Policy <em>System &gt; Device Guard &gt; Turn On Virtualization Based Security</em> (Credential Guard configuration: enabled with or without UEFI lock). With UEFI lock, turning it off needs physical presence.</li></ul>"
      ],
      "keypoint": "App Control: audit (3076) then enforce (3077); supplemental policies extend a base that allows them (union), multiple bases intersect. Credential Guard: VBS-isolated secrets, default on WS2025 members, not on DCs, breaks CredSSP SSO.",
      "code": "New-CIPolicy -MultiplePolicyFormat -Level Publisher -Fallback Hash -UserPEs -ScanPath C:\\App -FilePath .\\Supp.xml\nSet-CIPolicyIdInfo -FilePath .\\Supp.xml -SupplementsBasePolicyID $BaseId -PolicyName 'LOB-Supplemental'\nConvertFrom-CIPolicy -XmlFilePath .\\Supp.xml -BinaryFilePath .\\Supp.cip",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Scans the application folder and creates a multiple-policy-format policy with publisher rules and hash fallback."
        },
        {
          "line": 2,
          "text": "Turns it into a supplemental policy for the base whose GUID is in $BaseId."
        },
        {
          "line": 3,
          "text": "Compiles the XML into the binary format that Windows loads."
        }
      ],
      "learnLinks": [
        {
          "title": "Configure App Control for Business with OSConfig",
          "url": "https://learn.microsoft.com/windows-server/security/osconfig/osconfig-how-to-configure-app-control-for-business"
        },
        {
          "title": "Use multiple App Control for Business policies",
          "url": "https://learn.microsoft.com/windows/security/application-security/application-control/app-control-for-business/design/deploy-multiple-appcontrol-policies"
        },
        {
          "title": "Configure Credential Guard",
          "url": "https://learn.microsoft.com/windows/security/identity-protection/credential-guard/configure"
        }
      ]
    },
    {
      "title": "Security Settings with Group Policy and OSConfig Baselines",
      "paragraphs": [
        "Most operating system hardening for domain-joined servers is delivered by <strong>Group Policy</strong> under <em>Computer Configuration &gt; Policies &gt; Windows Settings &gt; Security Settings</em>:",
        "<ul><li><strong>Account Policies</strong>: password, lockout and Kerberos policy (for domain accounts only from a GPO linked at the domain).</li><li><strong>Local Policies</strong>: audit policy, <strong>User Rights Assignment</strong> (for example <em>Allow log on through Remote Desktop Services</em>, <em>Deny log on locally</em>) and <strong>Security Options</strong> (for example <em>Network security: LAN Manager authentication level</em>, <em>Accounts: Rename administrator account</em>).</li><li><strong>Restricted Groups</strong> or Group Policy preferences <em>Local Users and Groups</em> to control local Administrators membership.</li><li><strong>Windows Defender Firewall with Advanced Security</strong>, <strong>Advanced Audit Policy Configuration</strong>, and software restriction or App Control settings.</li></ul>",
        "Microsoft publishes recommended values as <strong>security baselines</strong>. With the Security Compliance Toolkit you import them as GPOs, compare them with your own GPOs using <strong>Policy Analyzer</strong>, and apply them to stand-alone servers with <strong>LGPO.exe</strong>.",
        "<h4>OSConfig on Windows Server 2025</h4>",
        "<strong>OSConfig</strong> is the security configuration stack of Windows Server 2025. Install the <code>Microsoft.OSConfig</code> PowerShell module, then apply a role-aware scenario with <code>Set-OSConfigDesiredConfiguration -Scenario &lt;name&gt; -Default</code>:",
        "<table><tr><th>Scenario</th><th>Use for</th></tr><tr><td>SecurityBaseline/WindowsServer/2025/MemberServer</td><td>Domain-joined servers</td></tr><tr><td>SecurityBaseline/WindowsServer/2025/WorkgroupMember</td><td>Workgroup servers</td></tr><tr><td>SecurityBaseline/WindowsServer/2025/DomainController</td><td>Domain controllers</td></tr><tr><td>Defender/Antivirus/WindowsServer/2025</td><td>Microsoft Defender Antivirus settings</td></tr><tr><td>SecuredCore</td><td>Secured-core hardware protections</td></tr></table>",
        "<ul><li><strong>Drift control</strong>: OSConfig puts managed settings back if something else changes them. Do not manage the same setting from a GPO and OSConfig with different values, or they fight.</li><li><strong>Customize</strong> a value while keeping drift control: <code>Set-OSConfigDesiredConfiguration -Scenario ... -Setting AuditDetailedFileShare -Value 3</code>.</li><li>Check compliance with <code>Get-OSConfigDesiredConfiguration</code>; a <strong>restart</strong> is needed after applying or removing a baseline.</li><li>Noticeable effects: local administrator password must be at least <strong>14 characters</strong> and complex, TLS 1.2 minimum, SMB 3.0 minimum, RDP drive redirection off.</li><li>At scale, apply and monitor baselines on Azure and <strong>Azure Arc-enabled</strong> servers with <strong>Azure Policy machine configuration</strong>.</li></ul>"
      ],
      "keypoint": "GPO Security Settings cover account, user rights, security options, audit and firewall. On WS2025, OSConfig applies role-specific baselines with drift control; customize with -Setting/-Value, restart after apply, use Azure Policy machine configuration at scale.",
      "code": "Install-Module -Name Microsoft.OSConfig -Scope AllUsers -Repository PSGallery -Force\nSet-OSConfigDesiredConfiguration -Scenario SecurityBaseline/WindowsServer/2025/MemberServer -Default\nGet-OSConfigDesiredConfiguration -Scenario SecurityBaseline/WindowsServer/2025/MemberServer | ft Name, @{n='Status';e={$_.Compliance.Status}}",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Installs the OSConfig PowerShell module from the PowerShell Gallery."
        },
        {
          "line": 2,
          "text": "Applies the default Windows Server 2025 member server baseline; restart afterwards."
        },
        {
          "line": 3,
          "text": "Lists each setting with its compliance status."
        }
      ],
      "learnLinks": [
        {
          "title": "Deploy Windows Server 2025 security baselines locally with OSConfig",
          "url": "https://learn.microsoft.com/windows-server/security/osconfig/osconfig-how-to-configure-security-baselines"
        },
        {
          "title": "Hardening Windows Server (training module)",
          "url": "https://learn.microsoft.com/training/modules/harden-windows-server/"
        }
      ]
    },
    {
      "title": "Windows Local Administrator Password Solution (Windows LAPS)",
      "paragraphs": [
        "<strong>Windows LAPS</strong> is built into Windows Server 2019 and later. It gives every managed computer a unique, random local administrator password, rotates it on a schedule and backs it up to <strong>Active Directory</strong> or <strong>Microsoft Entra ID</strong>. It replaces legacy Microsoft LAPS; no extra agent or MSI is needed.",
        "<h4>Enabling backup to Windows Server Active Directory</h4>",
        "<ol><li>Extend the schema: <code>Update-LapsADSchema</code>.</li><li>Grant computers permission to write their own password: <code>Set-LapsADComputerSelfPermission -Identity \"OU=Servers,DC=contoso,DC=com\"</code>.</li><li>Configure policy (GPO <em>System &gt; LAPS</em>, Intune or CSP): set <strong>Configure password backup directory</strong> to Active Directory. The default is <em>Disabled</em>, so nothing is backed up until you set it.</li><li>Read passwords with <code>Get-LapsADPassword</code> (or the LAPS tab in Active Directory Users and Computers); force a change with <code>Reset-LapsPassword</code> on the device.</li></ol>",
        "<h4>Key policy settings</h4>",
        "<table><tr><th>Setting</th><th>Default</th><th>Notes</th></tr><tr><td>PasswordAgeDays</td><td>30</td><td>Minimum 1 with AD backup, 7 with Entra backup; maximum 365</td></tr><tr><td>PasswordLength</td><td>14</td><td>8 to 64 characters</td></tr><tr><td>PasswordComplexity</td><td>4 (all character sets)</td><td>Windows Server 2025 adds passphrase options</td></tr><tr><td>PostAuthenticationResetDelay</td><td>24 hours</td><td>Time after the password is used before the post-authentication action runs</td></tr><tr><td>PostAuthenticationActions</td><td>3 (reset password and sign out)</td><td>Can also restart the device</td></tr><tr><td>ADPasswordEncryptionEnabled / ADPasswordEncryptionPrincipal</td><td>Encryption on; decryptor Domain Admins</td><td>Needs domain functional level 2016 or later</td></tr></table>",
        "Windows LAPS can also back up the <strong>DSRM password</strong> of domain controllers (AD backup only), and Windows Server 2025 adds automatic account management (it can create and manage a custom local admin account) and readable passphrases. On Windows Server 2025 you can also apply LAPS settings with the OSConfig scenario <code>LAPS/WindowsServer/2025/MemberServer</code>."
      ],
      "keypoint": "Windows LAPS: Update-LapsADSchema, Set-LapsADComputerSelfPermission, then set the backup directory (default Disabled). Defaults: 30 days, 14 characters, complexity 4, post-authentication reset after 24 hours, encryption to Domain Admins.",
      "code": "Update-LapsADSchema\nSet-LapsADComputerSelfPermission -Identity 'OU=Servers,DC=contoso,DC=com'\nGet-LapsADPassword -Identity APP01 -AsPlainText",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Adds the Windows LAPS attributes to the AD schema (once per forest, as a Schema Admin)."
        },
        {
          "line": 2,
          "text": "Lets computer accounts in the Servers OU update their own LAPS password attributes."
        },
        {
          "line": 3,
          "text": "Retrieves and decrypts the current local administrator password of APP01, if you are an authorized decryptor."
        }
      ],
      "learnLinks": [
        {
          "title": "What is Windows LAPS?",
          "url": "https://learn.microsoft.com/windows-server/identity/laps/laps-overview"
        },
        {
          "title": "Configure policy settings for Windows LAPS",
          "url": "https://learn.microsoft.com/windows-server/identity/laps/laps-management-policy-settings"
        },
        {
          "title": "Get started with Windows LAPS and Windows Server Active Directory",
          "url": "https://learn.microsoft.com/windows-server/identity/laps/laps-scenarios-windows-server-active-directory"
        }
      ]
    },
    {
      "title": "Microsoft Defender for Servers and Windows Defender Firewall",
      "paragraphs": [
        "<strong>Microsoft Defender for Servers</strong> is a plan of Microsoft Defender for Cloud. Azure VMs are covered directly; on-premises and other-cloud servers are onboarded as <strong>Azure Arc-enabled servers</strong> so that Defender for Cloud can manage them.",
        "<table><tr><th>Feature</th><th>Plan 1</th><th>Plan 2</th></tr><tr><td>Microsoft Defender for Endpoint (EDR, antimalware) integration</td><td>Yes</td><td>Yes</td></tr><tr><td>Agentless vulnerability and secrets scanning</td><td>No</td><td>Yes</td></tr><tr><td>File integrity monitoring</td><td>No</td><td>Yes</td></tr><tr><td>Just-in-time VM access</td><td>No</td><td>Yes</td></tr><tr><td>OS security baseline assessment and 500 MB per day data ingestion benefit</td><td>No</td><td>Yes</td></tr></table>",
        "Onboarding a server straight to Defender for Endpoint without Azure Arc gives only Plan 1 features. The current data collection path uses the <strong>Azure Monitor Agent</strong> with data collection rules where needed; the old Log Analytics agent (MMA) is retired.",
        "<h4>Windows Defender Firewall with Advanced Security</h4>",
        "<ul><li>Three <strong>profiles</strong>: Domain (a DC is reachable), Private and Public. Defaults: inbound blocked unless a rule allows it, outbound allowed.</li><li><strong>Inbound/outbound rules</strong> filter by program, port, protocol, service, address and profile. Manage them with <code>New-NetFirewallRule</code> or GPO; a GPO can stop local rules from merging.</li><li><strong>Connection security rules</strong> use IPsec to authenticate (and optionally encrypt) traffic between computers. Types: isolation, authentication exemption, server-to-server, tunnel and custom.</li></ul>",
        "<strong>Domain isolation</strong> lets only domain members (authenticated with Kerberos V5, the default) talk to protected servers. Roll it out in two steps: first <em>Request</em> authentication inbound and outbound so nothing breaks, then change inbound to <em>Require</em> once all members can authenticate. Add authentication exemptions for infrastructure such as DHCP and DNS servers that unauthenticated clients must reach."
      ],
      "keypoint": "Defender for Servers: on-prem via Azure Arc; P1 = MDE, P2 adds FIM, JIT, agentless scanning and 500 MB/day. Firewall: three profiles, inbound blocked by default; connection security rules give IPsec domain isolation (Request first, then Require).",
      "code": "New-NetIPsecRule -DisplayName 'Domain isolation' -InboundSecurity Request -OutboundSecurity Request -PolicyStore 'contoso.com\\Server-Isolation'\nSet-NetIPsecRule -DisplayName 'Domain isolation' -InboundSecurity Require -PolicyStore 'contoso.com\\Server-Isolation'\nNew-NetFirewallRule -DisplayName 'Allow WinRM from admins' -Direction Inbound -Protocol TCP -LocalPort 5985 -RemoteAddress 10.0.50.0/24 -Profile Domain",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Creates a connection security rule in a GPO that requests Kerberos-authenticated IPsec in both directions (pilot phase)."
        },
        {
          "line": 2,
          "text": "Later tightens inbound traffic to Require so only authenticated domain members can connect."
        },
        {
          "line": 3,
          "text": "Adds a normal inbound firewall rule that allows WinRM only from the admin subnet on the Domain profile."
        }
      ],
      "learnLinks": [
        {
          "title": "Overview of Microsoft Defender for Servers",
          "url": "https://learn.microsoft.com/azure/defender-for-cloud/defender-for-servers-overview"
        },
        {
          "title": "Select a Defender for Servers plan",
          "url": "https://learn.microsoft.com/azure/defender-for-cloud/plan-defender-for-servers-select-plan"
        },
        {
          "title": "New-NetIPsecRule",
          "url": "https://learn.microsoft.com/powershell/module/netsecurity/new-netipsecrule"
        }
      ]
    },
    {
      "title": "Password Policies and Microsoft Entra Password Protection",
      "paragraphs": [
        "<h4>Domain password policy</h4>",
        "A domain has one default password and lockout policy, set in a GPO linked at the <strong>domain</strong> (normally the Default Domain Policy). Password settings in GPOs linked to OUs do not change domain accounts; they affect only local accounts on the computers in that OU.",
        "<h4>Fine-grained password policies (FGPP)</h4>",
        "<ul><li>A <strong>Password Settings Object (PSO)</strong> holds password and lockout settings and lives in the <em>Password Settings Container</em> (System container).</li><li>Apply a PSO to <strong>users or global security groups</strong>, never to OUs.</li><li>Each PSO needs a <strong>Precedence</strong> value; the lowest number wins when several apply. A PSO linked directly to the user beats any PSO that applies through a group.</li><li>Create with Active Directory Administrative Center or <code>New-ADFineGrainedPasswordPolicy</code>, link with <code>Add-ADFineGrainedPasswordPolicySubject</code>, check with <code>Get-ADUserResultantPasswordPolicy</code>.</li></ul>",
        "<h4>Microsoft Entra Password Protection for AD DS</h4>",
        "It blocks weak passwords on-premises using Microsoft's <strong>global banned password list</strong> plus your <strong>custom banned list</strong> (configured in the Entra admin center).",
        "<figure class=\"topic-fig\"><img src=\"quiz_images/learn/entra-password-protection.png\" alt=\"Diagram of Microsoft Entra Password Protection: the DC agent password filter on each domain controller checks password changes, and a proxy service on a member server downloads the password policy from Microsoft Entra ID; the policy replicates through SYSVOL.\" loading=\"lazy\" style=\"display:block;max-width:100%;max-height:560px;width:auto;height:auto;margin:0 auto;border-radius:4px;background:#fff\"><figcaption>The DC agent checks every password change against the policy, which the proxy service downloads from Microsoft Entra ID and SYSVOL replicates to every DC.<br>Image source: <a href=\"https://learn.microsoft.com/entra/identity/authentication/concept-password-ban-bad-on-premises\" target=\"_blank\" rel=\"noopener noreferrer\">Enforce on-premises Microsoft Entra Password Protection</a> (Microsoft Learn)</figcaption></figure>",
        "<ul><li><strong>Proxy service</strong>: install on a domain-joined <em>member</em> server (not on an RODC) with outbound internet access; deploy at least two for availability. Register the proxy and the forest with <code>Register-AzureADPasswordProtectionProxy</code> and <code>Register-AzureADPasswordProtectionForest</code>.</li><li><strong>DC agent</strong>: install on every DC; it needs a restart. DCs do not need internet access: the agent gets the policy through the proxy and stores it in SYSVOL, checking hourly.</li><li>Start in <strong>Audit</strong> mode to see which passwords would be rejected, then switch to <strong>Enforced</strong>.</li><li>Passwords are checked only when they are set or changed. Licensing: Entra ID P1 or P2 for synchronized users.</li></ul>"
      ],
      "keypoint": "One domain password policy from the domain-linked GPO; FGPP (PSOs) for users or global groups, lowest precedence wins. Entra Password Protection: proxy on member servers, DC agent on every DC (restart), audit then enforce.",
      "code": "New-ADFineGrainedPasswordPolicy -Name 'PSO-Admins' -Precedence 10 -MinPasswordLength 16 -ComplexityEnabled $true -LockoutThreshold 5 -LockoutDuration '00:30:00' -LockoutObservationWindow '00:30:00' -MaxPasswordAge '60.00:00:00'\nAdd-ADFineGrainedPasswordPolicySubject -Identity 'PSO-Admins' -Subjects 'Tier0-Admins'\nGet-ADUserResultantPasswordPolicy -Identity adm-anna",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Creates a PSO with a 16-character minimum, lockout after five bad attempts and precedence 10."
        },
        {
          "line": 2,
          "text": "Applies the PSO to the global security group Tier0-Admins."
        },
        {
          "line": 3,
          "text": "Shows which PSO actually applies to one admin account."
        }
      ],
      "learnLinks": [
        {
          "title": "Configure fine-grained password policies for AD DS",
          "url": "https://learn.microsoft.com/windows-server/identity/ad-ds/get-started/adac/fine-grained-password-policies"
        },
        {
          "title": "Enforce on-premises Microsoft Entra Password Protection",
          "url": "https://learn.microsoft.com/entra/identity/authentication/concept-password-ban-bad-on-premises"
        },
        {
          "title": "Plan and deploy on-premises Microsoft Entra Password Protection",
          "url": "https://learn.microsoft.com/entra/identity/authentication/howto-password-ban-bad-on-premises-deploy"
        }
      ]
    },
    {
      "title": "Protected Accounts and Authentication Protocols",
      "paragraphs": [
        "<h4>Protected Users group</h4>",
        "Members of <strong>Protected Users</strong> get non-configurable protections when they sign in to Windows Server 2012 R2 or later hosts and DCs (domain functional level 2012 R2 or later for the DC-side protections):",
        "<ul><li>No NTLM authentication, no Digest or CredSSP credential caching, no cached logon verifier (no offline sign-in).</li><li>Kerberos does not use DES or RC4 for pre-authentication, and the account cannot be delegated (constrained or unconstrained).</li><li>The TGT lifetime is <strong>240 minutes</strong> and cannot be renewed past that.</li></ul>",
        "Add privileged human accounts; never add service or computer accounts, which break. Test first, and keep one break-glass admin outside the group.",
        "<h4>Authentication policies and silos</h4>",
        "<ul class=\"topic-bullets\"><li>An <strong>authentication policy</strong> sets the TGT lifetime and access-control conditions (for example, a user may get a TGT only from listed devices).</li><li>An <strong>authentication policy silo</strong> groups users, computers and service accounts and applies a policy to them, so that Tier 0 admins can sign in only to Tier 0 hosts.</li><li>They need DFL 2012 R2 or later, and Kerberos armoring/claims support enabled on DCs and clients.</li><li>Create them in Active Directory Administrative Center or with <code>New-ADAuthenticationPolicy</code> and <code>New-ADAuthenticationPolicySilo</code>.</li></ul>",
        "<figure class=\"topic-fig\"><img src=\"quiz_images/learn/kerberos-exchanges.gif\" alt=\"Diagram of the three Kerberos exchanges between a client, the KDC and a server: AS request and reply, TGS request and reply, and AP request and reply.\" loading=\"lazy\" style=\"display:block;max-width:100%;max-height:560px;width:auto;height:auto;margin:0 auto;border-radius:4px;background:#fff\"><figcaption>The three Kerberos exchanges: AS (get a TGT), TGS (get a service ticket) and AP (present it to the server). Authentication policies control the TGT and service tickets.<br>Image source: <a href=\"https://learn.microsoft.com/windows-server/identity/ad-ds/manage/how-to-configure-protected-accounts\" target=\"_blank\" rel=\"noopener noreferrer\">How to configure protected accounts</a> (Microsoft Learn)</figcaption></figure>",
        "<h4>Account security options</h4>",
        "<ul><li><strong>Account is sensitive and cannot be delegated</strong>: stops any service from impersonating the account (set it on all admin accounts).</li><li><strong>Smart card is required for interactive logon</strong>: the password is replaced by a random one that users never type.</li><li><strong>This account supports Kerberos AES 128/256 bit encryption</strong>, and avoid <em>Use only DES</em>, <em>Do not require Kerberos preauthentication</em>, <em>Store password using reversible encryption</em> and <em>Password never expires</em> on user accounts.</li></ul>",
        "<h4>NTLM and Kerberos</h4>",
        "<ol><li><strong>Audit</strong>: enable <em>Network security: Restrict NTLM: Audit NTLM authentication in this domain</em> (on DCs) and <em>Audit incoming NTLM traffic</em>; read <em>Applications and Services Logs/Microsoft/Windows/NTLM/Operational</em>.</li><li>Raise <em>Network security: LAN Manager authentication level</em> to send NTLMv2 only and refuse LM and NTLM (NTLMv1).</li><li><strong>Restrict</strong>: set <em>Restrict NTLM: NTLM authentication in this domain</em> to deny, with <em>Add server exceptions in this domain</em> for apps that still need it. On Windows Server 2025 the SMB client can also block NTLM for outbound connections.</li></ol>",
        "For Kerberos, use <em>Network security: Configure encryption types allowed for Kerberos</em> to allow AES only once accounts have AES keys. Windows Server 2025 DCs no longer issue RC4 TGTs; find RC4 use in DC security events before removing it."
      ],
      "keypoint": "Protected Users: no NTLM, no DES/RC4, no delegation, no cached credentials, 240-minute TGT; humans only. Silos limit where admins can sign in. NTLM: audit, then restrict with exceptions; prefer Kerberos AES.",
      "code": "Add-ADGroupMember -Identity 'Protected Users' -Members adm-anna\nSet-ADUser adm-anna -AccountNotDelegated $true -SmartcardLogonRequired $true\nNew-ADAuthenticationPolicy -Name 'Tier0-Policy' -UserTGTLifetimeMins 240 -Enforce",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Adds an administrator account to Protected Users."
        },
        {
          "line": 2,
          "text": "Sets \"Account is sensitive and cannot be delegated\" and requires a smart card for interactive logon."
        },
        {
          "line": 3,
          "text": "Creates an enforced authentication policy with a 240-minute TGT lifetime for later use in a silo."
        }
      ],
      "learnLinks": [
        {
          "title": "Protected Users security group",
          "url": "https://learn.microsoft.com/windows-server/security/credentials-protection-and-management/protected-users-security-group"
        },
        {
          "title": "Configure protected accounts",
          "url": "https://learn.microsoft.com/windows-server/identity/ad-ds/manage/how-to-configure-protected-accounts"
        },
        {
          "title": "NTLM overview",
          "url": "https://learn.microsoft.com/windows-server/security/kerberos/ntlm-overview"
        }
      ]
    },
    {
      "title": "Hardening Domain Controllers, Admin Groups and AD Delegation",
      "paragraphs": [
        "<h4>Hardening and restricting access to DCs</h4>",
        "<ul><li>Run DCs on <strong>Server Core</strong> with only AD DS, DNS and the agents you need; no web browsing, no other applications.</li><li>Physically secure them; in branch offices use an <strong>RODC</strong>, and <strong>BitLocker with TPM</strong> on DC volumes.</li><li>Allow administration only from <strong>Privileged Access Workstations or jump servers</strong>: grant <em>Allow log on through Remote Desktop Services</em> to a small admin group only and add Windows Firewall rules (through a GPO linked to the Domain Controllers OU) that permit RDP and management ports only from those hosts.</li><li>Patch DCs promptly, apply the domain controller security baseline (OSConfig <em>DomainController</em> scenario or GPO baseline) and monitor them with Microsoft Defender for Identity.</li></ul>",
        "<h4>Built-in administrative groups</h4>",
        "<ul><li>Keep <strong>Enterprise Admins</strong> and <strong>Schema Admins</strong> empty except while doing a task that needs them.</li><li>Use <strong>Domain Admins</strong> only for DC and forest-level work. Through a GPO on member servers and workstations, deny DA and EA members <em>Access this computer from the network</em>, <em>Log on as a batch job</em>, <em>Log on as a service</em>, <em>Log on locally</em> and <em>Log on through Remote Desktop Services</em>.</li><li>For the built-in <strong>Administrator</strong> account: set <em>Account is sensitive and cannot be delegated</em> and <em>Smart card is required for interactive logon</em>, and audit its use.</li><li>Avoid using Account Operators, Server Operators, Backup Operators and Print Operators; they have powerful rights on DCs.</li></ul>",
        "<h4>AdminSDHolder and SDProp</h4>",
        "Members of protected groups (Administrators, Domain Admins, Enterprise Admins, Schema Admins, Account/Server/Backup/Print Operators, Key Admins and others, plus the krbtgt account) get <code>adminCount=1</code>.",
        "<ul class=\"topic-bullets\"><li>Every <strong>60 minutes</strong>, the <strong>SDProp</strong> process on the <strong>PDC emulator</strong> overwrites their permissions with the ACL of the <code>AdminSDHolder</code> object and disables inheritance.</li><li>That is why OU delegations (for example, help-desk password reset) do not work on those accounts.</li><li>Edit AdminSDHolder only with great care.</li></ul>",
        "<h4>Delegating AD administration</h4>",
        "Use the <strong>Delegation of Control Wizard</strong> on an OU (Active Directory Users and Computers) or <code>dsacls</code> to grant a group specific tasks, such as <em>Reset user passwords and force password change at next logon</em> or <em>Create, delete, and manage user accounts</em>. Delegate to groups, at the lowest OU that covers the objects, never at the domain root unless required. Review delegations with the OU's Advanced Security Settings or <code>dsacls</code>."
      ],
      "keypoint": "DCs: Server Core, RODC/BitLocker at branches, admin only from PAWs/jump servers via user rights and firewall GPO. Keep EA/SA empty, deny DA logons on lower tiers. SDProp on the PDC emulator resets protected accounts every 60 minutes, so OU delegations do not reach them.",
      "code": "dsacls 'OU=Staff,DC=contoso,DC=com' /I:S /G 'CONTOSO\\HelpDesk:CA;Reset Password;user'\nGet-ADUser -LDAPFilter '(adminCount=1)' | Select-Object Name\nGet-ADGroupMember 'Enterprise Admins'",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Grants the HelpDesk group the Reset Password extended right on user objects below the Staff OU."
        },
        {
          "line": 2,
          "text": "Lists users currently or formerly protected by AdminSDHolder."
        },
        {
          "line": 3,
          "text": "Checks that Enterprise Admins is empty or contains only the expected break-glass account."
        }
      ],
      "learnLinks": [
        {
          "title": "Securing domain controllers against attack",
          "url": "https://learn.microsoft.com/windows-server/identity/ad-ds/plan/security-best-practices/securing-domain-controllers-against-attack"
        },
        {
          "title": "Appendix C: Protected accounts and groups in Active Directory",
          "url": "https://learn.microsoft.com/windows-server/identity/ad-ds/plan/security-best-practices/appendix-c--protected-accounts-and-groups-in-active-directory"
        },
        {
          "title": "Perform Windows Server secure administration (training module)",
          "url": "https://learn.microsoft.com/training/modules/perform-windows-server-secure-administration/"
        }
      ]
    }
  ],
  "knowledgeChecks": [
    [
      {
        "q": "You must deploy the same exploit protection settings to 30 servers. Which cmdlet creates the file that Group Policy will use?",
        "opts": [
          [
            "A",
            "Set-ProcessMitigation -System"
          ],
          [
            "B",
            "Get-ProcessMitigation -RegistryConfigFilePath"
          ],
          [
            "C",
            "Set-MpPreference"
          ],
          [
            "D",
            "Get-MpComputerStatus"
          ]
        ],
        "ans": "B",
        "explain": "Get-ProcessMitigation -RegistryConfigFilePath exports the current settings to XML; the GPO \"Use a common set of exploit protection settings\" points at that file."
      },
      {
        "q": "Which SmartScreen option stops users from running an unrecognized app after seeing the warning?",
        "opts": [
          [
            "A",
            "Warn"
          ],
          [
            "B",
            "Disabled"
          ],
          [
            "C",
            "Not configured"
          ],
          [
            "D",
            "Warn and prevent bypass"
          ]
        ],
        "ans": "D",
        "explain": "Warn and prevent bypass shows the warning and gives no option to continue; Warn lets the user click through."
      }
    ],
    [
      {
        "q": "An App Control policy is in audit mode. Which event ID shows a file that would have been blocked?",
        "opts": [
          [
            "A",
            "3076"
          ],
          [
            "B",
            "3077"
          ],
          [
            "C",
            "4625"
          ],
          [
            "D",
            "4769"
          ]
        ],
        "ans": "A",
        "explain": "Event 3076 is the audit-mode event; 3077 is logged when an enforced policy blocks a file."
      },
      {
        "q": "On which server type is Credential Guard not recommended because it adds no protection?",
        "opts": [
          [
            "A",
            "Remote Desktop Session Host"
          ],
          [
            "B",
            "File server"
          ],
          [
            "C",
            "Domain controller"
          ],
          [
            "D",
            "Hyper-V host"
          ]
        ],
        "ans": "C",
        "explain": "Credentials on a DC are stored in the AD database, not in LSA memory alone, so Credential Guard adds no protection there."
      }
    ],
    [
      {
        "q": "Which OSConfig scenario do you apply to a domain-joined Windows Server 2025 file server?",
        "opts": [
          [
            "A",
            "SecurityBaseline/WindowsServer/2025/WorkgroupMember"
          ],
          [
            "B",
            "SecuredCore"
          ],
          [
            "C",
            "SecurityBaseline/WindowsServer/2025/MemberServer"
          ],
          [
            "D",
            "SecurityBaseline/WindowsServer/2025/DomainController"
          ]
        ],
        "ans": "C",
        "explain": "MemberServer is the baseline for domain-joined servers that are not DCs."
      },
      {
        "q": "An admin changes a setting that an OSConfig baseline manages, and the value reverts shortly afterwards. What causes this?",
        "opts": [
          [
            "A",
            "Drift control"
          ],
          [
            "B",
            "Group Policy loopback processing"
          ],
          [
            "C",
            "The Windows Update agent"
          ],
          [
            "D",
            "SDProp"
          ]
        ],
        "ans": "A",
        "explain": "OSConfig drift control restores managed settings to the desired value; customize the baseline instead of editing the setting directly."
      }
    ],
    [
      {
        "q": "You configured Windows LAPS policy but no passwords appear in AD. The schema is extended and permissions are set. What is the most likely cause?",
        "opts": [
          [
            "A",
            "The password length is below 14"
          ],
          [
            "B",
            "Credential Guard is enabled"
          ],
          [
            "C",
            "The DFL is 2016"
          ],
          [
            "D",
            "The backup directory setting is still Disabled"
          ]
        ],
        "ans": "D",
        "explain": "The default backup directory is Disabled, so Windows LAPS does not manage or back up the password until you choose Active Directory or Entra ID."
      },
      {
        "q": "What is the default Windows LAPS password age?",
        "opts": [
          [
            "A",
            "14 days"
          ],
          [
            "B",
            "30 days"
          ],
          [
            "C",
            "60 days"
          ],
          [
            "D",
            "365 days"
          ]
        ],
        "ans": "B",
        "explain": "PasswordAgeDays defaults to 30 days; the maximum is 365."
      }
    ],
    [
      {
        "q": "Which Defender for Servers plan includes file integrity monitoring and just-in-time VM access?",
        "opts": [
          [
            "A",
            "Plan 1"
          ],
          [
            "B",
            "Plan 2"
          ],
          [
            "C",
            "Foundational CSPM"
          ],
          [
            "D",
            "Defender for Endpoint P1"
          ]
        ],
        "ans": "B",
        "explain": "FIM, JIT, agentless scanning and the 500 MB data ingestion benefit are Plan 2 features."
      },
      {
        "q": "During a domain isolation pilot you must not break any traffic. How should the connection security rule be set?",
        "opts": [
          [
            "A",
            "Require inbound and outbound"
          ],
          [
            "B",
            "Require inbound, Request outbound"
          ],
          [
            "C",
            "Request inbound and outbound"
          ],
          [
            "D",
            "No authentication"
          ]
        ],
        "ans": "C",
        "explain": "Request authenticates when possible but still allows unauthenticated traffic; change inbound to Require after the pilot."
      }
    ],
    [
      {
        "q": "To which objects can you apply a Password Settings Object?",
        "opts": [
          [
            "A",
            "Users and global security groups"
          ],
          [
            "B",
            "Organizational units"
          ],
          [
            "C",
            "Computer accounts only"
          ],
          [
            "D",
            "Domain local groups only"
          ]
        ],
        "ans": "A",
        "explain": "PSOs apply to user objects and global security groups. They cannot be linked to OUs."
      },
      {
        "q": "Where must you install the Microsoft Entra Password Protection proxy service?",
        "opts": [
          [
            "A",
            "On every DC"
          ],
          [
            "B",
            "On an RODC in the perimeter"
          ],
          [
            "C",
            "On the Entra Connect server only"
          ],
          [
            "D",
            "On a domain-joined member server with internet access"
          ]
        ],
        "ans": "D",
        "explain": "The proxy runs on member servers that can reach Entra ID; the DC agent goes on each DC."
      }
    ],
    [
      {
        "q": "What is the TGT lifetime for members of Protected Users?",
        "opts": [
          [
            "A",
            "10 hours"
          ],
          [
            "B",
            "7 days"
          ],
          [
            "C",
            "240 minutes"
          ],
          [
            "D",
            "60 minutes"
          ]
        ],
        "ans": "C",
        "explain": "Protected Users members get a non-renewable 240-minute (4-hour) TGT."
      },
      {
        "q": "Which account option prevents any service from impersonating an admin account through Kerberos delegation?",
        "opts": [
          [
            "A",
            "Password never expires"
          ],
          [
            "B",
            "Account is sensitive and cannot be delegated"
          ],
          [
            "C",
            "Do not require Kerberos preauthentication"
          ],
          [
            "D",
            "Store password using reversible encryption"
          ]
        ],
        "ans": "B",
        "explain": "The sensitive-account flag blocks delegation of that account; the other options weaken security."
      }
    ],
    [
      {
        "q": "Which DC runs SDProp to reapply the AdminSDHolder permissions?",
        "opts": [
          [
            "A",
            "The schema master"
          ],
          [
            "B",
            "The RID master"
          ],
          [
            "C",
            "Every global catalog"
          ],
          [
            "D",
            "The PDC emulator"
          ]
        ],
        "ans": "D",
        "explain": "SDProp runs on the PDC emulator, every 60 minutes by default."
      },
      {
        "q": "You need help-desk staff to reset passwords for users in the Staff OU only. What should you use?",
        "opts": [
          [
            "A",
            "The Delegation of Control Wizard on the Staff OU"
          ],
          [
            "B",
            "Add help desk to Account Operators"
          ],
          [
            "C",
            "Add help desk to Domain Admins"
          ],
          [
            "D",
            "Edit AdminSDHolder"
          ]
        ],
        "ans": "A",
        "explain": "Delegating the reset-password task on the OU gives exactly the needed right with least privilege."
      }
    ]
  ],
  "numbers": [
    {
      "concept": "Windows LAPS password age (default)",
      "value": "30 days",
      "meaning": "How often the managed local admin password rotates.",
      "exam": "Range 1 (AD backup) or 7 (Entra backup) to 365 days.",
      "source": "https://learn.microsoft.com/windows-server/identity/laps/laps-management-policy-settings"
    },
    {
      "concept": "Windows LAPS password length (default)",
      "value": "14 characters",
      "meaning": "Length of the generated password.",
      "exam": "Configurable from 8 to 64 characters.",
      "source": "https://learn.microsoft.com/windows-server/identity/laps/laps-management-policy-settings"
    },
    {
      "concept": "LAPS post-authentication reset delay (default)",
      "value": "24 hours",
      "meaning": "After someone uses the managed password, the post-authentication action runs after this delay.",
      "exam": "Default action 3 resets the password and signs out the managed account.",
      "source": "https://learn.microsoft.com/windows-server/identity/laps/laps-management-policy-settings"
    },
    {
      "concept": "Protected Users TGT lifetime",
      "value": "240 minutes",
      "meaning": "Kerberos TGTs for Protected Users members last four hours and are not renewed beyond that.",
      "exam": "Admins must re-authenticate after four hours; use an authentication policy for a different value.",
      "source": "https://learn.microsoft.com/windows-server/security/credentials-protection-and-management/protected-users-security-group"
    },
    {
      "concept": "SDProp interval",
      "value": "60 minutes",
      "meaning": "How often the PDC emulator reapplies the AdminSDHolder ACL to protected accounts.",
      "exam": "Explains why manual permission changes on admin accounts disappear.",
      "source": "https://learn.microsoft.com/windows-server/identity/ad-ds/plan/security-best-practices/appendix-c--protected-accounts-and-groups-in-active-directory"
    },
    {
      "concept": "OSConfig baseline local admin password",
      "value": "14 characters minimum",
      "meaning": "After a member or workgroup baseline is applied, local account passwords must be complex and at least 14 characters.",
      "exam": "Domain accounts still follow the domain policy.",
      "source": "https://learn.microsoft.com/windows-server/security/osconfig/osconfig-how-to-configure-security-baselines"
    },
    {
      "concept": "Defender for Servers Plan 2 data ingestion benefit",
      "value": "500 MB per node per day",
      "meaning": "Free Log Analytics ingestion for specific security data types (for example SecurityEvent) when Plan 2 is enabled on the workspace the machines report to.",
      "exam": "A Plan 2 feature, not included in Plan 1.",
      "caveat": "The allowance is pooled: machines x 500 MB per day across the subscription, not enforced per machine. Only eligible security tables count.",
      "source": "https://learn.microsoft.com/azure/defender-for-cloud/data-ingestion-benefit"
    }
  ],
  "numbersConfused": [
    {
      "a": "240 minutes — Protected Users TGT lifetime",
      "b": "24 hours — LAPS post-authentication reset delay",
      "tip": "Four hours limits an admin ticket; one day is the grace time before LAPS rotates a password that was used."
    },
    {
      "a": "Event 3076 — App Control audit",
      "b": "Event 3077 — App Control block",
      "tip": "The lower number (6) is the \"would have blocked\" warning; the higher number (7) is the real block."
    }
  ],
  "learnLabs": [
    {
      "title": "Hardening Windows Server",
      "url": "https://learn.microsoft.com/training/modules/harden-windows-server/"
    },
    {
      "title": "Manage security in Active Directory",
      "url": "https://learn.microsoft.com/training/modules/manage-security-active-directory/"
    },
    {
      "title": "Secure Windows Server user accounts",
      "url": "https://learn.microsoft.com/training/modules/secure-windows-server-user-accounts/"
    }
  ],
  "scenarios": [
    [
      "A legacy line-of-business app crashes when you turn on mandatory ASLR for all processes. You must protect the rest of the server. What do you do?",
      "Keep the system mitigations on and add a program setting for the app executable that turns off (or audits) mandatory ASLR, then export and redeploy the XML through Group Policy."
    ],
    [
      "After upgrading Hyper-V hosts to Windows Server 2025, live migration started from a remote management server fails. Credential Guard is enabled. What should you change?",
      "Configure live migration to use Kerberos and set up constrained delegation on the host computer accounts, because Credential Guard blocks CredSSP single sign-on."
    ],
    [
      "Auditors require that every server has a different local administrator password and that help desk can read it only for servers. How do you deliver this?",
      "Deploy Windows LAPS with AD backup: extend the schema, set self-permission on the server OUs, set the backup directory to Active Directory, and make a help-desk group an authorized password decryptor or grant read permission on the server OUs."
    ],
    [
      "Users keep choosing passwords like \"Contoso2026!\". You need to block them on-premises without internet access on DCs. What do you deploy?",
      "Microsoft Entra Password Protection with a custom banned list containing the company name: proxy services on two member servers, the DC agent on every DC, start in Audit mode, then switch to Enforced."
    ],
    [
      "A former Domain Admin was removed from the group, but the help desk still cannot reset his password even though they have delegated rights on his OU. Why, and what do you do?",
      "His account still has adminCount=1 and inheritance disabled from SDProp. Clear adminCount and re-enable inheritance on the account so the OU delegation applies."
    ]
  ],
  "labs": [
    {
      "type": "click-match",
      "id": "ch6-lab-feature-match",
      "title": "Match the Requirement to the Security Feature",
      "instructions": "Click a requirement, then click the feature that meets it.",
      "categories": [
        "Credential Guard",
        "App Control for Business",
        "Windows LAPS",
        "Protected Users",
        "Exploit protection"
      ],
      "items": [
        {
          "text": "Isolate NTLM hashes and Kerberos TGTs with VBS",
          "category": "Credential Guard"
        },
        {
          "text": "Allow only signed line-of-business apps to run",
          "category": "App Control for Business"
        },
        {
          "text": "Unique rotating local admin password per server",
          "category": "Windows LAPS"
        },
        {
          "text": "Stop NTLM and delegation for an admin account",
          "category": "Protected Users"
        },
        {
          "text": "Force DEP and SEHOP for every process",
          "category": "Exploit protection"
        }
      ]
    },
    {
      "type": "click-order",
      "id": "ch6-lab-laps-order",
      "title": "Order the Windows LAPS Deployment with AD Backup",
      "instructions": "Put the steps in the order you perform them.",
      "items": [
        "Retrieve a password with Get-LapsADPassword",
        "Set the backup directory to Active Directory in a GPO",
        "Run Update-LapsADSchema",
        "Run Set-LapsADComputerSelfPermission on the server OU"
      ],
      "answer": [
        "Run Update-LapsADSchema",
        "Run Set-LapsADComputerSelfPermission on the server OU",
        "Set the backup directory to Active Directory in a GPO",
        "Retrieve a password with Get-LapsADPassword"
      ]
    },
    {
      "type": "fill-blank",
      "id": "ch6-lab-security-terms",
      "title": "Security Terms Fill-In",
      "instructions": "Type the missing term.",
      "questions": [
        {
          "prompt": "Fine-grained password policies are stored as Password Settings _____.",
          "answer": "objects"
        },
        {
          "prompt": "The object whose ACL SDProp copies to protected accounts is called _____.",
          "answer": "AdminSDHolder"
        },
        {
          "prompt": "An App Control policy that extends a base policy is a _____ policy.",
          "answer": "supplemental"
        },
        {
          "prompt": "Members of the Protected _____ group cannot authenticate with NTLM.",
          "answer": "Users"
        }
      ]
    }
  ],
  "flashcards": [
    {
      "term": "Exploit protection",
      "def": "Built-in process mitigations (DEP, CFG, ASLR, SEHOP and per-program options) configured as system or program settings, with an audit mode.",
      "notes": "Export with Get-ProcessMitigation -RegistryConfigFilePath; deploy with the GPO \"Use a common set of exploit protection settings\"."
    },
    {
      "term": "SmartScreen: Warn and prevent bypass",
      "def": "Group Policy option that shows the SmartScreen warning for unknown or malicious apps and gives the user no way to continue."
    },
    {
      "term": "App Control for Business",
      "def": "Allowlisting technology (formerly WDAC) that lets only trusted code run; audit mode logs event 3076, enforcement logs 3077.",
      "learnModule": {
        "title": "Hardening Windows Server",
        "url": "https://learn.microsoft.com/training/modules/harden-windows-server/"
      }
    },
    {
      "term": "Supplemental policy",
      "def": "App Control policy that expands one base policy, which must allow supplemental policies (option 17). Base plus supplemental is a union."
    },
    {
      "term": "Credential Guard",
      "def": "VBS-based isolation of LSA secrets that blocks pass-the-hash and pass-the-ticket; default on WS2025 members that meet requirements, not recommended on DCs.",
      "learnModule": {
        "title": "Secure Windows Server user accounts",
        "url": "https://learn.microsoft.com/training/modules/secure-windows-server-user-accounts/"
      }
    },
    {
      "term": "OSConfig",
      "def": "Windows Server 2025 security configuration stack that applies role-aware baselines with drift control through PowerShell, Azure Policy machine configuration or other tools."
    },
    {
      "term": "Windows LAPS",
      "def": "Built-in solution that randomizes, rotates and backs up a local admin (or DSRM) password to AD or Entra ID.",
      "notes": "Defaults: 30 days, 14 characters, backup directory Disabled."
    },
    {
      "term": "Defender for Servers Plan 2",
      "def": "Adds file integrity monitoring, JIT VM access, agentless scanning and a 500 MB per day ingestion benefit to the Plan 1 Defender for Endpoint integration."
    },
    {
      "term": "Domain isolation",
      "def": "IPsec connection security rules that require domain members to authenticate (Kerberos V5) before they can communicate with protected computers."
    },
    {
      "term": "PSO",
      "def": "Password Settings Object for a fine-grained password policy, applied to users or global security groups; lowest Precedence wins.",
      "learnModule": {
        "title": "Manage security in Active Directory",
        "url": "https://learn.microsoft.com/training/modules/manage-security-active-directory/"
      }
    },
    {
      "term": "Protected Users",
      "def": "Global security group whose members cannot use NTLM, DES/RC4 pre-authentication, delegation or cached credentials and get a 240-minute TGT."
    },
    {
      "term": "Authentication policy silo",
      "def": "Container that applies an authentication policy to users, computers and service accounts to restrict where privileged accounts can sign in."
    },
    {
      "term": "AdminSDHolder",
      "def": "Object whose ACL SDProp copies to protected accounts and groups every 60 minutes, disabling inheritance on them."
    }
  ],
  "quiz": [
    {
      "q": "Which exploit protection level applies only to one named executable?",
      "opts": [
        "System settings",
        "Program settings",
        "Kernel settings",
        "Profile settings"
      ],
      "ans": 1,
      "topicIdx": 0,
      "exp": "Program settings target one executable and override the system values for it."
    },
    {
      "q": "If two App Control base policies are active on a server, when does a file run?",
      "opts": [
        "When either policy allows it",
        "When the newest policy allows it",
        "Always, because base policies are audit-only",
        "Only when both policies allow it"
      ],
      "ans": 3,
      "topicIdx": 1,
      "exp": "Multiple base policies intersect: the file must be allowed by every base policy."
    },
    {
      "q": "Which tool keeps OSConfig baseline settings from being changed by other tools?",
      "opts": [
        "Drift control",
        "Policy Analyzer",
        "LGPO.exe",
        "Resultant Set of Policy"
      ],
      "ans": 0,
      "topicIdx": 2,
      "exp": "Drift control restores OSConfig-managed settings automatically."
    },
    {
      "q": "What is the default value of the Windows LAPS backup directory setting?",
      "opts": [
        "Active Directory",
        "Microsoft Entra ID",
        "Disabled",
        "Both directories"
      ],
      "ans": 2,
      "topicIdx": 3,
      "exp": "It defaults to Disabled, so a backup target must be chosen."
    },
    {
      "q": "How are on-premises Windows servers brought under Defender for Servers Plan 2?",
      "opts": [
        "By installing MMA",
        "As Azure Arc-enabled servers",
        "With a site-to-site VPN only",
        "By joining them to Microsoft Entra Domain Services"
      ],
      "ans": 1,
      "topicIdx": 4,
      "exp": "Azure Arc projects the servers into Azure so Defender for Cloud can apply the plan."
    },
    {
      "q": "Two PSOs apply to a user through groups, with precedence 20 and 5. Which one wins?",
      "opts": [
        "Precedence 5",
        "Precedence 20",
        "The newest one",
        "Neither; the domain policy applies"
      ],
      "ans": 0,
      "topicIdx": 5,
      "exp": "The PSO with the lowest precedence number wins."
    },
    {
      "q": "Which log shows NTLM audit events?",
      "opts": [
        "Security log, event 4624 only",
        "System log",
        "CodeIntegrity/Operational",
        "Microsoft/Windows/NTLM/Operational"
      ],
      "ans": 3,
      "topicIdx": 6,
      "exp": "NTLM audit policies write to Applications and Services Logs/Microsoft/Windows/NTLM/Operational."
    },
    {
      "q": "Which groups should normally be kept empty?",
      "opts": [
        "Domain Users and Domain Computers",
        "Protected Users and Remote Desktop Users",
        "Enterprise Admins and Schema Admins",
        "DnsAdmins and Event Log Readers"
      ],
      "ans": 2,
      "topicIdx": 7,
      "exp": "Forest-wide admin groups should be populated only while a task needs them."
    }
  ],
  "practice": [
    {
      "q": "Contoso has tested a set of exploit protection mitigations on APP01. You must apply exactly the same settings to 50 application servers with the least administrative effort. What should you do first?",
      "o": [
        "Export the settings from APP01 by running Get-ProcessMitigation with -RegistryConfigFilePath",
        "Run Set-ProcessMitigation -System on each server",
        "Create an App Control for Business base policy on APP01",
        "Enable Credential Guard by using Group Policy"
      ],
      "a": "A",
      "e": "The exported XML is what the Group Policy setting \"Use a common set of exploit protection settings\" deploys to every server, so exporting comes first.",
      "w": {
        "B": "Running a command on 50 servers by hand is more work and easy to get wrong.",
        "C": "App Control is an allowlist, not the exploit mitigation configuration.",
        "D": "Credential Guard protects credentials and does not carry exploit settings."
      }
    },
    {
      "q": "Fabrikam users on Remote Desktop Session Hosts run files downloaded from the internet. When SmartScreen flags an unrecognized app, users must not be able to run it anyway. How should you configure the Explorer SmartScreen policy?",
      "o": [
        "Enabled with Warn",
        "Enabled with Warn and prevent bypass",
        "Disabled",
        "Not configured, and enable User Account Control"
      ],
      "a": "B",
      "e": "Warn and prevent bypass shows the warning without the option to run the app.",
      "w": {
        "A": "Warn lets the user choose to run the app after the warning.",
        "C": "Disabling SmartScreen removes the reputation check altogether.",
        "D": "UAC prompts for elevation and does not check app reputation."
      }
    },
    {
      "q": "You plan to enforce an App Control for Business policy on file servers. You must first find out which binaries would be blocked without affecting users. What should you do?",
      "o": [
        "Deploy the policy in enforcement mode and monitor event 3077",
        "Enable exploit protection audit mode",
        "Deploy the policy in audit mode and review event 3076",
        "Run Get-ProcessMitigation on each file server"
      ],
      "a": "C",
      "e": "Audit mode blocks nothing and logs event 3076 for each file the policy would block, which you can turn into rules.",
      "w": {
        "A": "Enforcement would block files and affect users during the test.",
        "B": "Exploit protection audit mode logs memory mitigations, not app allowlisting decisions.",
        "D": "That cmdlet reports exploit mitigation settings, not App Control results."
      }
    },
    {
      "q": "Contoso has an enforced App Control base policy on all servers. A new monitoring agent must run on 12 servers only, and the base policy must not be edited for each new tool. Which two actions should you perform? (Choose two.)",
      "o": [
        "Create a policy for the agent and convert it with Set-CIPolicyIdInfo -SupplementsBasePolicyID",
        "Deploy a second base policy that allows only the agent",
        "Switch the base policy to audit mode permanently",
        "Make sure the base policy has the Enabled:Allow Supplemental Policies rule option",
        "Add the agent folder to the Microsoft Defender Antivirus exclusions"
      ],
      "a": "AD",
      "e": "A supplemental policy linked to the base GUID adds the agent rules on just the servers that receive it. The base must carry the Allow Supplemental Policies option, or Windows ignores the supplemental.",
      "w": {
        "B": "A second base policy intersects with the first, so the agent would still be blocked by the original base.",
        "C": "Permanent audit mode removes the protection everywhere.",
        "E": "Antivirus exclusions do not change App Control decisions."
      }
    },
    {
      "q": "After you upgrade a Hyper-V cluster to Windows Server 2025, live migrations started from an admin server fail with an authentication error. Credential Guard is enabled on the hosts, and live migration uses CredSSP. What should you do?",
      "o": [
        "Disable Secure Boot on the hosts",
        "Add the hosts to the Protected Users group",
        "Raise the domain functional level",
        "Configure Kerberos authentication with constrained delegation for live migration"
      ],
      "a": "D",
      "e": "Credential Guard blocks CredSSP single sign-on. Kerberos with constrained delegation on the host computer accounts lets live migration work while keeping credentials isolated.",
      "w": {
        "A": "Turning off Secure Boot weakens VBS and does not fix CredSSP.",
        "B": "Computer accounts must never be added to Protected Users, and it blocks delegation anyway.",
        "C": "The functional level does not change how CredSSP behaves with Credential Guard."
      }
    },
    {
      "q": "Contoso plans to turn on Credential Guard by Group Policy for all Windows Server 2025 servers. For which servers should the policy be excluded because Credential Guard brings no added protection there?",
      "o": [
        "Domain controllers",
        "Remote Desktop Session Hosts",
        "Hyper-V hosts",
        "SQL Server member servers"
      ],
      "a": "A",
      "e": "On a DC the secrets live in the AD database, which Credential Guard does not protect, so Microsoft does not recommend it there.",
      "w": {
        "B": "RDS hosts hold many user credentials in memory and benefit strongly.",
        "C": "Hyper-V hosts benefit; you only adjust live migration authentication.",
        "D": "Member servers running SQL Server gain protection for signed-in admin credentials."
      }
    },
    {
      "q": "You are applying the Windows Server 2025 security baseline with OSConfig to a domain-joined server that is not a domain controller. Which scenario name should you use?",
      "o": [
        "SecurityBaseline/WindowsServer/2025/WorkgroupMember",
        "SecurityBaseline/WindowsServer/2025/MemberServer",
        "SecuredCore",
        "Defender/Antivirus/WindowsServer/2025"
      ],
      "a": "B",
      "e": "MemberServer is the role-specific baseline for domain-joined servers.",
      "w": {
        "A": "WorkgroupMember is for servers that are not domain joined.",
        "C": "SecuredCore configures hardware-backed protections, not the full OS baseline.",
        "D": "That scenario covers only Microsoft Defender Antivirus settings."
      }
    },
    {
      "q": "An OSConfig member server baseline sets AuditDetailedFileShare to 2. Your auditors need the value 3, and the setting must stay protected from drift. What should you do?",
      "o": [
        "Change the value in a GPO linked to the server OU",
        "Remove the baseline and configure audit policy manually",
        "Run Set-OSConfigDesiredConfiguration for the scenario with -Setting AuditDetailedFileShare -Value 3",
        "Edit the registry on each server and restart"
      ],
      "a": "C",
      "e": "Customizing the setting through OSConfig changes the desired value while drift control keeps protecting it.",
      "w": {
        "A": "Managing the same setting from a GPO with a different value causes a conflict with OSConfig drift control.",
        "B": "Removing the baseline drops drift protection for every other setting.",
        "D": "OSConfig reverts manual registry edits to the desired value."
      }
    },
    {
      "q": "Contoso wants Windows LAPS to back up local administrator passwords of member servers to Active Directory. The forest has never used LAPS. Which two actions must you perform? (Choose two.)",
      "o": [
        "Install the legacy LAPS MSI on every server",
        "Run Update-LapsADSchema",
        "Raise the forest functional level to Windows Server 2025",
        "Run Set-LapsADComputerSelfPermission on the OUs that contain the servers",
        "Add the servers to the Protected Users group"
      ],
      "a": "BD",
      "e": "The schema must hold the Windows LAPS attributes, and the computer accounts need permission to write their own password. After that, set the backup directory policy.",
      "w": {
        "A": "Windows LAPS is built into the OS; the legacy MSI is not needed.",
        "C": "No Windows Server 2025 functional level is required for Windows LAPS.",
        "E": "Protected Users is for human accounts and has nothing to do with LAPS."
      }
    },
    {
      "q": "A help desk engineer used the LAPS password of SRV07 this morning. Company policy requires that a used password is changed automatically within a day. Which Windows LAPS settings control this?",
      "o": [
        "PasswordComplexity",
        "PasswordLength",
        "ADPasswordEncryptionPrincipal",
        "PostAuthenticationActions and PostAuthenticationResetDelay"
      ],
      "a": "D",
      "e": "After the managed account signs in, the post-authentication action (by default reset the password and sign out) runs when the reset delay expires; the default delay is 24 hours.",
      "w": {
        "A": "Complexity defines the character sets used.",
        "B": "Length defines how long new passwords are.",
        "C": "The encryption principal decides who can decrypt the stored password."
      }
    },
    {
      "q": "Only members of the group LAPS-Readers may decrypt Windows LAPS passwords stored in Active Directory. The domain functional level is Windows Server 2016. What should you configure?",
      "o": [
        "Configure authorized password decryptors (ADPasswordEncryptionPrincipal) to LAPS-Readers",
        "Add LAPS-Readers to Domain Admins",
        "Set the backup directory to Microsoft Entra ID",
        "Grant LAPS-Readers Full Control on the domain root"
      ],
      "a": "A",
      "e": "With encryption enabled, only the configured decryptor principal can read the password; the default is Domain Admins.",
      "w": {
        "B": "Domain Admins membership grants far more than needed.",
        "C": "Changing the directory does not meet the AD-based requirement.",
        "D": "Full Control on the domain root violates least privilege and does not by itself allow decryption."
      }
    },
    {
      "q": "Fabrikam needs file integrity monitoring and just-in-time VM access for Azure VMs and on-premises servers. Which configuration meets the requirement?",
      "o": [
        "Defender for Servers Plan 1 on the subscription",
        "Onboard servers directly to Defender for Endpoint without Azure Arc",
        "Install the Log Analytics agent and enable Update Management",
        "Defender for Servers Plan 2, with on-premises servers onboarded through Azure Arc"
      ],
      "a": "D",
      "e": "FIM and JIT are Plan 2 capabilities, and Azure Arc lets Defender for Cloud manage the on-premises servers.",
      "w": {
        "A": "Plan 1 provides Defender for Endpoint integration but not FIM or JIT.",
        "B": "Direct onboarding gives Plan 1 features only.",
        "C": "The Log Analytics agent is retired and Update Management is not a security plan."
      }
    },
    {
      "q": "You add on-premises Windows servers to Defender for Cloud. Which component must you deploy on each server so that Defender for Servers can manage it as an Azure resource?",
      "o": [
        "The Microsoft Entra Connect agent",
        "The Microsoft Entra Password Protection DC agent",
        "The Azure Connected Machine agent (Azure Arc)",
        "The Hyper-V integration services"
      ],
      "a": "C",
      "e": "The Connected Machine agent makes the server an Azure Arc-enabled server, which Defender for Cloud can cover with Defender for Servers.",
      "w": {
        "A": "Entra Connect synchronizes identities, not server resources.",
        "B": "That agent filters passwords on DCs only.",
        "D": "Integration services improve VM guest operation and do not connect servers to Azure."
      }
    },
    {
      "q": "Contoso is piloting domain isolation for its servers. No communication may fail during the pilot, but traffic should be authenticated whenever possible. How should you configure the connection security rule?",
      "o": [
        "InboundSecurity Require and OutboundSecurity Require",
        "InboundSecurity Request and OutboundSecurity Request",
        "InboundSecurity Require and OutboundSecurity Request",
        "An authentication exemption rule for the whole domain"
      ],
      "a": "B",
      "e": "Request in both directions tries IPsec authentication but still allows traffic that cannot authenticate, which is the safe pilot setting.",
      "w": {
        "A": "Require in both directions blocks any computer that cannot authenticate.",
        "C": "Require inbound already drops unauthenticated connections to the servers.",
        "D": "An exemption removes the authentication you are trying to pilot."
      }
    },
    {
      "q": "Service accounts in the group SvcAccts must use passwords of at least 24 characters. All other users keep the domain policy. Which two actions should you perform? (Choose two.)",
      "o": [
        "Create a Password Settings Object with a minimum length of 24",
        "Link a GPO with a 24-character minimum to the OU that contains the service accounts",
        "Apply the Password Settings Object to the SvcAccts global security group",
        "Edit the Default Domain Policy to require 24 characters",
        "Apply the Password Settings Object to the service accounts OU"
      ],
      "a": "AC",
      "e": "A fine-grained password policy is the only way to give some domain users a different password policy, and it applies to users or global groups.",
      "w": {
        "B": "Password settings in an OU-linked GPO change only local accounts on computers in that OU.",
        "D": "Editing the domain policy would affect every user.",
        "E": "PSOs cannot be applied to OUs."
      }
    },
    {
      "q": "You deploy Microsoft Entra Password Protection. Domain controllers have no internet access. Where should you install the proxy service?",
      "o": [
        "On every domain controller",
        "On a read-only domain controller in the perimeter network",
        "On the Microsoft Entra Connect server only",
        "On two domain-joined member servers that can reach the internet"
      ],
      "a": "D",
      "e": "Proxy services forward policy downloads for the DC agents, so they must run on member servers with outbound access; two give redundancy.",
      "w": {
        "A": "DCs run the DC agent, and they have no internet access here.",
        "B": "The proxy is not supported on RODCs.",
        "C": "Placing it on only one server is a single point of failure, and the Entra Connect server is not required."
      }
    },
    {
      "q": "You add an administrator account to Protected Users. The admin can no longer sign in to an old web application that uses NTLM. What is the cause?",
      "o": [
        "Protected Users members cannot authenticate with NTLM",
        "The account password expired",
        "The web server lacks a LAPS password",
        "Credential Guard is disabled on the web server"
      ],
      "a": "A",
      "e": "Protected Users blocks NTLM for its members, so the app must use Kerberos or the admin must use a different account.",
      "w": {
        "B": "Membership does not expire passwords.",
        "C": "LAPS manages local admin passwords and does not affect domain sign-ins.",
        "D": "Credential Guard on the server would not enable NTLM for a Protected Users member."
      }
    },
    {
      "q": "Contoso must stop domain admins from signing in to member servers and workstations, and allow RDP to domain controllers only from two jump servers. Which two actions should you perform? (Choose two.)",
      "o": [
        "Add Domain Admins to Protected Users",
        "Configure Deny log on rights for Domain Admins in a GPO linked to the member server and workstation OUs",
        "Create firewall rules in a GPO linked to the Domain Controllers OU that allow RDP only from the jump server addresses",
        "Remove Domain Admins from the Administrators group",
        "Install a web browser on the DCs for administration"
      ],
      "a": "BC",
      "e": "User rights assignments that deny logon keep the highly privileged accounts off lower-tier systems. Firewall rules scoped to the jump servers restrict which hosts can open RDP sessions to DCs.",
      "w": {
        "A": "Protected Users adds credential protections but does not block sign-in to member servers.",
        "D": "Removing Domain Admins from Administrators breaks domain administration.",
        "E": "Browsing on DCs increases the attack surface."
      }
    },
    {
      "q": "A user account was a Domain Admins member last year. Help desk now has delegated Reset Password rights on its OU, but resets fail with access denied. What should you do?",
      "o": [
        "Grant the help desk Full Control on AdminSDHolder",
        "Add the help desk to Domain Admins",
        "Clear adminCount on the account and re-enable permission inheritance on it",
        "Move the account to the Users container"
      ],
      "a": "C",
      "e": "SDProp disabled inheritance on the account while it was protected, and the flag stays after removal. Clearing it and re-enabling inheritance lets the OU delegation apply.",
      "w": {
        "A": "Changing AdminSDHolder would give the help desk rights over every protected account.",
        "B": "Adding them to Domain Admins violates least privilege.",
        "D": "Moving the account does not restore inheritance."
      }
    },
    {
      "q": "Junior admins must be able to create and delete user accounts in the Interns OU and nowhere else. What should you use?",
      "o": [
        "Add the junior admins to Account Operators",
        "Run the Delegation of Control Wizard on the Interns OU",
        "Add the junior admins to Domain Admins temporarily",
        "Edit the ACL of AdminSDHolder"
      ],
      "a": "B",
      "e": "The wizard grants the \"Create, delete, and manage user accounts\" task on that OU only.",
      "w": {
        "A": "Account Operators can manage accounts across most of the domain and can sign in to DCs.",
        "C": "Domain Admins is far beyond the required scope.",
        "D": "AdminSDHolder controls permissions on protected accounts, not on the Interns OU."
      }
    }
  ]
};
