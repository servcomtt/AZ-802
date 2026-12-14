'use strict';
// AZ-802 Chapter 2 — Hybrid Management (skill area 2.0: objectives 2.1, 2.2).
// Original content written for this course; facts checked against Microsoft Learn (December 2026).
module.exports = {
  "topics": [
    {
      "title": "Windows Admin Center On-Premises and in the Azure Portal",
      "paragraphs": [
        "<strong>Windows Admin Center</strong> (WAC) is a browser-based management tool for Windows Server and Windows clients. It brings Server Manager, the MMC snap-ins, Hyper-V Manager and many other tools into one web interface, and it costs nothing beyond your Windows Server licence. It manages Windows Server 2016 and later fully (Windows Server 2012 only partly) and is optimized for Windows Server 2025.",
        "<h4>On-premises gateway</h4>",
        "<ul><li>You install the <strong>gateway</strong> on Windows 11 (local client, browsed at <code>https://localhost:6516</code>) or on Windows Server 2016 or later (gateway server, browsed by its URL, for example <code>https://wac.contoso.com</code>).</li><li>The current installer offers <strong>Administration Mode</strong> (stateless gateway that uses PowerShell remoting, for general server administration) and <strong>Virtualization Mode</strong> (stateful gateway with its own PostgreSQL database for Hyper-V, clustering and storage at scale). You change mode only by reinstalling.</li><li>Use a TLS certificate from a trusted CA in production; the self-signed certificate the installer can generate expires after <strong>60 days</strong> and is for testing.</li><li>Do <strong>not</strong> install the gateway on a domain controller: that configuration is not supported.</li><li>For a highly available gateway, Microsoft provides a script that installs WAC as a generic service on a failover cluster with a Cluster Shared Volume.</li></ul>",
        "<h4>Windows Admin Center in the Azure portal</h4>",
        "<ul><li><strong>Azure VMs</strong>: the portal installs the <code>AdminCenter</code> VM extension inside the VM (Windows Server 2016 or later, at least 3 GiB of memory). You connect over the VM's private IP (recommended) or a public IP with an inbound rule on port <strong>6516</strong> locked to your management IPs. The VM needs outbound HTTPS to the <code>WindowsAdminCenter</code> and <code>AzureActiveDirectory</code> service tags.</li><li><strong>Arc-enabled servers</strong>: WAC in the portal reaches the hybrid machine through the Azure Arc connection, so no VPN, public IP or inbound port is needed.</li><li>Access is controlled by Azure RBAC: installing the extension needs <strong>Owner</strong> or <strong>Contributor</strong>; connecting needs <strong>Reader</strong> plus the <strong>Windows Admin Center Administrator Login</strong> role. Owner or Contributor alone does not let you sign in to the operating system.</li></ul>",
        "<figure class=\"topic-example\"><div class=\"topic-example-label\">Example</div><p>Contoso's help desk must browse files and restart services on an Azure VM that has no public IP address. The admin installs the Windows Admin Center extension from the VM's <strong>Windows Admin Center</strong> blade, assigns the help desk group the Windows Admin Center Administrator Login role on the VM, and the team connects over the private IP from the corporate network through the site-to-site VPN.</p></figure>"
      ],
      "keypoint": "On-premises WAC is a gateway you install (never on a DC); in Azure it is a VM extension (port 6516, private IP preferred) or rides the Arc connection, and sign-in needs the Windows Admin Center Administrator Login role.",
      "learnLinks": [
        {
          "title": "Manage a Windows VM using Windows Admin Center in Azure",
          "url": "https://learn.microsoft.com/windows-server/manage/windows-admin-center/azure/manage-vm"
        },
        {
          "title": "Install Windows Admin Center",
          "url": "https://learn.microsoft.com/windows-server/manage/windows-admin-center/deploy/install"
        },
        {
          "title": "Manage Azure Arc-enabled servers by using Windows Admin Center in Azure",
          "url": "https://learn.microsoft.com/windows-server/manage/windows-admin-center/azure/manage-arc-hybrid-machines"
        }
      ]
    },
    {
      "title": "PowerShell Remoting and the Second Hop",
      "paragraphs": [
        "<strong>PowerShell remoting</strong> runs commands on remote computers over <strong>WinRM</strong> (Windows Remote Management, the Microsoft implementation of WS-Management).",
        "<ul class=\"topic-bullets\"><li>It is enabled by default on Windows Server 2012 R2 and later.</li><li>WinRM listens on TCP <strong>5985</strong> (HTTP) and <strong>5986</strong> (HTTPS). Over HTTP the traffic is still encrypted at the message level after Kerberos or NTLM authentication.</li><li>By default, only members of the local <strong>Administrators</strong> group can connect.</li></ul>",
        "<ul><li><code>Enter-PSSession</code>: an interactive one-to-one session.</li><li><code>Invoke-Command -ComputerName S1,S2</code>: one-to-many, runs a script block on many servers in parallel.</li><li><code>New-PSSession</code>: a persistent session you can reuse.</li><li><code>Enable-PSRemoting</code> starts WinRM, creates the listener and firewall rules. In a workgroup, Kerberos is not available, so you add targets to the client's <strong>TrustedHosts</strong> list (this only suppresses the identity check; it does not make the host trustworthy).</li></ul>",
        "<h4>The second hop problem</h4>",
        "You sign in to <strong>ServerA</strong>, remote into <strong>ServerB</strong>, and a command on ServerB tries to read a share on <strong>ServerC</strong>: access is denied, because Kerberos and NTLM never send your credentials to ServerB, so ServerB has nothing to pass on.",
        "<table><thead><tr><th>Fix</th><th>What to know</th></tr></thead><tbody><tr><td><strong>Resource-based Kerberos constrained delegation</strong></td><td>Configured on ServerC (the resource) with <code>Set-ADComputer ServerC -PrincipalsAllowedToDelegateToAccount ServerB</code>. No stored credentials, no Domain Admin needed, works across domains and forests. Clear the KDC negative cache on ServerB (<code>klist purge -li 0x3e7</code>) or wait 15 minutes.</td></tr><tr><td><strong>CredSSP</strong></td><td>Easy (<code>Enable-WSManCredSSP</code> on client and server) but caches credentials on ServerB, so a compromised ServerB exposes them; does not work for Protected Users.</td></tr><tr><td><strong>Kerberos constrained delegation (classic)</strong></td><td>Secure but needs Domain Admin rights to configure.</td></tr><tr><td><strong>Unconstrained delegation</strong></td><td>Not recommended: no control over where credentials are used.</td></tr><tr><td><strong>JEA or RunAs session configuration</strong></td><td>The endpoint on ServerB runs as another identity; needs configuration on every intermediate server.</td></tr><tr><td><strong>Pass credentials in the script block</strong></td><td><code>Invoke-Command ... -Credential $Using:cred</code>; no server change, but you must supply credentials.</td></tr></tbody></table>"
      ],
      "keypoint": "WinRM = 5985/5986. Second hop: prefer resource-based Kerberos constrained delegation, set on the target resource with PrincipalsAllowedToDelegateToAccount; CredSSP works but exposes credentials.",
      "code": "# Run on a management server with the AD module (RSAT-AD-PowerShell)\n$ServerB = Get-ADComputer -Identity FS-B\nSet-ADComputer -Identity FS-C -PrincipalsAllowedToDelegateToAccount $ServerB\n# Clear cached Kerberos denials on the intermediate server\nInvoke-Command -ComputerName FS-B -ScriptBlock { klist purge -li 0x3e7 }\n# Now a command on FS-B can reach a share on FS-C\nInvoke-Command -ComputerName FS-B -ScriptBlock { Get-ChildItem \\\\FS-C\\Reports }",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 2,
          "text": "Get the computer object of the intermediate server (the one that must pass your identity on)."
        },
        {
          "line": 3,
          "text": "On the resource server FS-C, allow FS-B to delegate to it. This sets the msDS-AllowedToActOnBehalfOfOtherIdentity attribute."
        },
        {
          "line": 5,
          "text": "Purge the system logon session tickets on FS-B so an earlier denied attempt (cached for 15 minutes) does not block the test."
        },
        {
          "line": 7,
          "text": "The second hop now works without CredSSP and without storing credentials."
        }
      ],
      "learnLinks": [
        {
          "title": "Making the second hop in PowerShell Remoting",
          "url": "https://learn.microsoft.com/powershell/scripting/security/remoting/ps-remoting-second-hop"
        },
        {
          "title": "Security considerations for PowerShell Remoting using WinRM",
          "url": "https://learn.microsoft.com/powershell/scripting/security/remoting/winrm-security"
        }
      ]
    },
    {
      "title": "Just Enough Administration (JEA)",
      "paragraphs": [
        "<strong>Just Enough Administration</strong> is a PowerShell remoting endpoint that lets a user do one job (for example restart the DNS service) without being an administrator. The user connects to a named endpoint and sees only the commands you allow; behind the scenes the commands run under a privileged <strong>virtual account</strong> or a <strong>group managed service account</strong>.",
        "<h4>Two files</h4>",
        "<ul><li><strong>Role capability file (.psrc)</strong>, created with <code>New-PSRoleCapabilityFile</code>: <em>what</em> a role can do: <code>VisibleCmdlets</code>, <code>VisibleFunctions</code>, <code>VisibleExternalCommands</code>, and parameter limits with <code>ValidateSet</code> or <code>ValidatePattern</code>. Store it in a <code>RoleCapabilities</code> folder inside a PowerShell module on the target server.</li><li><strong>Session configuration file (.pssc)</strong>, created with <code>New-PSSessionConfigurationFile</code>: <em>who</em> gets which role (<code>RoleDefinitions</code>), the identity (<code>RunAsVirtualAccount</code> or <code>GroupManagedServiceAccount</code>), <code>SessionType RestrictedRemoteServer</code> (NoLanguage mode, only a few basic commands), and transcript logging.</li></ul>",
        "Register the endpoint with <code>Register-PSSessionConfiguration -Name DnsOps -Path .\\DnsOps.pssc</code>, then users connect with <code>Enter-PSSession -ComputerName DNS1 -ConfigurationName DnsOps</code>. To change role mappings you unregister and register the endpoint again. Test a hand-edited file with <code>Test-PSSessionConfigurationFile</code>.",
        "<blockquote>Avoid wildcards such as <code>*-Process</code> in VisibleCmdlets: they also expose <code>Start-Process</code>, which can run any program with the endpoint's administrator rights.</blockquote>",
        "A virtual account is a member of the local Administrators group on a member server, and of <strong>Domain Admins</strong> on a domain controller. Use a gMSA when the JEA commands must reach other network resources (another way around the second hop)."
      ],
      "keypoint": ".psrc = what (visible commands and allowed parameter values); .pssc = who and as which identity. Register-PSSessionConfiguration creates the endpoint; users connect with -ConfigurationName.",
      "code": "New-PSRoleCapabilityFile -Path 'C:\\Program Files\\WindowsPowerShell\\Modules\\ContosoJEA\\RoleCapabilities\\DnsOps.psrc' -VisibleCmdlets @{ Name = 'Restart-Service'; Parameters = @{ Name = 'Name'; ValidateSet = 'DNS' } }\nNew-PSSessionConfigurationFile -Path .\\DnsOps.pssc -SessionType RestrictedRemoteServer -RunAsVirtualAccount -RoleDefinitions @{ 'CONTOSO\\DNS-Operators' = @{ RoleCapabilities = 'DnsOps' } } -TranscriptDirectory 'C:\\JEA\\Transcripts'\nRegister-PSSessionConfiguration -Name DnsOps -Path .\\DnsOps.pssc\n# From an operator workstation\nEnter-PSSession -ComputerName DNS1 -ConfigurationName DnsOps",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "The role capability lets the role run Restart-Service only with -Name DNS, and lives in the RoleCapabilities folder of a module so JEA can find it."
        },
        {
          "line": 2,
          "text": "The session configuration maps the CONTOSO\\DNS-Operators group to that role, uses a temporary virtual account and records transcripts."
        },
        {
          "line": 3,
          "text": "Registering the configuration creates the JEA endpoint named DnsOps on the server."
        },
        {
          "line": 5,
          "text": "Operators connect to the named endpoint; without -ConfigurationName they would hit the default endpoint, which needs administrator rights."
        }
      ],
      "learnLinks": [
        {
          "title": "JEA session configurations",
          "url": "https://learn.microsoft.com/powershell/scripting/security/remoting/jea/session-configurations"
        },
        {
          "title": "JEA role capabilities",
          "url": "https://learn.microsoft.com/powershell/scripting/security/remoting/jea/role-capabilities"
        }
      ]
    },
    {
      "title": "Remote Access with SSH and Remote Desktop",
      "paragraphs": [
        "<h4>OpenSSH on Windows Server</h4>",
        "<ul><li><strong>Windows Server 2025</strong>: OpenSSH Server is <strong>installed but not enabled</strong>. Turn on <strong>Remote SSH Access</strong> in Server Manager (Local Server) or run <code>Start-Service sshd</code> and <code>Set-Service sshd -StartupType Automatic</code>. Add users who may connect to the local <strong>OpenSSH Users</strong> group.</li><li><strong>Windows Server 2019 and 2022</strong>: not installed; add it with <code>Add-WindowsCapability -Online -Name OpenSSH.Server~~~~0.0.1.0</code>.</li><li>Configuration lives in <code>%ProgramData%\\ssh\\sshd_config</code>. Windows OpenSSH supports only <strong>password</strong> and <strong>publickey</strong> authentication methods; restrict access with <code>AllowGroups</code>, <code>DenyUsers</code> and similar directives (names in lowercase).</li><li>Key files: a standard user's public keys go in <code>%USERPROFILE%\\.ssh\\authorized_keys</code>; for members of Administrators the server reads <code>%ProgramData%\\ssh\\administrators_authorized_keys</code>, which must grant access only to SYSTEM and Administrators.</li><li>The default shell is <code>cmd.exe</code>. Set the <code>DefaultShell</code> string value under <code>HKLM:\\SOFTWARE\\OpenSSH</code> to use PowerShell. PowerShell 7 can also use SSH as a remoting transport (<code>Enter-PSSession -HostName</code>).</li></ul>",
        "<h4>Remote Desktop</h4>",
        "<ul><li>Enable it in Server Manager, SConfig, or by setting <code>fDenyTSConnections</code> to 0 under <code>HKLM\\SYSTEM\\CurrentControlSet\\Control\\Terminal Server</code> and enabling the <strong>Remote Desktop</strong> firewall rule group. RDP listens on TCP <strong>3389</strong> by default.</li><li>Keep <strong>Network Level Authentication</strong> (NLA) on: users authenticate before a session is created.</li><li>Grant non-administrators access through the <strong>Remote Desktop Users</strong> group.</li><li>If the setting keeps reverting, a GPO (<em>Allow users to connect remotely by using Remote Desktop Services</em>) is winning; check with <code>gpresult /H</code>.</li><li>Prefer a VPN, Azure Bastion or WAC over exposing 3389 to the internet.</li></ul>"
      ],
      "keypoint": "Server 2025 ships OpenSSH installed but disabled; admin keys go in administrators_authorized_keys. RDP = 3389 with NLA, access via Remote Desktop Users, and GPO can override the local switch.",
      "code": "Start-Service sshd\nSet-Service -Name sshd -StartupType 'Automatic'\nNew-ItemProperty -Path 'HKLM:\\SOFTWARE\\OpenSSH' -Name DefaultShell -Value 'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe' -PropertyType String -Force\nSet-ItemProperty -Path 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\Terminal Server' -Name fDenyTSConnections -Value 0\nEnable-NetFirewallRule -DisplayGroup 'Remote Desktop'",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Start the OpenSSH server service (installed but stopped by default on Windows Server 2025)."
        },
        {
          "line": 2,
          "text": "Make sshd start automatically after a restart."
        },
        {
          "line": 3,
          "text": "Use Windows PowerShell instead of cmd.exe as the shell for incoming SSH sessions."
        },
        {
          "line": 4,
          "text": "Allow Remote Desktop connections (1 denies them)."
        },
        {
          "line": 5,
          "text": "Open the built-in Remote Desktop firewall rules (TCP 3389)."
        }
      ],
      "learnLinks": [
        {
          "title": "Get started with OpenSSH for Windows",
          "url": "https://learn.microsoft.com/windows-server/administration/openssh/openssh_install_firstuse"
        },
        {
          "title": "OpenSSH Server configuration for Windows",
          "url": "https://learn.microsoft.com/windows-server/administration/openssh/openssh-server-configuration"
        },
        {
          "title": "Enable Remote Desktop on your PC",
          "url": "https://learn.microsoft.com/windows-server/remote/remote-desktop-services/remotepc/remote-desktop-allow-access"
        }
      ]
    },
    {
      "title": "Azure Arc-Enabled Servers, Machine Configuration and VM Extensions",
      "paragraphs": [
        "<strong>Azure Arc-enabled servers</strong> project physical servers and VMs that run outside Azure (on-premises, other clouds) into Azure Resource Manager as <code>Microsoft.HybridCompute/machines</code> resources. You can then tag them, assign Azure Policy and RBAC, and deploy Azure services to them as if they were Azure VMs.",
        "<h4>Onboarding</h4>",
        "<ul><li>Install the <strong>Azure Connected Machine agent</strong> (<code>azcmagent</code>, service HIMDS) and run <code>azcmagent connect</code>. Interactive onboarding uses a script generated in the portal; at scale you use a <strong>service principal</strong> that holds the <strong>Azure Connected Machine Onboarding</strong> role (or Group Policy, Configuration Manager, Ansible).</li><li>The agent only makes <strong>outbound</strong> connections over TCP <strong>443</strong>, directly, through a proxy, through Azure Arc gateway, or privately with an <strong>Azure Arc private link scope</strong>. Run <code>azcmagent check</code> to test endpoints. The subscription must have the <code>Microsoft.HybridCompute</code> (and related) resource providers registered.</li><li>Never connect a golden image before cloning it: clones share one resource ID and fail (429 errors). Install the agent in the image, but run <code>azcmagent connect</code> on each clone.</li></ul>",
        "<figure class=\"topic-fig\"><img src=\"quiz_images/learn/arc-agent.png\" alt=\"Architecture diagram of the Azure Connected Machine agent, showing the Hybrid Instance Metadata Service, guest configuration, and extension manager communicating with Azure Resource Manager and Azure Arc services.\" loading=\"lazy\" style=\"display:block;max-width:100%;max-height:560px;width:auto;height:auto;margin:0 auto;border-radius:4px;background:#fff\"><figcaption>The Connected Machine agent on a non-Azure server: HIMDS manages the connection and identity, and separate services run machine configuration and VM extensions.<br>Image source: <a href=\"https://learn.microsoft.com/azure/azure-arc/servers/agent-overview\" target=\"_blank\" rel=\"noopener noreferrer\">Overview of the Azure Connected Machine agent</a> (Microsoft Learn)</figcaption></figure>",
        "<h4>Device configuration with Azure Machine Configuration</h4>",
        "<strong>Azure Machine Configuration</strong> (formerly Azure Policy Guest Configuration) extends Azure Policy <em>inside</em> the operating system, much like Group Policy but scoped to subscriptions, resource groups or tags rather than OUs. It uses PowerShell DSC under the hood.",
        "<ul class=\"topic-bullets\"><li>Assignment types: <strong>Audit</strong> (report only), <strong>ApplyAndMonitor</strong> (apply once, report drift), <strong>ApplyAndAutoCorrect</strong> (fix drift at the next evaluation).</li><li>The agent checks for new assignments every 5 minutes and re-evaluates each one every 15 minutes.</li><li>The service is built into the Connected Machine agent; machines need a system-assigned managed identity (Arc machines have one).</li></ul>",
        "<h4>VM extensions on non-Azure machines</h4>",
        "<ul><li>Deploy from the portal, Azure CLI (<code>az connectedmachine extension create</code>), PowerShell (<code>New-AzConnectedMachineExtension</code>), ARM/Bicep or at scale with Azure Policy.</li><li>Common extensions: <strong>Azure Monitor Agent</strong> (with a data collection rule), <strong>Dependency agent</strong> for the VM insights Map (deprecated, retires 30 June 2028), <strong>Custom Script Extension</strong>, Microsoft Defender for Endpoint, Key Vault, and the <strong>Hybrid Runbook Worker</strong> extension.</li><li>Lock down what may install with a local allowlist or blocklist: <code>azcmagent config set extensions.allowlist ...</code>. These local rules cannot be overridden from Azure, even by an Owner.</li></ul>"
      ],
      "keypoint": "Connected Machine agent + azcmagent connect (outbound 443 only). Machine Configuration = Azure Policy inside the OS (Audit, ApplyAndMonitor, ApplyAndAutoCorrect). Extensions such as AMA and Custom Script deploy to Arc machines like Azure VMs.",
      "code": "# On the server, after installing the Connected Machine agent\nazcmagent connect --service-principal-id $appId --service-principal-secret $secret --tenant-id $tenant --subscription-id $sub --resource-group RG-Arc --location westeurope\nazcmagent check --location westeurope\n# From an admin workstation with the Az.ConnectedMachine module\nNew-AzConnectedMachineExtension -Name AzureMonitorWindowsAgent -ResourceGroupName RG-Arc -MachineName FS01 -Location westeurope -Publisher Microsoft.Azure.Monitor -ExtensionType AzureMonitorWindowsAgent",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 2,
          "text": "Connect the server to Azure Arc non-interactively with a service principal that has the Azure Connected Machine Onboarding role."
        },
        {
          "line": 3,
          "text": "Verify that the agent can reach the required Azure endpoints for that region."
        },
        {
          "line": 5,
          "text": "Install the Azure Monitor Agent extension on the Arc-enabled server FS01; associate a data collection rule afterwards so it starts collecting."
        }
      ],
      "learnLinks": [
        {
          "title": "Overview of the Azure Connected Machine agent",
          "url": "https://learn.microsoft.com/azure/azure-arc/servers/agent-overview"
        },
        {
          "title": "Remediation options for machine configuration",
          "url": "https://learn.microsoft.com/azure/governance/machine-configuration/concepts/remediation-options"
        },
        {
          "title": "Virtual machine extension management with Azure Arc-enabled servers",
          "url": "https://learn.microsoft.com/azure/azure-arc/servers/manage-vm-extensions"
        }
      ]
    },
    {
      "title": "Azure Update Manager and Azure Automation Runbooks",
      "paragraphs": [
        "<h4>Azure Update Manager</h4>",
        "<strong>Azure Update Manager</strong> is the SaaS service for assessing and installing Windows and Linux updates on Azure VMs and <strong>Arc-enabled servers</strong> from one place. It needs no Log Analytics workspace or Automation account; it uses VM extensions that it installs automatically on Arc machines when an operation is triggered.",
        "<ul><li><strong>Periodic assessment</strong> checks for missing updates every <strong>24 hours</strong>; enable it per machine or at scale with the Azure Policy <em>Configure periodic checking for missing system updates on Azure Arc-enabled servers</em> (a Modify policy with a remediation task). <strong>Check for updates</strong> runs an on-demand assessment.</li><li><strong>One-time update</strong> installs updates now. <strong>Scheduled patching</strong> uses a <strong>maintenance configuration</strong> (scope <em>Guest</em>) with a start time, maintenance window, recurrence, classifications and a reboot setting (<em>Reboot if required</em>, <em>Never reboot</em>, <em>Always reboot</em>). <strong>Dynamic scopes</strong> attach machines by subscription, resource group, location or tag.</li><li>Window timing on Windows: an update is started only if at least 15 minutes remain (20 for a service pack), and a reboot only if at least 10 minutes remain.</li><li>On Arc-enabled machines, updating is orchestrated by the OS (Windows Update client); Update Manager does not write the Windows Update registry keys there. Update Manager also delivers ESUs for Arc-enabled Windows Server 2012/2012 R2.</li></ul>",
        "<h4>Azure Automation runbooks</h4>",
        "<ul><li>Runbook types: <strong>PowerShell</strong> (Windows PowerShell 5.1 and the currently supported PowerShell 7 runtime versions), <strong>Python</strong> 3 (check the runbook types page for the versions supported today), <strong>PowerShell Workflow</strong>, <strong>Graphical</strong> and Graphical PowerShell Workflow. You cannot convert graphical to textual runbooks or back.</li><li>Runbooks run in an <strong>Azure sandbox</strong> or on a <strong>Hybrid Runbook Worker</strong>. Sandbox jobs are subject to <strong>fair share</strong>: a job that runs longer than <strong>3 hours</strong> is stopped. Hybrid workers are not limited by fair share and can reach local resources.</li><li>Use the <strong>extension-based</strong> User Hybrid Runbook Worker (installed as a VM extension on Azure VMs or Arc-enabled servers, authenticating with the machine's managed identity). The agent-based worker that relied on the Log Analytics agent was retired on 31 August 2024.</li><li>Flow: create an Automation account, import modules, author and <strong>publish</strong> the runbook, then start it manually, on a <strong>schedule</strong>, from a <strong>webhook</strong>, or from an alert, choosing <em>Azure</em> or a Hybrid Worker group as the run target.</li></ul>",
        "<figure class=\"topic-fig\"><img src=\"quiz_images/learn/hybrid-runbook-worker.png\" alt=\"Diagram of User Hybrid Runbook Workers on Azure VMs, Arc-enabled servers, and on-premises machines, grouped in Hybrid Worker groups that run jobs for an Azure Automation account.\" loading=\"lazy\" style=\"display:block;max-width:100%;max-height:560px;width:auto;height:auto;margin:0 auto;border-radius:4px;background:#fff\"><figcaption>Extension-based User Hybrid Runbook Workers on Azure and Arc-enabled machines run runbook jobs near the resources they manage.<br>Image source: <a href=\"https://learn.microsoft.com/azure/automation/automation-hybrid-runbook-worker\" target=\"_blank\" rel=\"noopener noreferrer\">Automation Hybrid Runbook Worker overview</a> (Microsoft Learn)</figcaption></figure>"
      ],
      "keypoint": "Update Manager: 24-hour periodic assessment, maintenance configurations for schedules, works for Arc servers without Log Analytics. Automation: sandbox jobs stop after 3 hours (fair share); long or on-premises jobs use the extension-based Hybrid Runbook Worker.",
      "learnLinks": [
        {
          "title": "Assessment options in Update Manager",
          "url": "https://learn.microsoft.com/azure/update-manager/assessment-options"
        },
        {
          "title": "Schedule recurring updates for machines",
          "url": "https://learn.microsoft.com/azure/update-manager/scheduled-patching"
        },
        {
          "title": "Runbook execution in Azure Automation",
          "url": "https://learn.microsoft.com/azure/automation/automation-runbook-execution"
        }
      ]
    }
  ],
  "knowledgeChecks": [
    [
      {
        "q": "Which Azure role must a user hold, in addition to Reader, to connect to an Azure VM with Windows Admin Center in the Azure portal?",
        "opts": [
          [
            "A",
            "Virtual Machine Contributor"
          ],
          [
            "B",
            "Windows Admin Center Administrator Login"
          ],
          [
            "C",
            "Virtual Machine Administrator Login"
          ],
          [
            "D",
            "Owner"
          ]
        ],
        "ans": "B",
        "explain": "Connecting requires Reader plus Windows Admin Center Administrator Login on the VM. Owner or Contributor lets you install the extension but does not grant sign-in to the operating system."
      },
      {
        "q": "Where is installing the Windows Admin Center gateway NOT supported?",
        "opts": [
          [
            "A",
            "Windows 11"
          ],
          [
            "B",
            "A Windows Server 2022 member server"
          ],
          [
            "C",
            "A Windows Server 2025 failover cluster"
          ],
          [
            "D",
            "A domain controller"
          ]
        ],
        "ans": "D",
        "explain": "Microsoft does not support installing Windows Admin Center on a domain controller. Windows 11, member servers and failover clusters are supported topologies."
      }
    ],
    [
      {
        "q": "Which ports does WinRM 2.0 use by default for PowerShell remoting?",
        "opts": [
          [
            "A",
            "TCP 5985 for HTTP and TCP 5986 for HTTPS"
          ],
          [
            "B",
            "TCP 80 and TCP 443"
          ],
          [
            "C",
            "TCP 22 and TCP 3389"
          ],
          [
            "D",
            "TCP 135 and TCP 445"
          ]
        ],
        "ans": "A",
        "explain": "WinRM 2.0 and later listen on 5985 (HTTP) and 5986 (HTTPS). Ports 80/443 were the WinRM 1.1 defaults."
      },
      {
        "q": "You configure resource-based Kerberos constrained delegation so that FS-B can reach a share on FS-C during remoting. On which object do you set PrincipalsAllowedToDelegateToAccount?",
        "opts": [
          [
            "A",
            "Your user account"
          ],
          [
            "B",
            "The FS-B computer object"
          ],
          [
            "C",
            "The FS-C computer object"
          ],
          [
            "D",
            "The domain controller computer object"
          ]
        ],
        "ans": "C",
        "explain": "Resource-based constrained delegation is configured on the resource (FS-C), listing the servers (FS-B) that may delegate to it."
      }
    ],
    [
      {
        "q": "Which JEA file defines the cmdlets and allowed parameter values for a role?",
        "opts": [
          [
            "A",
            "A session configuration file (.pssc)"
          ],
          [
            "B",
            "A role capability file (.psrc)"
          ],
          [
            "C",
            "A module manifest (.psd1)"
          ],
          [
            "D",
            "A DSC configuration (.mof)"
          ]
        ],
        "ans": "B",
        "explain": "The role capability file (.psrc) lists VisibleCmdlets, VisibleFunctions and parameter limits. The .pssc maps users to roles and sets the run-as identity."
      },
      {
        "q": "A JEA endpoint uses RunAsVirtualAccount and is registered on a domain controller. Which group is the virtual account a member of?",
        "opts": [
          [
            "A",
            "Domain Admins"
          ],
          [
            "B",
            "Server Operators"
          ],
          [
            "C",
            "Remote Management Users"
          ],
          [
            "D",
            "Account Operators"
          ]
        ],
        "ans": "A",
        "explain": "On a member server the virtual account joins the local Administrators group; on a domain controller it joins Domain Admins, so the role capability must be tight."
      }
    ],
    [
      {
        "q": "An administrator adds a public key for a member of the Administrators group to C:\\Users\\admin\\.ssh\\authorized_keys on Windows Server, but key sign-in still fails. Which file should hold the key?",
        "opts": [
          [
            "A",
            "%ProgramData%\\ssh\\sshd_config"
          ],
          [
            "B",
            "%ProgramData%\\ssh\\ssh_host_ed25519_key"
          ],
          [
            "C",
            "%ProgramData%\\ssh\\administrators_authorized_keys"
          ],
          [
            "D",
            "%USERPROFILE%\\.ssh\\known_hosts"
          ]
        ],
        "ans": "C",
        "explain": "For administrators, OpenSSH on Windows reads %ProgramData%\\ssh\\administrators_authorized_keys, which must be accessible only to SYSTEM and Administrators."
      },
      {
        "q": "You enable Remote Desktop on a server, but after a Group Policy refresh it is disabled again. What is the most likely cause?",
        "opts": [
          [
            "A",
            "Network Level Authentication is enabled"
          ],
          [
            "B",
            "A GPO disables Allow users to connect remotely by using Remote Desktop Services"
          ],
          [
            "C",
            "The user is not in Remote Desktop Users"
          ],
          [
            "D",
            "Port 3389 is blocked on the client"
          ]
        ],
        "ans": "B",
        "explain": "A winning GPO setting overrides the local fDenyTSConnections value. gpresult /H shows which GPO disables RDP."
      }
    ],
    [
      {
        "q": "Which outbound port must the Azure Connected Machine agent reach to connect a server to Azure Arc?",
        "opts": [
          [
            "A",
            "TCP 5986"
          ],
          [
            "B",
            "TCP 443"
          ],
          [
            "C",
            "TCP 3389"
          ],
          [
            "D",
            "UDP 123"
          ]
        ],
        "ans": "B",
        "explain": "The agent communicates outbound only, over TCP 443 (HTTPS), directly, through a proxy, Arc gateway or a private link scope."
      },
      {
        "q": "Which Machine Configuration assignment type applies a setting and then corrects any drift at the next evaluation?",
        "opts": [
          [
            "A",
            "Audit"
          ],
          [
            "B",
            "ApplyAndMonitor"
          ],
          [
            "C",
            "DeployIfNotExists"
          ],
          [
            "D",
            "ApplyAndAutoCorrect"
          ]
        ],
        "ans": "D",
        "explain": "ApplyAndAutoCorrect fixes drift automatically. ApplyAndMonitor applies once and only reports drift; Audit only reports. DeployIfNotExists is a policy effect, not an assignment type."
      }
    ],
    [
      {
        "q": "How often does Azure Update Manager periodic assessment check a machine for missing updates?",
        "opts": [
          [
            "A",
            "Every hour"
          ],
          [
            "B",
            "Every 12 hours"
          ],
          [
            "C",
            "Every 24 hours"
          ],
          [
            "D",
            "Every 7 days"
          ]
        ],
        "ans": "C",
        "explain": "With periodic assessment enabled, Update Manager fetches the latest update status every 24 hours."
      },
      {
        "q": "An Azure Automation runbook that runs in the Azure sandbox keeps ending with status Stopped after about three hours. What should you do?",
        "opts": [
          [
            "A",
            "Run it on a Hybrid Runbook Worker"
          ],
          [
            "B",
            "Convert it to a graphical runbook"
          ],
          [
            "C",
            "Increase the Automation account SKU"
          ],
          [
            "D",
            "Add a webhook"
          ]
        ],
        "ans": "A",
        "explain": "Fair share stops sandbox jobs after three hours. Hybrid Runbook Workers are not limited by fair share. Splitting work into child runbooks also helps."
      }
    ]
  ],
  "numbers": [
    {
      "concept": "WinRM listener ports",
      "value": "TCP 5985 (HTTP) / TCP 5986 (HTTPS)",
      "meaning": "Default ports for PowerShell remoting over WinRM 2.0 and later.",
      "exam": "A firewall that blocks 5985 breaks Enter-PSSession and Server Manager remote management.",
      "caveat": "WinRM 1.1 and earlier used 80/443.",
      "source": "https://learn.microsoft.com/powershell/scripting/security/remoting/winrm-security"
    },
    {
      "concept": "Windows Admin Center in Azure port",
      "value": "6516",
      "meaning": "Default port of the Windows Admin Center extension on an Azure VM (and of the Windows 11 local client gateway).",
      "exam": "Open 6516 only from management IPs if you must use a public IP; prefer the private IP.",
      "source": "https://learn.microsoft.com/windows-server/manage/windows-admin-center/azure/manage-vm"
    },
    {
      "concept": "WAC self-signed certificate lifetime",
      "value": "60 days",
      "meaning": "The certificate the Windows Admin Center installer can generate expires after 60 days.",
      "exam": "Use a CA-issued certificate in production; a self-signed one is for testing.",
      "source": "https://learn.microsoft.com/windows-server/manage/windows-admin-center/deploy/install"
    },
    {
      "concept": "KDC negative cache",
      "value": "15 minutes",
      "meaning": "Denied Kerberos access attempts are cached for 15 minutes.",
      "exam": "After configuring resource-based constrained delegation, purge tickets on the intermediate server (klist purge -li 0x3e7) or wait 15 minutes.",
      "source": "https://learn.microsoft.com/powershell/scripting/security/remoting/ps-remoting-second-hop"
    },
    {
      "concept": "Azure Arc agent connectivity",
      "value": "Outbound TCP 443",
      "meaning": "The Connected Machine agent only makes outbound HTTPS connections to Azure.",
      "exam": "No inbound firewall rule is needed to onboard or manage an Arc-enabled server.",
      "source": "https://learn.microsoft.com/azure/azure-arc/servers/network-requirements"
    },
    {
      "concept": "Update Manager periodic assessment",
      "value": "Every 24 hours",
      "meaning": "Automatic check for missing updates when periodic assessment is enabled.",
      "exam": "Use Check for updates for an immediate (on-demand) assessment.",
      "source": "https://learn.microsoft.com/azure/update-manager/assessment-options"
    },
    {
      "concept": "Update Manager reboot margin (Windows)",
      "value": "10 minutes",
      "meaning": "A reboot is started only if at least 10 minutes remain in the maintenance window (15 for an update, 20 for a service pack).",
      "exam": "Updates skipped near the end of a window point to a window that is too short.",
      "source": "https://learn.microsoft.com/azure/update-manager/scheduled-patching"
    },
    {
      "concept": "Automation fair share",
      "value": "3 hours",
      "meaning": "Azure sandbox runbook jobs running longer than three hours are stopped.",
      "exam": "Long-running jobs belong on a Hybrid Runbook Worker or in child runbooks.",
      "source": "https://learn.microsoft.com/azure/automation/automation-runbook-execution"
    },
    {
      "concept": "Machine Configuration evaluation",
      "value": "5 min / 15 min",
      "meaning": "The agent checks for new assignments every 5 minutes and re-evaluates each assignment every 15 minutes.",
      "exam": "ApplyAndAutoCorrect corrects drift at the next 15-minute evaluation.",
      "source": "https://learn.microsoft.com/azure/governance/machine-configuration/overview/02-setup-prerequisites"
    }
  ],
  "numbersConfused": [
    {
      "a": "WinRM 5985/5986",
      "b": "WAC in Azure 6516",
      "tip": "WinRM ports carry PowerShell remoting; 6516 is the Windows Admin Center web port on an Azure VM. WAC itself still uses PowerShell and WMI over WinRM to manage the server."
    }
  ],
  "learnLabs": [
    {
      "title": "Just Enough Administration in Windows Server (module, with a JEA endpoint demonstration)",
      "url": "https://learn.microsoft.com/training/modules/just-enough-administration-windows-server/",
      "minutes": 40
    },
    {
      "title": "Manage hybrid workloads with Azure Arc",
      "url": "https://learn.microsoft.com/training/modules/manage-hybrid-workloads-azure-arc/",
      "minutes": 45
    },
    {
      "title": "Manage Azure updates (Azure Update Manager)",
      "url": "https://learn.microsoft.com/training/modules/manage-azure-updates/",
      "minutes": 40
    }
  ],
  "scenarios": [
    [
      "Fabrikam wants its tier-1 support staff to restart the Print Spooler on twelve print servers without making them local administrators. What should you implement?",
      "A JEA endpoint on each print server: a role capability that allows Restart-Service with ValidateSet Spooler, a session configuration that maps the support group to that role with a virtual account, and Register-PSSessionConfiguration. Staff connect with Enter-PSSession -ConfigurationName."
    ],
    [
      "From a management server you remote into a file server and run a script that copies files from a third server. It fails with access denied, but the same copy works when you sign in to the file server locally. What is happening and what is the preferred fix?",
      "This is the second hop problem: your credentials are not delegated from the file server to the third server. Configure resource-based Kerberos constrained delegation on the third server (PrincipalsAllowedToDelegateToAccount = file server), then purge the cached tickets."
    ],
    [
      "Contoso has 300 on-premises Windows Server 2022 machines and wants a single place in Azure to see missing updates, patch them on the second weekend of each month, and audit that the Windows Firewall is enabled. What do you deploy?",
      "Onboard the servers to Azure Arc with the Connected Machine agent using a service principal. Enable periodic assessment and create a maintenance configuration (with a dynamic scope) in Azure Update Manager, and assign the built-in Machine Configuration policy that audits the firewall setting."
    ],
    [
      "A security team wants to make sure no one can push the Custom Script Extension to Arc-enabled domain controllers, even from an Owner account in Azure. What do you configure?",
      "A local extension allowlist or blocklist on each domain controller with azcmagent config set extensions.allowlist (or blocklist). Local rules cannot be overridden from Azure."
    ]
  ],
  "labs": [
    {
      "type": "click-match",
      "id": "ch2-lab-remote-tools",
      "title": "🎯 Match the Requirement to the Remote Management Tool",
      "instructions": "Click a requirement, then click the tool that meets it best.",
      "categories": [
        "Windows Admin Center",
        "JEA",
        "OpenSSH",
        "Remote Desktop"
      ],
      "items": [
        {
          "text": "Browser-based management of an Azure VM over its private IP",
          "category": "Windows Admin Center"
        },
        {
          "text": "Let operators restart only the DNS service, without admin rights",
          "category": "JEA"
        },
        {
          "text": "Key-based shell access from Linux admin workstations",
          "category": "OpenSSH"
        },
        {
          "text": "Full interactive desktop for a GUI-only vendor application",
          "category": "Remote Desktop"
        },
        {
          "text": "Endpoint registered with Register-PSSessionConfiguration",
          "category": "JEA"
        },
        {
          "text": "Keys in administrators_authorized_keys",
          "category": "OpenSSH"
        },
        {
          "text": "Network Level Authentication on TCP 3389",
          "category": "Remote Desktop"
        },
        {
          "text": "Manage an Arc-enabled server from the Azure portal with no inbound port",
          "category": "Windows Admin Center"
        }
      ]
    },
    {
      "type": "click-order",
      "id": "ch2-lab-arc-onboard",
      "title": "🧠 Order the Steps to Patch On-Premises Servers with Azure Update Manager",
      "instructions": "Put the steps in the order you would perform them.",
      "items": [
        "Register the Microsoft.HybridCompute resource provider",
        "Install the Azure Connected Machine agent",
        "Run azcmagent connect with an onboarding service principal",
        "Enable periodic assessment by policy",
        "Create a maintenance configuration with a dynamic scope"
      ],
      "answer": [
        "Register the Microsoft.HybridCompute resource provider",
        "Install the Azure Connected Machine agent",
        "Run azcmagent connect with an onboarding service principal",
        "Enable periodic assessment by policy",
        "Create a maintenance configuration with a dynamic scope"
      ]
    },
    {
      "type": "fill-blank",
      "id": "ch2-lab-hybrid-terms",
      "title": "✏️ Hybrid Management Fill-In",
      "instructions": "Type the missing word or value.",
      "questions": [
        {
          "prompt": "A JEA role capability file has the extension ._____.",
          "answer": "psrc"
        },
        {
          "prompt": "Resource-based constrained delegation is set with the -PrincipalsAllowedTo_____ToAccount parameter.",
          "answer": "Delegate"
        },
        {
          "prompt": "Azure sandbox runbook jobs are stopped by fair share after _____ hours.",
          "answer": "3"
        },
        {
          "prompt": "The Machine Configuration assignment type that only reports compliance is _____.",
          "answer": "Audit"
        }
      ]
    }
  ],
  "flashcards": [
    {
      "term": "Windows Admin Center",
      "def": "Free browser-based tool that replaces many MMC and Server Manager tasks for Windows Server and Windows clients.",
      "notes": "Install the gateway on Windows 11 or Windows Server (not on a DC). In Azure it is a VM extension (port 6516) or works through Azure Arc.",
      "learnModule": {
        "title": "Describe Windows Server administration tools",
        "url": "https://learn.microsoft.com/training/modules/describe-windows-server-administration-tools/"
      }
    },
    {
      "term": "Windows Admin Center Administrator Login",
      "def": "Azure role required (with Reader) to connect to a VM or Arc server through Windows Admin Center in the portal.",
      "notes": "Owner or Contributor can install the extension but does not grant OS sign-in."
    },
    {
      "term": "Second hop problem",
      "def": "A remote session cannot access a third computer because the user credentials were not delegated to the intermediate server.",
      "notes": "Preferred fix: resource-based Kerberos constrained delegation set on the target resource."
    },
    {
      "term": "Resource-based Kerberos constrained delegation",
      "def": "Delegation configured on the resource computer object with PrincipalsAllowedToDelegateToAccount, listing which servers may delegate to it.",
      "notes": "No stored credentials, no Domain Admin required, works across domains and forests."
    },
    {
      "term": "CredSSP",
      "def": "Authentication that delegates the user credentials to the remote server, solving the second hop but caching credentials there.",
      "notes": "Disabled by default; does not work for members of Protected Users."
    },
    {
      "term": "JEA",
      "def": "Just Enough Administration: a constrained PowerShell remoting endpoint that exposes only approved commands, run under a privileged virtual account or gMSA.",
      "notes": ".psrc = role capabilities; .pssc = session configuration; Register-PSSessionConfiguration creates the endpoint.",
      "learnModule": {
        "title": "Just Enough Administration in Windows Server",
        "url": "https://learn.microsoft.com/training/modules/just-enough-administration-windows-server/"
      }
    },
    {
      "term": "administrators_authorized_keys",
      "def": "File under %ProgramData%\\ssh that holds public keys for administrator accounts on Windows OpenSSH.",
      "notes": "Permissions must allow only SYSTEM and Administrators."
    },
    {
      "term": "Azure Connected Machine agent",
      "def": "Agent (azcmagent, HIMDS service) that connects a non-Azure server to Azure Arc over outbound TCP 443.",
      "notes": "Onboard at scale with a service principal holding the Azure Connected Machine Onboarding role.",
      "learnModule": {
        "title": "Manage hybrid workloads with Azure Arc",
        "url": "https://learn.microsoft.com/training/modules/manage-hybrid-workloads-azure-arc/"
      }
    },
    {
      "term": "Azure Machine Configuration",
      "def": "Azure Policy feature (formerly Guest Configuration) that audits or applies OS settings inside Azure VMs and Arc-enabled servers using DSC.",
      "notes": "Assignment types: Audit, ApplyAndMonitor, ApplyAndAutoCorrect."
    },
    {
      "term": "Maintenance configuration",
      "def": "Azure resource that holds an Update Manager schedule: start time, window length, recurrence, update classifications and reboot setting.",
      "notes": "Attach machines directly or through dynamic scopes (subscription, resource group, location, tags).",
      "learnModule": {
        "title": "Manage Azure updates",
        "url": "https://learn.microsoft.com/training/modules/manage-azure-updates/"
      }
    },
    {
      "term": "Hybrid Runbook Worker (extension-based)",
      "def": "VM extension that lets Azure Automation runbooks run on an Azure VM or Arc-enabled server, using its managed identity.",
      "notes": "Not limited by the three-hour fair share; replaced the retired agent-based worker."
    },
    {
      "term": "Fair share",
      "def": "Azure Automation rule that stops sandbox runbook jobs running longer than three hours.",
      "notes": "Use child runbooks or a Hybrid Runbook Worker for long jobs."
    }
  ],
  "quiz": [
    {
      "q": "Which statement about Windows Admin Center in the Azure portal for an Azure VM is true?",
      "opts": [
        "It needs no extension inside the VM",
        "It installs an extension and is best reached over the VM private IP",
        "It only works for Windows Server 2025",
        "It requires Remote Desktop to be enabled"
      ],
      "ans": 1,
      "topicIdx": 0,
      "exp": "The portal installs the AdminCenter extension in the VM; Microsoft recommends connecting over the private IP instead of opening port 6516 publicly."
    },
    {
      "q": "You must solve the second hop with the least exposure of credentials and without Domain Admin rights. What should you use?",
      "opts": [
        "CredSSP",
        "Unconstrained Kerberos delegation",
        "Resource-based Kerberos constrained delegation",
        "Adding the servers to TrustedHosts"
      ],
      "ans": 2,
      "topicIdx": 1,
      "exp": "Resource-based constrained delegation stores no credentials and is set by whoever can update the resource computer object."
    },
    {
      "q": "Which cmdlet creates a JEA endpoint from a .pssc file?",
      "opts": [
        "Register-PSSessionConfiguration",
        "New-PSRoleCapabilityFile",
        "Enable-PSRemoting",
        "New-PSSession"
      ],
      "ans": 0,
      "topicIdx": 2,
      "exp": "Register-PSSessionConfiguration -Path registers the session configuration as a named endpoint."
    },
    {
      "q": "What is the OpenSSH Server state on a new Windows Server 2025 installation?",
      "opts": [
        "Not present; install it from Features on Demand",
        "Installed and running",
        "Installed but not enabled",
        "Only available on Server Core"
      ],
      "ans": 2,
      "topicIdx": 3,
      "exp": "Windows Server 2025 includes OpenSSH Server but leaves sshd disabled until you enable Remote SSH Access."
    },
    {
      "q": "You want Azure Policy to set the minimum password length inside Arc-enabled Windows servers and fix it if someone changes it. Which assignment type do you need?",
      "opts": [
        "Audit",
        "ApplyAndMonitor",
        "AuditIfNotExists",
        "ApplyAndAutoCorrect"
      ],
      "ans": 3,
      "topicIdx": 4,
      "exp": "ApplyAndAutoCorrect applies the setting and corrects drift at the next evaluation."
    },
    {
      "q": "Which statement about Azure Update Manager and Arc-enabled servers is correct?",
      "opts": [
        "A Log Analytics workspace is required",
        "Periodic assessment runs every 24 hours when enabled",
        "Only Linux servers are supported",
        "The MMA agent must be installed first"
      ],
      "ans": 1,
      "topicIdx": 5,
      "exp": "Update Manager needs no Log Analytics workspace or legacy agent and assesses every 24 hours with periodic assessment."
    },
    {
      "q": "Which Arc-enabled server feature lets you block the Custom Script Extension locally?",
      "opts": [
        "An Azure Policy deny assignment",
        "azcmagent config set extensions.blocklist",
        "A resource lock",
        "Machine Configuration Audit mode"
      ],
      "ans": 1,
      "topicIdx": 4,
      "exp": "The agent-side allowlist and blocklist are configured locally and cannot be overridden from Azure."
    },
    {
      "q": "Which group lets a non-administrator sign in with Remote Desktop to a member server?",
      "opts": [
        "Remote Management Users",
        "OpenSSH Users",
        "Remote Desktop Users",
        "Event Log Readers"
      ],
      "ans": 2,
      "topicIdx": 3,
      "exp": "Members of Remote Desktop Users get the right to sign in through Remote Desktop Services."
    }
  ],
  "practice": [
    {
      "q": "Contoso has an Azure VM named VM1 that runs Windows Server 2022 and has no public IP address. Administrators connect to the Contoso virtual network through a site-to-site VPN. You need administrators to manage files, services and the registry on VM1 from the Azure portal without opening an inbound port to the internet. What should you do first?",
      "o": [
        "Enable Azure Bastion and connect with RDP",
        "Install the Windows Admin Center extension on VM1 from the Azure portal",
        "Install the Windows Admin Center gateway on a domain controller",
        "Add VM1 to the TrustedHosts list on each workstation"
      ],
      "a": "B",
      "e": "Windows Admin Center in the Azure portal requires its VM extension inside VM1. Users then connect over the private IP through the VPN, so no internet-facing inbound rule is needed.",
      "w": {
        "A": "Bastion gives an RDP or SSH session, not the Windows Admin Center tools in the portal that the question asks for.",
        "C": "Installing the gateway on a domain controller is not a supported configuration.",
        "D": "TrustedHosts only affects WinRM authentication checks; it does not provide portal-based management."
      }
    },
    {
      "q": "You installed the Windows Admin Center extension on an Azure VM. A help desk engineer who holds the Contributor role on the VM receives a Failed to connect message. You need the engineer to be able to sign in by using the principle of least privilege. Which role should you assign?",
      "o": [
        "Owner on the resource group",
        "Virtual Machine Administrator Login",
        "User Access Administrator on the VM",
        "Windows Admin Center Administrator Login on the VM"
      ],
      "a": "D",
      "e": "Access to Windows Admin Center in the portal is controlled by the Windows Admin Center Administrator Login role; Contributor or Owner alone does not let a user sign in.",
      "w": {
        "A": "Owner grants far more than needed and still does not grant Windows Admin Center sign-in by itself.",
        "B": "Virtual Machine Administrator Login is for Microsoft Entra sign-in to the VM over RDP or SSH, not for Windows Admin Center.",
        "C": "User Access Administrator manages role assignments; it does not grant sign-in."
      }
    },
    {
      "q": "An administrator on SRV-ADM uses Enter-PSSession to connect to SRV-APP and then runs Copy-Item from \\\\SRV-FILE\\Builds. The command fails with an access denied error. The administrator has rights to the share. You need to resolve the issue without storing or caching credentials on SRV-APP and without Domain Admin rights. What should you do?",
      "o": [
        "Enable CredSSP on SRV-ADM and SRV-APP",
        "Configure unconstrained delegation on SRV-APP",
        "Set PrincipalsAllowedToDelegateToAccount on the SRV-FILE computer object to SRV-APP",
        "Add SRV-FILE to the TrustedHosts list on SRV-APP"
      ],
      "a": "C",
      "e": "Resource-based Kerberos constrained delegation is configured on the resource (SRV-FILE) and lists SRV-APP as allowed to delegate. It stores no credentials and does not need Domain Admin rights.",
      "w": {
        "A": "CredSSP caches the credentials on SRV-APP, which the requirement forbids.",
        "B": "Unconstrained delegation gives no control over where credentials are used and is not recommended.",
        "D": "TrustedHosts suppresses the WinRM identity check; it does not delegate credentials."
      }
    },
    {
      "q": "Fabrikam has a workgroup server named WEB01. From a domain-joined workstation you try Enter-PSSession WEB01 -Credential WEB01\\Admin and receive an error that the server identity cannot be verified. You need to connect over HTTP with the least effort. What should you do on the workstation?",
      "o": [
        "Add WEB01 to the WinRM client TrustedHosts list",
        "Run Enable-WSManCredSSP -Role Server",
        "Register a JEA endpoint on the workstation",
        "Open TCP 3389 in Windows Firewall"
      ],
      "a": "A",
      "e": "Kerberos cannot authenticate a workgroup computer, so WinRM refuses NTLM to an unverified host unless the host is in the client TrustedHosts list (or HTTPS is used).",
      "w": {
        "B": "CredSSP server role is configured on the target and is about delegation, not host identity.",
        "C": "A JEA endpoint on the workstation does not affect connecting to WEB01.",
        "D": "TCP 3389 is Remote Desktop, not PowerShell remoting."
      }
    },
    {
      "q": "Members of the CONTOSO\\DNS-Ops group must be able to restart only the DNS Server service on DC1 through PowerShell, without being members of any administrative group. Which two files should you create? (Choose two.)",
      "o": [
        "A role capability file that allows Restart-Service with ValidateSet DNS",
        "A DSC configuration that grants Log on as a service",
        "A session configuration file that maps CONTOSO\\DNS-Ops to the role and uses a virtual account",
        "A Group Policy Restricted Groups entry that adds DNS-Ops to Server Operators"
      ],
      "a": "AC",
      "e": "JEA needs a .psrc that limits the role to Restart-Service -Name DNS and a .pssc that maps the group to that role and runs commands as a virtual account; registering the .pssc creates the endpoint.",
      "w": {
        "B": "Log on as a service is a user right for service accounts and has nothing to do with a constrained remoting endpoint.",
        "D": "Server Operators is an administrative group with broad rights on DCs, which the requirement rules out."
      }
    },
    {
      "q": "You registered a JEA endpoint named HelpDesk on FS1. A help desk user runs Enter-PSSession -ComputerName FS1 and receives access denied. The user is correctly mapped in the session configuration. What should the user do?",
      "o": [
        "Run the command with -Authentication CredSSP",
        "Add -ConfigurationName HelpDesk to the command",
        "Use Invoke-Command instead of Enter-PSSession",
        "Run Enable-PSRemoting on the client"
      ],
      "a": "B",
      "e": "Without -ConfigurationName the client connects to the default endpoint, which allows only administrators. Naming the JEA endpoint connects the user to the constrained session.",
      "w": {
        "A": "CredSSP changes authentication and delegation; it does not select the JEA endpoint.",
        "C": "Invoke-Command also targets the default endpoint unless -ConfigurationName is given.",
        "D": "Enable-PSRemoting configures a computer to accept connections; it is not needed on a client to connect out."
      }
    },
    {
      "q": "You are designing a JEA role for operators who must view and stop hung processes on application servers. Which VisibleCmdlets entry should you use?",
      "o": [
        "'Microsoft.PowerShell.Management\\*-Process'",
        "'*'",
        "'Microsoft.PowerShell.Management\\Get-Process', 'Microsoft.PowerShell.Management\\Stop-Process'",
        "'Start-Process', 'Stop-Process'"
      ],
      "a": "C",
      "e": "Listing Get-Process and Stop-Process explicitly gives exactly the needed commands. Wildcards would also expose Start-Process, which can launch any program with the endpoint administrator rights.",
      "w": {
        "A": "The wildcard includes Start-Process, which lets a user break out of the JEA boundary.",
        "B": "Exposing every cmdlet removes the point of JEA.",
        "D": "Start-Process is not needed and is dangerous; Get-Process is missing for viewing processes."
      }
    },
    {
      "q": "Contoso deploys new servers that run Windows Server 2025. Administrators who are members of the local Administrators group must sign in with SSH keys. You need to enable key-based SSH access with the least administrative effort. Which two actions should you perform? (Choose two.)",
      "o": [
        "Start the sshd service and set its startup type to Automatic",
        "Install OpenSSH Server by running Add-WindowsCapability",
        "Open TCP port 5986 in Windows Firewall",
        "Add the administrators public keys to %ProgramData%\\ssh\\administrators_authorized_keys"
      ],
      "a": "AD",
      "e": "On Windows Server 2025, OpenSSH Server is already installed but disabled, so you only start sshd and make it automatic. For members of Administrators, the server reads public keys from administrators_authorized_keys, not from the user profile.",
      "w": {
        "B": "Windows Server 2025 already includes OpenSSH Server; installing the capability is needed only on Windows Server 2019 and 2022.",
        "C": "TCP 5986 is the WinRM HTTPS listener; SSH uses TCP 22, and enabling sshd configures its firewall rule."
      }
    },
    {
      "q": "Users report that Remote Desktop to APP7 is disabled again every 90 minutes, even after an administrator enables it in System Properties. What should you check first?",
      "o": [
        "Whether Network Level Authentication is enabled on APP7",
        "The Remote Desktop Users group membership",
        "The resultant Group Policy for Allow users to connect remotely by using Remote Desktop Services",
        "Whether the sshd service is running"
      ],
      "a": "C",
      "e": "A GPO that disables the Remote Desktop connection policy overrides the local fDenyTSConnections value at each policy refresh. gpresult /H shows the winning GPO.",
      "w": {
        "A": "NLA changes how users authenticate; it does not turn Remote Desktop off.",
        "B": "Group membership controls who may sign in, not whether the listener is enabled.",
        "D": "sshd is the OpenSSH server and is unrelated to RDP."
      }
    },
    {
      "q": "Contoso must onboard 400 on-premises Windows Server 2022 machines to Azure Arc by using a script deployed through Configuration Manager. The script must run without user interaction. What should you create first?",
      "o": [
        "A service principal assigned the Azure Connected Machine Onboarding role",
        "A Log Analytics workspace",
        "A user account with the Global Administrator role",
        "An Automation account with a Run As account"
      ],
      "a": "A",
      "e": "At-scale, non-interactive onboarding uses azcmagent connect with a service principal that holds the Azure Connected Machine Onboarding role, which grants only what onboarding needs.",
      "w": {
        "B": "A workspace is not required to onboard machines to Azure Arc.",
        "C": "Global Administrator is a Microsoft Entra role with far too much power and still needs interactive sign-in.",
        "D": "Run As accounts are retired, and Automation is not used to onboard Arc machines."
      }
    },
    {
      "q": "Your security team allows only outbound HTTPS from the datacenter to the internet. You plan to onboard servers to Azure Arc. Which inbound firewall rule must you create on each server?",
      "o": [
        "TCP 443 from the AzureArcInfrastructure service tag",
        "TCP 5985 from Azure",
        "TCP 6516 from the Azure portal",
        "No inbound rule"
      ],
      "a": "D",
      "e": "The Connected Machine agent makes only outbound connections over TCP 443, so no inbound rule is required. Extensions and Windows Admin Center also work over that outbound channel.",
      "w": {
        "A": "Service tags are used for outbound allow rules; the agent never needs inbound 443.",
        "B": "Azure does not connect to WinRM on Arc servers.",
        "C": "6516 is used by the Windows Admin Center extension on Azure VMs, not by Arc-enabled servers."
      }
    },
    {
      "q": "An administrator built a Windows Server golden image, connected it to Azure Arc to test it, and then cloned 30 servers from it. The cloned servers show as disconnected and log 429 errors. What should you do on each clone?",
      "o": [
        "Reinstall the Azure Monitor Agent extension",
        "Run azcmagent disconnect --force-local-only, then azcmagent connect",
        "Delete the Microsoft.HybridCompute resource provider registration",
        "Run sysprep /generalize"
      ],
      "a": "B",
      "e": "All clones share the resource ID recorded in the image. Disconnecting locally and reconnecting gives each machine its own Arc resource.",
      "w": {
        "A": "The extension is not the problem; the machines share one Arc identity.",
        "C": "Unregistering the resource provider would break all Arc-enabled servers in the subscription.",
        "D": "Generalizing an already running server does not fix the duplicate Arc resource and would reset the OS identity."
      }
    },
    {
      "q": "You must make sure that the Windows Firewall stays enabled on all Arc-enabled servers in the RG-Branch resource group. If someone turns it off, it must be turned back on automatically. What should you use?",
      "o": [
        "An Azure Policy machine configuration definition assigned with ApplyAndAutoCorrect",
        "Azure Update Manager with a maintenance configuration",
        "A Custom Script Extension that runs once",
        "Microsoft Entra Conditional Access"
      ],
      "a": "A",
      "e": "Machine Configuration applies OS settings through Azure Policy; ApplyAndAutoCorrect re-applies the setting at the next evaluation when it drifts.",
      "w": {
        "B": "Update Manager installs updates; it does not enforce firewall settings.",
        "C": "A one-time script would not detect or correct later drift.",
        "D": "Conditional Access controls sign-in to cloud apps, not settings inside servers."
      }
    },
    {
      "q": "You need to collect Windows event logs from 50 Arc-enabled servers into a Log Analytics workspace. Which two components should you deploy? (Choose two.)",
      "o": [
        "The Log Analytics agent (MMA)",
        "The Azure Monitor Agent extension",
        "The Dependency agent only",
        "A data collection rule associated with the servers"
      ],
      "a": "BD",
      "e": "Azure Monitor Agent collects data according to data collection rules; installing the extension alone does not start collection until a DCR is associated.",
      "w": {
        "A": "The Log Analytics agent (MMA) is retired; use Azure Monitor Agent.",
        "C": "The Dependency agent maps processes and connections for VM insights; it does not collect event logs by itself."
      }
    },
    {
      "q": "Contoso wants Azure Update Manager to show the missing updates for all Arc-enabled servers without an administrator selecting Check for updates. You need a solution that also covers servers onboarded in the future. What should you do?",
      "o": [
        "Create a maintenance configuration with Never reboot",
        "Assign the Configure periodic checking for missing system updates on Azure Arc-enabled servers policy with a remediation task",
        "Create an Automation runbook that runs Get-WindowsUpdate daily",
        "Install WSUS and point the servers to it"
      ],
      "a": "B",
      "e": "The built-in Modify policy enables periodic assessment (every 24 hours) on current machines through remediation and on new machines as they are created in scope.",
      "w": {
        "A": "A maintenance configuration schedules installations; it does not by itself enable periodic assessment.",
        "C": "A custom runbook does not feed Update Manager assessment data.",
        "D": "WSUS can be an update source, but it does not populate Update Manager assessments."
      }
    },
    {
      "q": "A maintenance configuration for Windows servers has a 2-hour window that starts at 01:00 and the reboot setting Reboot if required. At 02:52 the last update finishes and a reboot is required. What happens?",
      "o": [
        "The server reboots at 02:52",
        "The maintenance window is extended by 30 minutes",
        "The installed update is rolled back",
        "The reboot is skipped because less than 10 minutes remain in the window"
      ],
      "a": "D",
      "e": "On Windows, Update Manager starts a reboot only if at least 10 minutes remain in the maintenance window; at 02:52 only 8 minutes remain.",
      "w": {
        "A": "Starting the reboot would require at least 10 minutes left in the window.",
        "B": "Update Manager does not extend the window automatically.",
        "C": "Updates are not rolled back; the reboot is simply not performed in this window."
      }
    },
    {
      "q": "An Azure Automation PowerShell runbook copies data between on-premises file servers and runs for about five hours. Jobs end with the status Stopped. You need the runbook to complete. Which two actions should you perform? (Choose two.)",
      "o": [
        "Convert the runbook to a Graphical runbook",
        "Install the Hybrid Worker extension on an Arc-enabled file server and add it to a Hybrid Worker group",
        "Configure the runbook to run on the Hybrid Worker group",
        "Increase the job timeout in the Automation account settings"
      ],
      "a": "BC",
      "e": "Fair share stops sandbox jobs after three hours. An extension-based Hybrid Runbook Worker is not limited by fair share and can also reach the on-premises shares; you must select the worker group as the run target.",
      "w": {
        "A": "Graphical runbooks run in the same sandbox and are subject to the same fair share limit.",
        "D": "There is no account setting that lifts the three-hour fair share limit for sandbox jobs."
      }
    }
  ]
};
