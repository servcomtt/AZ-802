'use strict';
// AZ-802: Administering Windows Server. Skill areas, weights and skills are copied from the Microsoft Learn
// "Study guide for Exam AZ-802: Administering Windows Server" (fetched 2026-12-14):
// https://learn.microsoft.com/credentials/certifications/resources/study-guides/az-802
// pct is this app's integer weight inside each official range (they must sum to 100); range is the official figure.
const O = (num, title, bullets) => ({ num, title, bullets });

const objectives = {
  '1.1': O('1.1', 'Deploy and manage AD DS domain controllers', ['Deploy and manage domain controllers locally', 'Deploy and manage domain controllers in Azure', 'Deploy Read-Only Domain Controllers (RODCs)', 'Manage account security on an RODC', 'Manage and troubleshoot Flexible Single-Master Operations (FSMO) roles']),
  '1.2': O('1.2', 'Configure and manage multi-site, multi-domain, and multi-forest environments', ['Configure domain and forest trust relationships', 'Configure and manage AD DS sites', 'Configure and manage AD DS replication']),
  '1.3': O('1.3', 'Create and manage AD DS security principals', ['Create and manage AD DS users and groups', 'Manage users and groups in multi-domain or multi-forest environments', 'Select and manage service accounts']),
  '1.4': O('1.4', 'Manage Windows Server by using domain-based Group Policies', ['Implement Group Policy', 'Implement Group Policy preferences']),
  '2.1': O('2.1', 'Configure remote management for Windows Server instances in a hybrid environment', ['Deploy and manage Windows Admin Center on-premises and in the Azure portal', 'Configure remote management by using PowerShell, including double-hop and Just Enough Administration (JEA)', 'Configure and manage remote Secure Shell (SSH)', 'Configure and manage remote desktop access']),
  '2.2': O('2.2', 'Manage Windows Server instances and workloads by using Azure services in a hybrid environment', ['Implement Azure Arc–enabled Windows Server instances', 'Implement device configuration by using Azure Arc', 'Deploy Azure services with virtual machine (VM) extensions on non–Azure machines', 'Manage updates by using Azure Update Manager', 'Create and run Azure Automation runbooks']),
  '3.1': O('3.1', 'Manage Hyper-V and guest VM', ['Enable Enhanced Session Mode', 'Manage VMs remotely by using PowerShell, PowerShell Direct, and SSH Direct for Linux guests', 'Enable nested virtualization', 'Configure VM memory settings', 'Configure integration services', 'Configure device assignment', 'Configure GPU partitioning', 'Manage VM checkpoints', 'Implement high availability for Hyper-V VMs', 'Manage Hyper-V virtual hard disks', 'Configure Hyper-V network adapter', 'Configure network interface card (NIC) teaming on the Hyper-V host and VM', 'Configure Hyper-V Virtual Switch', 'Configure Hyper-V Replica']),
  '3.2': O('3.2', 'Manage Windows Server VMs in Azure', ['Manage storage for Windows Server VMs in Azure', 'Manage capacity, including resizing and VM scale sets', 'Manage availability sets and zones', 'Manage just-in-time (JIT) VM access and Azure Bastion', 'Manage Azure Virtual Machines network configuration']),
  '4.1': O('4.1', 'Implement on-premises and hybrid name resolution', ['Integrate domain name system (DNS) with AD DS', 'Create and manage DNS zones and records', 'Configure DNS forwarding and conditional forwarding', 'Configure DNS name resolution in a hybrid environment', 'Implement DNS policies', 'Implement DNS security extensions (DNSSEC)']),
  '4.2': O('4.2', 'Manage IP addressing in on-premises and hybrid scenarios', ['Implement and configure the Dynamic Host Configuration Protocol (DHCP) server role', 'Troubleshoot IP addressing in hybrid environments', 'Create and manage DHCP scopes', 'Create IP reservations', 'Implement high availability for DHCP']),
  '5.1': O('5.1', 'Configure and manage Azure Files', ['Create and manage Azure file shares', 'Manage permissions for Azure file shares', 'Configure and manage Azure File Sync', 'Monitor Azure File Sync', 'Migrate Distributed File System (DFS) to Azure File Sync', 'Migrate from file shares to Azure Files']),
  '5.2': O('5.2', 'Configure and manage Windows Server file shares', ['Configure access to Windows Server file shares', 'Configure File Server Resource Manager (FSRM)', 'Implement and configure DFS', 'Configure Server Message Block (SMB) over QUIC', 'Configure SMB settings and management']),
  '5.3': O('5.3', 'Configure Windows Server storage', ['Configure disks and volumes', 'Configure and manage Storage Spaces', 'Implement and manage Storage Spaces Direct', 'Configure and manage Storage Replica', 'Configure Data Deduplication', 'Configure SMB direct (SMB over Remote Direct Memory Access [RDMA])', 'Configure Storage QoS', 'Select and configure file systems, including NTFS and ReFS', 'Configure and manage iSCSI', 'Manage BitLocker Drive Encryption', 'Manage and recover encrypted volumes']),
  '6.1': O('6.1', 'Secure Windows Server operating system', ['Configure and manage exploit protection', 'Configure and manage Application Control for Windows', 'Configure and manage Credential Guard', 'Configure Microsoft Defender SmartScreen', 'Implement operating system security by using Group Policies', 'Manage Windows Server security baseline by using OSConfig', 'Implement Windows Local Administrator Password Solution', 'Configure and manage Defender for Servers', 'Manage Windows Firewall, including connection security rules']),
  '6.2': O('6.2', 'Secure AD DS', ['Configure password policies', 'Implement Microsoft Entra Password Protection for AD DS', 'Manage protected users', 'Harden domain controllers', 'Restrict access to domain controllers', 'Configure security options for user accounts', 'Configure security options for built-in administrative groups', 'Manage AD delegation', 'Manage authentication protocols and methods for AD DS']),
  '7.1': O('7.1', 'Monitor by using Windows Server tools and Azure services', ['Monitor by using Performance Monitor', 'Create and configure data collector sets', 'Monitor servers and configure alerts by using Windows Admin Center', 'Analyze by using the System Insights feature of Windows Server', 'Manage event logs', 'Configure data collection rules for Azure Monitor', 'Create alerts', 'Monitor Azure Virtual Machines performance by using VM Insights']),
  '7.2': O('7.2', 'Troubleshoot Windows Server issues', ['Troubleshoot connectivity issues', 'Troubleshoot name resolution', 'Troubleshoot Windows Update', 'Troubleshoot Time service', 'Troubleshoot performance issues', 'Troubleshoot VM and Azure Arc extension issues', 'Troubleshoot disk encryption issues', 'Troubleshoot storage issues']),
  '7.3': O('7.3', 'Troubleshoot Active Directory', ['Restore objects from AD Recycle Bin', 'Recover AD database by using Directory Services Restore Mode', 'Recover SYSVOL', 'Troubleshoot AD replication', 'Troubleshoot on-premises AD', 'Troubleshoot Kerberos and authentication issues', 'Troubleshoot secure channel and computer account trust issues']),
};

