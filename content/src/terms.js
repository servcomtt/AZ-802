'use strict';
// Terminology groups (one per skill area), generated once from each chapter's flashcards; edit freely.
module.exports = [
  {
    "id": "tg1",
    "label": "1.0 Deploy and manage AD DS",
    "badge": "1.0",
    "color": "#0078d4",
    "bg": "#0078d41f",
    "terms": [
      {
        "name": "RODC",
        "def": "Read-only domain controller: inbound-only replication, read-only database and DNS, caches only passwords allowed by its password replication policy."
      },
      {
        "name": "Password Replication Policy",
        "def": "The Allowed and Denied lists that decide which account passwords an RODC may cache. Deny wins."
      },
      {
        "name": "FSMO roles",
        "def": "Five single-master operations: schema master and domain naming master (forest), RID master, PDC emulator and infrastructure master (each domain)."
      },
      {
        "name": "PDC emulator",
        "def": "Domain FSMO role that is the time source, handles urgent password changes and account lockout, and is the default target for GPO editing."
      },
      {
        "name": "Forest trust",
        "def": "A transitive trust between two forest root domains covering all domains in both forests, but not extended to a third forest."
      },
      {
        "name": "Selective authentication",
        "def": "Trust setting that lets trusted users authenticate only to computers where they hold the Allowed to authenticate permission."
      },
      {
        "name": "Site link",
        "def": "Logical path between sites with a cost (default 100), schedule and replication interval (default 180 minutes, minimum 15)."
      },
      {
        "name": "Tombstone lifetime",
        "def": "How long deleted objects are kept as tombstones before garbage collection; 180 days by default in current forests."
      },
      {
        "name": "gMSA",
        "def": "Group Managed Service Account: one service identity for many hosts, password computed by DCs from the KDS root key and rotated every 30 days by default."
      },
      {
        "name": "dMSA",
        "def": "Delegated Managed Service Account (Windows Server 2025): machine-bound account with randomized keys that can replace a legacy service account and disable its password."
      },
      {
        "name": "AGDLP",
        "def": "Accounts into Global groups, Global groups into Domain Local groups, Permissions to the Domain Local group."
      },
      {
        "name": "Item-level targeting",
        "def": "Group Policy preference feature that applies an individual preference item only when conditions (group, OS, IP range, site...) match."
      }
    ]
  },
  {
    "id": "tg2",
    "label": "2.0 Manage Windows Server instances and workloads in a hybrid environment",
    "badge": "2.0",
    "color": "#8661c5",
    "bg": "#8661c51f",
    "terms": [
      {
        "name": "Windows Admin Center",
        "def": "Free browser-based tool that replaces many MMC and Server Manager tasks for Windows Server and Windows clients."
      },
      {
        "name": "Windows Admin Center Administrator Login",
        "def": "Azure role required (with Reader) to connect to a VM or Arc server through Windows Admin Center in the portal."
      },
      {
        "name": "Second hop problem",
        "def": "A remote session cannot access a third computer because the user credentials were not delegated to the intermediate server."
      },
      {
        "name": "Resource-based Kerberos constrained delegation",
        "def": "Delegation configured on the resource computer object with PrincipalsAllowedToDelegateToAccount, listing which servers may delegate to it."
      },
      {
        "name": "CredSSP",
        "def": "Authentication that delegates the user credentials to the remote server, solving the second hop but caching credentials there."
      },
      {
        "name": "JEA",
        "def": "Just Enough Administration: a constrained PowerShell remoting endpoint that exposes only approved commands, run under a privileged virtual account or gMSA."
      },
      {
        "name": "administrators_authorized_keys",
        "def": "File under %ProgramData%\\ssh that holds public keys for administrator accounts on Windows OpenSSH."
      },
      {
        "name": "Azure Connected Machine agent",
        "def": "Agent (azcmagent, HIMDS service) that connects a non-Azure server to Azure Arc over outbound TCP 443."
      },
      {
        "name": "Azure Machine Configuration",
        "def": "Azure Policy feature (formerly Guest Configuration) that audits or applies OS settings inside Azure VMs and Arc-enabled servers using DSC."
      },
      {
        "name": "Maintenance configuration",
        "def": "Azure resource that holds an Update Manager schedule: start time, window length, recurrence, update classifications and reboot setting."
      },
      {
        "name": "Hybrid Runbook Worker (extension-based)",
        "def": "VM extension that lets Azure Automation runbooks run on an Azure VM or Arc-enabled server, using its managed identity."
      },
      {
        "name": "Fair share",
        "def": "Azure Automation rule that stops sandbox runbook jobs running longer than three hours."
      }
    ]
  },
  {
    "id": "tg3",
    "label": "3.0 Manage virtual machines",
    "badge": "3.0",
    "color": "#107c10",
    "bg": "#107c101f",
    "terms": [
      {
        "name": "PowerShell Direct",
        "def": "PowerShell remoting from a Hyper-V host into a local, running Windows guest over the VMBus, using -VMName or -VMId."
      },
      {
        "name": "Enhanced Session Mode",
        "def": "VMConnect session that uses RDP over the VMBus to add clipboard, drive, printer, USB and audio redirection."
      },
      {
        "name": "Integration services",
        "def": "Host-guest services such as heartbeat, shutdown, time sync, KVP, VSS, guest services and PowerShell Direct."
      },
      {
        "name": "Dynamic Memory",
        "def": "Hyper-V feature that adjusts VM memory between minimum and maximum values based on demand, using buffer and weight."
      },
      {
        "name": "Nested virtualization",
        "def": "Running Hyper-V inside a Hyper-V VM by exposing virtualization extensions to the guest."
      },
      {
        "name": "Discrete Device Assignment",
        "def": "Passing an entire PCIe device such as an NVMe drive or GPU to one VM."
      },
      {
        "name": "GPU partitioning",
        "def": "Sharing one physical GPU between VMs, each receiving a dedicated partition via SR-IOV."
      },
      {
        "name": "Production checkpoint",
        "def": "Default Hyper-V checkpoint that uses VSS (or Linux file-system freeze) and captures no memory state."
      },
      {
        "name": "Switch Embedded Teaming",
        "def": "NIC teaming built into the Hyper-V virtual switch, switch-independent, supporting RDMA."
      },
      {
        "name": "Hyper-V Replica Broker",
        "def": "Clustered role that lets a failover cluster act as a Hyper-V Replica source or target."
      },
      {
        "name": "Availability set",
        "def": "Logical group that spreads VMs across up to 3 fault domains and 20 update domains in one datacenter."
      },
      {
        "name": "Just-in-time VM access",
        "def": "Defender for Servers Plan 2 feature that keeps management ports closed in the NSG and opens them per approved request."
      },
      {
        "name": "Azure Bastion",
        "def": "Managed service that provides browser-based RDP and SSH to VMs over TLS without public IPs on the VMs."
      }
    ]
  },
  {
    "id": "tg4",
    "label": "4.0 Implement and manage an on-premises and hybrid networking infrastructure",
    "badge": "4.0",
    "color": "#008575",
    "bg": "#0085751f",
    "terms": [
      {
        "name": "Active Directory-integrated zone",
        "def": "DNS zone stored in AD DS and replicated by AD replication, writable on every DNS server on a DC that holds it."
      },
      {
        "name": "Secure dynamic update",
        "def": "Dynamic update mode in which only authenticated computers can create or change their records (Kerberos-signed)."
      },
      {
        "name": "Stub zone",
        "def": "Zone that holds only the SOA, NS and glue A records of another zone, so it knows that zone's authoritative servers."
      },
      {
        "name": "Conditional forwarder",
        "def": "Rule that sends queries for one DNS namespace to specific DNS servers."
      },
      {
        "name": "Aging and scavenging",
        "def": "Process that timestamps dynamic records and deletes those not refreshed within the no-refresh plus refresh intervals."
      },
      {
        "name": "Azure DNS Private Resolver",
        "def": "Managed Azure service with inbound and outbound endpoints for hybrid DNS between Azure virtual networks and on-premises networks."
      },
      {
        "name": "Azure Private DNS zone",
        "def": "Private DNS zone resolvable only from virtual networks linked to it, with optional VM autoregistration."
      },
      {
        "name": "Zone scope",
        "def": "Separate copy of a DNS zone that holds its own records, selected by a DNS policy."
      },
      {
        "name": "Key Signing Key",
        "def": "DNSSEC key that signs the DNSKEY records of a zone; its hash is published as a DS record in the parent."
      },
      {
        "name": "Name Resolution Policy Table",
        "def": "Client-side rule table, usually deployed by Group Policy, that can require DNSSEC validation for a namespace."
      },
      {
        "name": "DHCP authorization",
        "def": "Listing a DHCP server in AD DS so that a domain-joined server is allowed to lease addresses."
      },
      {
        "name": "DHCP failover",
        "def": "Relationship in which two DHCP servers share IPv4 scopes and lease data in load balance or hot standby mode."
      },
      {
        "name": "MCLT",
        "def": "Maximum client lead time: the longest a failover partner can extend a lease beyond what its partner knows."
      }
    ]
  },
  {
    "id": "tg5",
    "label": "5.0 Manage storage and file services",
    "badge": "5.0",
    "color": "#ca5010",
    "bg": "#ca50101f",
    "terms": [
      {
        "name": "Sync group",
        "def": "The Azure File Sync topology unit: one cloud endpoint (Azure file share) plus one or more server endpoints."
      },
      {
        "name": "Cloud tiering",
        "def": "Azure File Sync feature that keeps the namespace and hot files on the server and leaves cold file content only in Azure."
      },
      {
        "name": "Default share-level permission",
        "def": "An Azure Files setting that grants one RBAC-equivalent role to every authenticated identity on all shares in the storage account."
      },
      {
        "name": "Storage File Data SMB Admin",
        "def": "Azure RBAC role that grants share access plus take-ownership rights so admins can set ACLs without the storage account key."
      },
      {
        "name": "SMB over QUIC",
        "def": "SMB carried in a TLS 1.3 QUIC tunnel on UDP 443, for secure access to edge file servers without a VPN."
      },
      {
        "name": "File screen",
        "def": "FSRM rule that blocks (active) or only reports (passive) saving of chosen file types in a folder."
      },
      {
        "name": "Windows Server 2008 mode",
        "def": "Domain-based DFS namespace mode that scales beyond about 5,000 folders and supports access-based enumeration."
      },
      {
        "name": "Nested resiliency",
        "def": "Storage Spaces Direct option for exactly two servers that survives two simultaneous hardware failures."
      },
      {
        "name": "Storage Replica log volume",
        "def": "The separate, fast volume on each side that records writes before they are replicated."
      },
      {
        "name": "SMB Direct",
        "def": "SMB 3 over RDMA adapters (iWARP, RoCE, InfiniBand) for high throughput with low CPU use."
      },
      {
        "name": "Dedicated Storage QoS policy",
        "def": "A policy whose minimum and maximum IOPS apply to each VHDX separately."
      },
      {
        "name": "BitLocker key package",
        "def": "Data used with repair-bde and the recovery password or key to rebuild a damaged BitLocker volume."
      }
    ]
  },
  {
    "id": "tg6",
    "label": "6.0 Secure Windows Server infrastructure",
    "badge": "6.0",
    "color": "#d13438",
    "bg": "#d134381f",
    "terms": [
      {
        "name": "Exploit protection",
        "def": "Built-in process mitigations (DEP, CFG, ASLR, SEHOP and per-program options) configured as system or program settings, with an audit mode."
      },
      {
        "name": "SmartScreen: Warn and prevent bypass",
        "def": "Group Policy option that shows the SmartScreen warning for unknown or malicious apps and gives the user no way to continue."
      },
      {
        "name": "App Control for Business",
        "def": "Allowlisting technology (formerly WDAC) that lets only trusted code run; audit mode logs event 3076, enforcement logs 3077."
      },
      {
        "name": "Supplemental policy",
        "def": "App Control policy that expands one base policy, which must allow supplemental policies (option 17). Base plus supplemental is a union."
      },
      {
        "name": "Credential Guard",
        "def": "VBS-based isolation of LSA secrets that blocks pass-the-hash and pass-the-ticket; default on WS2025 members that meet requirements, not recommended on DCs."
      },
      {
        "name": "OSConfig",
        "def": "Windows Server 2025 security configuration stack that applies role-aware baselines with drift control through PowerShell, Azure Policy machine configuration or other tools."
      },
      {
        "name": "Windows LAPS",
        "def": "Built-in solution that randomizes, rotates and backs up a local admin (or DSRM) password to AD or Entra ID."
      },
      {
        "name": "Defender for Servers Plan 2",
        "def": "Adds file integrity monitoring, JIT VM access, agentless scanning and a 500 MB per day ingestion benefit to the Plan 1 Defender for Endpoint integration."
      },
      {
        "name": "Domain isolation",
        "def": "IPsec connection security rules that require domain members to authenticate (Kerberos V5) before they can communicate with protected computers."
      },
      {
        "name": "PSO",
        "def": "Password Settings Object for a fine-grained password policy, applied to users or global security groups; lowest Precedence wins."
      },
      {
        "name": "Protected Users",
        "def": "Global security group whose members cannot use NTLM, DES/RC4 pre-authentication, delegation or cached credentials and get a 240-minute TGT."
      },
      {
        "name": "Authentication policy silo",
        "def": "Container that applies an authentication policy to users, computers and service accounts to restrict where privileged accounts can sign in."
      },
      {
        "name": "AdminSDHolder",
        "def": "Object whose ACL SDProp copies to protected accounts and groups every 60 minutes, disabling inheritance on them."
      }
    ]
  },
  {
    "id": "tg7",
    "label": "7.0 Monitor and troubleshoot Windows Server environments",
    "badge": "7.0",
    "color": "#5c2d91",
    "bg": "#5c2d911f",
    "terms": [
      {
        "name": "Data collector set",
        "def": "A named group of performance counter, event trace, configuration and alert collectors that runs on demand or on a schedule."
      },
      {
        "name": "Performance Counter Alert",
        "def": "A DCS collector that fires when a counter goes over or under a limit."
      },
      {
        "name": "System Insights",
        "def": "Local predictive analytics in Windows Server 2019 and later that forecasts CPU, network, total storage and volume usage."
      },
      {
        "name": "Source-initiated subscription",
        "def": "Event forwarding where sources learn the collector address from Group Policy and push events to it."
      },
      {
        "name": "Data collection rule (DCR)",
        "def": "Azure Monitor object that defines data sources (events, counters) and destinations for the Azure Monitor Agent."
      },
      {
        "name": "Action group",
        "def": "Reusable list of notifications and actions (email, SMS, webhook, runbook) that alert rules call."
      },
      {
        "name": "VM Insights",
        "def": "Azure Monitor experience with standard performance charts for Azure VMs and Arc-enabled servers, plus an optional dependency map."
      },
      {
        "name": "Packet Monitor (pktmon)",
        "def": "In-box packet capture and drop-detection tool in Windows Server 2019 and later."
      },
      {
        "name": "azcmagent check",
        "def": "Arc agent command that tests connectivity to the required Azure Arc endpoints."
      },
      {
        "name": "Authoritative restore",
        "def": "Restore from backup in DSRM followed by ntdsutil marking objects so they overwrite newer copies through replication."
      },
      {
        "name": "Lingering object",
        "def": "An object deleted on other DCs that still exists on a DC that was offline longer than the tombstone lifetime."
      },
      {
        "name": "Secure channel",
        "def": "The authenticated channel between a domain member and a DC, based on the machine account password."
      }
    ]
  }
];