const D = (id, name, pct, range, color, objs) => ({ id, name, pct, range, color, bg: color + '1f', objectives: objs.map((k) => objectives[k]) });
const domains = [
  D('1.0', 'Deploy and manage AD DS', 21, '20–25%', '#0078d4', ['1.1', '1.2', '1.3', '1.4']),
  D('2.0', 'Manage Windows Server instances and workloads in a hybrid environment', 12, '10–15%', '#8661c5', ['2.1', '2.2']),
  D('3.0', 'Manage virtual machines', 12, '10–15%', '#107c10', ['3.1', '3.2']),
  D('4.0', 'Implement and manage an on-premises and hybrid networking infrastructure', 12, '10–15%', '#008575', ['4.1', '4.2']),
  D('5.0', 'Manage storage and file services', 16, '15–20%', '#ca5010', ['5.1', '5.2', '5.3']),
  D('6.0', 'Secure Windows Server infrastructure', 11, '10–15%', '#d13438', ['6.1', '6.2']),
  D('7.0', 'Monitor and troubleshoot Windows Server environments', 16, '15–20%', '#5c2d91', ['7.1', '7.2', '7.3']),
];

const ch = (id, domain, title, desc, tags, hero, objs) => ({ id, domain, title, desc, tags, hero, objectives: objs.map((k) => objectives[k]) });
const chapters = [
  ch('ch1', '1.0', 'Active Directory Domain Services', 'Domain controllers on-premises and in Azure, RODCs, FSMO roles, trusts, sites and replication, users, groups, service accounts and Group Policy.', ['AD DS', 'RODC', 'FSMO', 'Group Policy'], 'Build and run the directory every Windows Server workload depends on.', ['1.1', '1.2', '1.3', '1.4']),
  ch('ch2', '2.0', 'Hybrid Management', 'Windows Admin Center, PowerShell remoting with JEA, SSH and remote desktop, Azure Arc, VM extensions, Azure Update Manager and Automation runbooks.', ['Windows Admin Center', 'Azure Arc', 'JEA', 'Update Manager'], 'Manage every server the same way, wherever it runs.', ['2.1', '2.2']),
  ch('ch3', '3.0', 'Hyper-V and Azure Virtual Machines', 'Hyper-V hosts and guests (memory, checkpoints, virtual switches, Replica, high availability) and Windows Server VMs in Azure.', ['Hyper-V', 'Checkpoints', 'Replica', 'Azure VMs'], 'Run Windows Server workloads as VMs, on your hosts or in Azure.', ['3.1', '3.2']),
  ch('ch4', '4.0', 'DNS and DHCP', 'AD-integrated DNS, zones and records, forwarding, hybrid name resolution, DNS policies and DNSSEC; DHCP scopes, reservations and failover.', ['DNS', 'DNSSEC', 'DHCP', 'Hybrid DNS'], 'Make names resolve and addresses flow across on-premises and Azure.', ['4.1', '4.2']),
  ch('ch5', '5.0', 'Storage and File Services', 'Azure Files and Azure File Sync, Windows Server shares, FSRM, DFS, SMB over QUIC, Storage Spaces (Direct), Storage Replica, deduplication, iSCSI and BitLocker.', ['Azure File Sync', 'DFS', 'Storage Spaces', 'BitLocker'], 'Store, share, protect and move file data on-premises and in Azure.', ['5.1', '5.2', '5.3']),
  ch('ch6', '6.0', 'Securing Windows Server and AD DS', 'Exploit protection, App Control, Credential Guard, OSConfig baselines, Windows LAPS, Defender for Servers, firewall, password policies, protected users and domain controller hardening.', ['Credential Guard', 'LAPS', 'Defender for Servers', 'Protected Users'], 'Harden the operating system and the directory against modern attacks.', ['6.1', '6.2']),
  ch('ch7', '7.0', 'Monitoring and Troubleshooting', 'Performance Monitor, data collector sets, Windows Admin Center alerts, System Insights, event logs, Azure Monitor and VM Insights; troubleshooting servers and Active Directory.', ['Azure Monitor', 'Event logs', 'AD Recycle Bin', 'Kerberos'], 'Find problems early and fix them fast, from performance to replication.', ['7.1', '7.2', '7.3']),
];

const examDetails = [
  'Exam AZ-802: Administering Windows Server, for Microsoft Certified: Windows Server Administrator Associate',
  'A score of 700 or greater (on a scale of 1 to 1000) is required to pass',
  'Seven skill areas: AD DS 20–25%, hybrid management 10–15%, VMs 10–15%, networking 10–15%, storage 15–20%, security 10–15%, monitoring and troubleshooting 15–20%',
  'Practice exam in this app: 50 questions in 100 minutes (this app’s own setting, not a Microsoft figure)',
];
const examTips = [
  'Read the last sentence first: it tells you what the question asks you to do (minimize cost, least administrative effort, no downtime).',
  'Hybrid questions often hinge on where a setting lives: on the server, in Group Policy, or in Azure (Arc, Update Manager, Defender for Cloud).',
  'For PowerShell answers, check the verb and the target: Enter-PSSession versus Invoke-Command, -VMName (PowerShell Direct) versus -ComputerName.',
  'Use the free Practice Assessment on Microsoft Learn and the exam sandbox to see the real question formats.',
];

module.exports = { domains, chapters, examDetails, examTips, objectives };
