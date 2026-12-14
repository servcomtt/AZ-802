'use strict';
// AZ-802 Chapter 1 — Deploy and manage AD DS (skill area 1.0, objectives 1.1–1.4).
// Original content for this app; facts checked against Microsoft Learn (December 2026).
module.exports = {
  "topics": [
    {
      "title": "Deploying Domain Controllers On-Premises and in Azure",
      "paragraphs": [
        "A <strong>domain controller (DC)</strong> runs Active Directory Domain Services (AD DS): it stores a writable copy of the directory database (<code>NTDS.dit</code>), the <code>SYSVOL</code> share that holds Group Policy and logon scripts, and it answers Kerberos and LDAP requests. Every domain needs at least two DCs so that one failure does not stop sign-ins.",
        "<h4>Promoting a server on-premises</h4>",
        "<ol><li>Install the role: <code>Install-WindowsFeature AD-Domain-Services -IncludeManagementTools</code> (or Server Manager, Add Roles and Features).</li><li>Promote the server with the AD DS Configuration Wizard or the <strong>ADDSDeployment</strong> cmdlets: <code>Install-ADDSForest</code> (new forest), <code>Install-ADDSDomain</code> (new child or tree domain) or <code>Install-ADDSDomainController</code> (extra DC in an existing domain).</li><li>Choose the options: DNS server, global catalog (GC), site, the database, log and SYSVOL paths, and the <strong>Directory Services Restore Mode (DSRM)</strong> password used for offline recovery.</li></ol>",
        "Microsoft recommends running DCs on the newest supported Windows Server version and using the <strong>Server Core</strong> installation option, which has a smaller attack surface; manage them remotely from a secure admin workstation. Windows Server 2025 also adds an optional 32k database page size for new DCs, which is switched on forest-wide only after every DC supports it.",
        "<h4>Domain controllers on Azure virtual machines</h4>",
        "<ul><li><strong>Static private IP</strong> on the VM network interface; never give a DC a public IP address. Use Azure Bastion for administration.</li><li>A separate <strong>data disk</strong> for the database, logs and SYSVOL with <strong>host caching set to None</strong>, because the database engine manages its own write ordering. Do not use ephemeral OS disks for DCs.</li><li>At least <strong>two DCs in different availability zones</strong> (or an availability set where zones are not offered).</li><li>Set the DCs as <strong>custom DNS servers on the virtual network</strong> (and peered networks) so that VMs can find the domain.</li><li>Create an <strong>AD DS site and subnets</strong> for the Azure address space and link it to the on-premises sites; give at least two Azure DCs the GC role.</li></ul>",
        "<figure class=\"topic-fig\"><img src=\"quiz_images/learn/adds-extend-domain.svg\" alt=\"Architecture diagram of an on-premises network connected through a gateway to an Azure virtual network that has an AD DS subnet with domain controllers, an application subnet, and a management subnet with a jump box.\" loading=\"lazy\" style=\"display:block;max-width:100%;max-height:560px;width:auto;height:auto;margin:0 auto;border-radius:4px;background:#fff\"><figcaption>Extending an on-premises AD DS domain to Azure: domain controllers run in their own subnet of the Azure virtual network, reached through a VPN or ExpressRoute gateway.<br>Image source: <a href=\"https://learn.microsoft.com/azure/architecture/example-scenario/identity/adds-extend-domain\" target=\"_blank\" rel=\"noopener noreferrer\">Deploy AD DS in an Azure virtual network</a> (Microsoft Learn)</figcaption></figure>",
        "<figure class=\"topic-example\"><div class=\"topic-example-label\">Example</div><p>Contoso extends its forest into Azure over a site-to-site VPN. It deploys DC-AZ1 and DC-AZ2 in zones 1 and 2, each with a static IP and an F: data disk (caching None) for NTDS and SYSVOL, creates the site <em>Azure-WestEurope</em> with the VNet subnets, and sets the VNet DNS servers to the two new DCs.</p></figure>"
      ],
      "keypoint": "Azure DCs: static private IP, data disk with host caching None, two zones, VNet custom DNS pointing at the DCs, and an AD site for the Azure subnets.",
      "code": "Install-WindowsFeature AD-Domain-Services -IncludeManagementTools\n$cred = Get-Credential CONTOSO\\Admin1\nInstall-ADDSDomainController -DomainName 'contoso.com' -InstallDns -SiteName 'Azure-WestEurope' -DatabasePath 'F:\\NTDS' -LogPath 'F:\\NTDS' -SysvolPath 'F:\\SYSVOL' -Credential $cred",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Adds the AD DS role binaries and the management tools; the server is not a DC yet."
        },
        {
          "line": 2,
          "text": "Prompts for a domain account that may add DCs (for example a Domain Admins member)."
        },
        {
          "line": 3,
          "text": "Promotes the server as an extra DC with DNS, places it in the Azure site and puts the database, logs and SYSVOL on the F: data disk. The cmdlet prompts for the DSRM password."
        }
      ],
      "learnLinks": [
        {
          "title": "Deploy AD DS in an Azure virtual network",
          "url": "https://learn.microsoft.com/azure/architecture/example-scenario/identity/adds-extend-domain"
        },
        {
          "title": "Install a new Active Directory forest using Azure CLI",
          "url": "https://learn.microsoft.com/windows-server/identity/ad-ds/deploy/virtual-dc/adds-on-azure-vm"
        },
        {
          "title": "Install Active Directory Domain Services",
          "url": "https://learn.microsoft.com/windows-server/identity/ad-ds/deploy/install-active-directory-domain-services--level-100-"
        }
      ]
    },
    {
      "title": "Read-Only Domain Controllers and Their Password Policy",
      "paragraphs": [
        "A <strong>read-only domain controller (RODC)</strong> holds a read-only copy of the directory and replicates inbound only. It is built for branch offices where the server cannot be physically secured: if it is stolen, it holds only the passwords you allowed it to cache.",
        "<h4>Staged (two-step) installation</h4>",
        "<ol><li>A Domain Admin <strong>pre-creates the RODC computer account</strong> (Active Directory Administrative Center, or <code>Add-ADDSReadOnlyDomainControllerAccount</code>), choosing the name, site, password replication policy and a <strong>delegated administrator</strong>.</li><li>The branch technician (the delegated admin, who is <em>not</em> a Domain Admin) promotes the server and attaches it to that account with <code>Install-ADDSDomainController -UseExistingAccount</code>.</li></ol>",
        "The delegated administrator gets local administrator rights on the RODC only. If you stage RODC accounts before any RODC exists in the domain, run <code>adprep /rodcprep</code> first.",
        "<h4>Password Replication Policy (PRP)</h4>",
        "<table><tr><th>Default entry</th><th>Setting</th></tr><tr><td>Allowed RODC Password Replication Group</td><td>Allow (empty by default)</td></tr><tr><td>Denied RODC Password Replication Group</td><td>Deny</td></tr><tr><td>Administrators, Server Operators, Backup Operators, Account Operators</td><td>Deny</td></tr></table>",
        "By default, no user passwords are cached, and sensitive accounts such as Domain Admins are always denied. <strong>Deny wins over Allow.</strong>",
        "<ul class=\"topic-bullets\"><li>Add branch users (and their computers) to the Allowed group or to the RODC's own allowed list.</li><li>Then <strong>prepopulate</strong> their passwords, so they can sign in when the WAN link is down.</li><li>Review the <em>Accounts whose passwords are stored on this RODC</em> list.</li><li>If the RODC is stolen, delete its computer account and choose to reset the passwords of every cached account.</li></ul>",
        "Each RODC has its own <code>krbtgt</code> account, so tickets it issues cannot be used against writable DCs. For a branch to keep working offline, the RODC should also run DNS and be a GC (or the site uses universal group membership caching)."
      ],
      "keypoint": "RODC = inbound-only, cached passwords only for accounts on the Allow list; Deny always wins; delegate local admin without Domain Admin rights.",
      "code": "Add-ADDomainControllerPasswordReplicationPolicy -Identity 'BRANCH-RODC1' -AllowedList 'Branch1-Users','Branch1-Computers'\nGet-ADDomainControllerPasswordReplicationPolicy -Identity 'BRANCH-RODC1' -Allowed\nGet-ADDomainControllerPasswordReplicationPolicyUsage -Identity 'BRANCH-RODC1' -RevealedAccounts",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Adds two branch groups to the Allowed list of this RODC only (-Identity names the RODC; the change itself is written on a writable DC)."
        },
        {
          "line": 2,
          "text": "Shows the Allowed list of the RODC password replication policy."
        },
        {
          "line": 3,
          "text": "Lists the accounts whose passwords have actually been revealed (cached) on the RODC."
        }
      ],
      "learnLinks": [
        {
          "title": "Install a Windows Server Active Directory Read-Only Domain Controller (RODC)",
          "url": "https://learn.microsoft.com/windows-server/identity/ad-ds/deploy/rodc/install-a-windows-server-2012-active-directory-read-only-domain-controller--rodc---level-200-"
        },
        {
          "title": "Add-ADDomainControllerPasswordReplicationPolicy",
          "url": "https://learn.microsoft.com/powershell/module/activedirectory/add-addomaincontrollerpasswordreplicationpolicy"
        }
      ]
    },
    {
      "title": "Managing and Troubleshooting FSMO Roles",
      "paragraphs": [
        "Most directory changes can be made on any writable DC (multi-master), but five operations must happen on one DC at a time. These are the <strong>Flexible Single-Master Operations (FSMO)</strong>, or operations master, roles.",
        "<table><tr><th>Role</th><th>Scope</th><th>What breaks when it is unavailable</th></tr><tr><td>Schema master</td><td>Forest</td><td>Schema updates (for example a schema extension for a new Windows Server version or Exchange)</td></tr><tr><td>Domain naming master</td><td>Forest</td><td>Adding or removing domains and application partitions</td></tr><tr><td>RID master</td><td>Domain</td><td>DCs cannot get new pools of relative IDs, so object creation eventually fails</td></tr><tr><td>PDC emulator</td><td>Domain</td><td>Time sync source for the domain, urgent password change processing, account lockout, default target for GPO editing</td></tr><tr><td>Infrastructure master</td><td>Domain</td><td>Updating references to objects in other domains</td></tr></table>",
        "Find the holders with <code>netdom query fsmo</code>, <code>Get-ADForest</code> (SchemaMaster, DomainNamingMaster) and <code>Get-ADDomain</code> (PDCEmulator, RIDMaster, InfrastructureMaster).",
        "<h4>Transfer or seize</h4>",
        "<ul><li><strong>Transfer</strong> when both DCs are online (planned maintenance, decommissioning): <code>Move-ADDirectoryServerOperationMasterRole -Identity DC2 -OperationMasterRole PDCEmulator</code>.</li><li><strong>Seize</strong> only when the holder has failed permanently: run the same cmdlet with <code>-Force</code>. It still tries a graceful transfer first. A DC whose role was seized must not come back online as it was; rebuild or clean it up first.</li></ul>",
        "Unlike <code>ntdsutil</code>, the cmdlet can run remotely from any domain-joined machine with the AD PowerShell module. It does not work against an RODC: RODCs cannot hold FSMO roles.",
        "<figure class=\"topic-example\"><div class=\"topic-example-label\">Example</div><p>Fabrikam's DC1 holds all five roles and its motherboard has failed beyond repair. An admin seizes the roles to DC2 with <code>-Force</code>, then removes DC1's metadata so that it never replicates again.</p></figure>"
      ],
      "keypoint": "Two forest roles (schema, domain naming), three per domain (RID, PDC emulator, infrastructure). Transfer when both are up; seize with -Force only when the holder is gone for good.",
      "code": "netdom query fsmo\nMove-ADDirectoryServerOperationMasterRole -Identity 'DC2' -OperationMasterRole PDCEmulator,RIDMaster\nMove-ADDirectoryServerOperationMasterRole -Identity 'DC2' -OperationMasterRole SchemaMaster -Force",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Lists the current holder of each of the five roles."
        },
        {
          "line": 2,
          "text": "Transfers two domain-wide roles to DC2 while the old holder is online (the cmdlet asks for confirmation)."
        },
        {
          "line": 3,
          "text": "Seizes the schema master role: -Force is only for a holder that has failed permanently."
        }
      ],
      "learnLinks": [
        {
          "title": "Transfer Flexible Single Master Operations roles",
          "url": "https://learn.microsoft.com/windows-server/identity/ad-ds/manage/manage-fsmo-roles"
        },
        {
          "title": "Move-ADDirectoryServerOperationMasterRole",
          "url": "https://learn.microsoft.com/powershell/module/activedirectory/move-addirectoryserveroperationmasterrole"
        }
      ]
    },
    {
      "title": "Domain and Forest Trust Relationships",
      "paragraphs": [
        "A <strong>trust</strong> lets accounts in one domain (the <em>trusted</em> domain) be authenticated for resources in another (the <em>trusting</em> domain). Access always flows opposite to the trust direction: if A trusts B, users in B can be given access in A.",
        "<table><tr><th>Trust type</th><th>Transitive?</th><th>Typical use</th></tr><tr><td>Parent-child / tree-root</td><td>Yes, two-way, created automatically</td><td>Every domain in a forest trusts every other domain</td></tr><tr><td>Shortcut</td><td>Yes</td><td>Shortens the Kerberos referral path between two domains deep in different trees of one forest</td></tr><tr><td>External</td><td>No</td><td>One domain to one domain in another forest (or an older NT-style domain)</td></tr><tr><td>Forest</td><td>Yes, between the two forests only</td><td>Forest root to forest root; covers all domains of both forests</td></tr><tr><td>Realm</td><td>Configurable</td><td>A non-Windows Kerberos realm</td></tr></table>",
        "A forest trust is not extended to a third forest: if Forest 1 trusts Forest 2 and Forest 2 trusts Forest 3, Forest 1 users get nothing in Forest 3. Before creating a forest trust, make sure each forest can resolve the other's DNS names (conditional forwarders or secondary zones).",
        "<figure class=\"topic-fig\"><img src=\"quiz_images/learn/forest-trust.png\" alt=\"Diagram of two forests: tailspintoys.com with child domains europe and asia, and wingtiptoys.com with child domain usa, joined by parent-child and tree-root trusts.\" loading=\"lazy\" style=\"display:block;max-width:100%;max-height:560px;width:auto;height:auto;margin:0 auto;border-radius:4px;background:#fff\"><figcaption>Parent-child and tree-root trusts are created automatically inside a forest and are two-way and transitive.<br>Image source: <a href=\"https://learn.microsoft.com/entra/identity/domain-services/concepts-forest-trust\" target=\"_blank\" rel=\"noopener noreferrer\">How trust relationships work for forests in Active Directory</a> (Microsoft Learn)</figcaption></figure>",
        "<h4>Securing a trust</h4>",
        "<ul><li><strong>Selective authentication</strong> (forest and external trusts): users from the other forest can authenticate only to computers on which they hold the <em>Allowed to authenticate</em> permission. Forest-wide authentication is the default.</li><li><strong>SID filtering</strong> is on by default for external and forest trusts; it drops SIDs from other domains (such as SID history) so that a trusted admin cannot inject privileged SIDs.</li><li>Manage trusts with <strong>Active Directory Domains and Trusts</strong>, <code>netdom trust</code> (for example <code>/selectiveauth:yes</code>), <code>nltest</code> or <code>Get-ADTrust</code>.</li></ul>"
      ],
      "keypoint": "Forest trust: transitive between two forest roots only. External: non-transitive. Selective authentication limits which computers trusted users may reach.",
      "learnLinks": [
        {
          "title": "How trust relationships work for forests in Active Directory",
          "url": "https://learn.microsoft.com/entra/identity/domain-services/concepts-forest-trust"
        },
        {
          "title": "netdom trust",
          "url": "https://learn.microsoft.com/windows-server/administration/windows-commands/netdom-trust"
        }
      ]
    },
    {
      "title": "AD DS Sites, Site Links and Replication",
      "paragraphs": [
        "A <strong>site</strong> represents one or more IP subnets with fast, reliable connections. Each DC belongs to a site based on its IP address, and clients use their subnet's site to find a nearby DC (DC Locator). Sites can contain DCs from several domains, and a domain can span several sites.",
        "<ul><li><strong>Subnet objects</strong> map IP ranges to sites. A client whose subnet is not defined may authenticate against a distant DC.</li><li><strong>Site links</strong> connect sites for replication. Each link has a <strong>cost</strong> (lower is preferred; default 100), a <strong>schedule</strong> and a <strong>replication interval</strong> (default 180 minutes, minimum 15, in steps of 15).</li><li><strong>Site link bridges</strong> are only needed when automatic site link bridging (transitive links) is turned off.</li><li>Intersite replication uses RPC over IP; SMTP can carry only schema, configuration and application partitions, never domain partitions.</li></ul>",
        "<h4>How replication is built</h4>",
        "The <strong>Knowledge Consistency Checker (KCC)</strong> on each DC builds the connection objects inside a site; in each site the <strong>intersite topology generator (ISTG)</strong> builds the connections to other sites, between <strong>bridgehead servers</strong>. Intrasite replication uses change notification and is near immediate; intersite replication follows the site link schedule and interval and is compressed.",
        "<h4>Monitoring and troubleshooting</h4>",
        "<ul><li><code>repadmin /replsummary</code>: failures and largest deltas per DC. <code>repadmin /showrepl</code>: partners and last results. <code>repadmin /syncall /AdeP</code>: force replication of all partitions across sites.</li><li><code>dcdiag</code> tests DC health; <code>Get-ADReplicationFailure</code> and <code>Get-ADReplicationPartnerMetadata</code> report from PowerShell.</li><li>A DC that has not replicated for longer than the <strong>tombstone lifetime</strong> (180 days by default for current forests) can reintroduce deleted (lingering) objects; it must not simply be reconnected.</li></ul>"
      ],
      "keypoint": "Sites follow the network: subnets map clients to sites, site link cost picks the path, the interval (default 180 min) and schedule control when intersite replication runs.",
      "code": "New-ADReplicationSite -Name 'BRANCH1'\nNew-ADReplicationSubnet -Name '10.20.0.0/24' -Site 'BRANCH1'\nNew-ADReplicationSiteLink -Name 'HQ-BRANCH1' -SitesIncluded 'HQ','BRANCH1' -Cost 100 -ReplicationFrequencyInMinutes 60\nrepadmin /replsummary",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Creates the site object for the branch office."
        },
        {
          "line": 2,
          "text": "Associates the branch subnet with the new site so clients and DCs there are placed correctly."
        },
        {
          "line": 3,
          "text": "Creates a site link between HQ and BRANCH1 with cost 100 and a 60-minute interval (must be a multiple of 15)."
        },
        {
          "line": 4,
          "text": "Summarizes replication health for every DC after the change."
        }
      ],
      "learnLinks": [
        {
          "title": "Active Directory replication concepts",
          "url": "https://learn.microsoft.com/windows-server/identity/ad-ds/get-started/replication/active-directory-replication-concepts"
        },
        {
          "title": "Determining the interval",
          "url": "https://learn.microsoft.com/windows-server/identity/ad-ds/plan/determining-the-interval"
        },
        {
          "title": "Introduction to AD replication and topology management using PowerShell",
          "url": "https://learn.microsoft.com/windows-server/identity/ad-ds/manage/powershell/introduction-to-active-directory-replication-and-topology-management-using-windows-powershell--level-100-"
        }
      ]
    },
    {
      "title": "Users and Groups in Single and Multi-Domain Forests",
      "paragraphs": [
        "Create and manage accounts with Active Directory Administrative Center (ADAC), Active Directory Users and Computers, or PowerShell (<code>New-ADUser</code>, <code>Set-ADUser</code>, <code>New-ADGroup</code>, <code>Add-ADGroupMember</code>). Place them in <strong>organizational units (OUs)</strong> so that you can link GPOs and delegate administration per OU.",
        "<h4>Group types and scopes</h4>",
        "<strong>Security groups</strong> can be used in ACLs; <strong>distribution groups</strong> are for email only. The scope decides who can be a member and where the group can be used:",
        "<table><tr><th>Scope</th><th>Members can come from</th><th>Can be granted permissions</th></tr><tr><td>Global</td><td>Accounts and global groups of the <em>same domain</em></td><td>In any domain of the forest and in trusting domains or forests</td></tr><tr><td>Universal</td><td>Accounts, global and universal groups from <em>any domain in the forest</em></td><td>Any domain in the forest or trusting forests</td></tr><tr><td>Domain local</td><td>Accounts, global and universal groups from any trusted domain or forest, plus domain local groups of the same domain</td><td>Only in its own domain</td></tr></table>",
        "<h4>Multi-domain and multi-forest strategy</h4>",
        "The classic pattern is <strong>AGDLP</strong> (or AGUDLP across domains):",
        "<ul class=\"topic-bullets\"><li>Put <strong>A</strong>ccounts in <strong>G</strong>lobal groups by role.</li><li>Nest those (optionally through <strong>U</strong>niversal groups) in <strong>D</strong>omain <strong>L</strong>ocal groups that represent a resource.</li><li>Grant <strong>P</strong>ermissions to the domain local group.</li></ul>",
        "<ul class=\"topic-bullets\"><li>Users from another forest (over a forest or external trust) can only be added to domain local groups.</li><li>Universal group membership is stored in the global catalog, so keep it stable to limit GC replication. Sites without a GC can enable <strong>universal group membership caching</strong>.</li></ul>",
        "Other multi-domain tasks: add <strong>UPN suffixes</strong> (Active Directory Domains and Trusts) so users sign in as <code>user@contoso.com</code> whatever their domain, and use <code>-Server</code> with the AD cmdlets to target a DC in another domain."
      ],
      "keypoint": "Global = members from the same domain, usable anywhere; domain local = members from anywhere, usable only in its domain; universal = forest-wide and stored in the GC.",
      "code": "New-ADGroup -Name 'GG-Sales' -GroupScope Global -GroupCategory Security -Path 'OU=Groups,DC=contoso,DC=com'\nNew-ADGroup -Name 'DL-SalesShare-Modify' -GroupScope DomainLocal -GroupCategory Security -Path 'OU=Groups,DC=contoso,DC=com'\nAdd-ADGroupMember -Identity 'DL-SalesShare-Modify' -Members 'GG-Sales'",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Creates a global security group that represents a role (the sales team)."
        },
        {
          "line": 2,
          "text": "Creates a domain local group that represents one permission on one resource."
        },
        {
          "line": 3,
          "text": "Nests the role group in the resource group: grant the share permission to the domain local group only (AGDLP)."
        }
      ],
      "learnLinks": [
        {
          "title": "Active Directory security groups",
          "url": "https://learn.microsoft.com/windows-server/identity/ad-ds/manage/understand-security-groups"
        }
      ]
    },
    {
      "title": "Selecting and Managing Service Accounts",
      "paragraphs": [
        "A <strong>service account</strong> is the security context a service, scheduled task or application runs under. Ordinary user accounts used as service accounts have passwords that admins rarely rotate and are a common target (for example Kerberoasting). Windows Server offers managed options:",
        "<table><tr><th>Type</th><th>Scope</th><th>Password</th></tr><tr><td>Virtual account (<code>NT SERVICE\\name</code>)</td><td>One computer; uses the computer account on the network</td><td>None to manage</td></tr><tr><td>Standalone MSA (sMSA)</td><td>One computer</td><td>Rotated automatically by Windows</td></tr><tr><td>Group MSA (gMSA)</td><td>Many computers (farms, clusters)</td><td>Computed by DCs from the KDS root key; rotated every 30 days by default</td></tr><tr><td>Delegated MSA (dMSA)</td><td>Bound to specified machine identities; Windows Server 2025</td><td>Fully randomized secret derived from the machine account; replaces and disables a legacy service account's password</td></tr></table>",
        "<h4>Deploying a gMSA</h4>",
        "<ol><li>Create the <strong>KDS root key</strong> once per forest: <code>Add-KdsRootKey -EffectiveImmediately</code>. DCs wait up to 10 hours after the key is created (to let it replicate) before they allow gMSA creation (labs often back-date it with <code>-EffectiveTime ((Get-Date).AddHours(-10))</code>).</li><li>Create the account and say which hosts may retrieve its password: <code>New-ADServiceAccount -Name gmsaWeb -DNSHostName gmsaWeb.contoso.com -PrincipalsAllowedToRetrieveManagedPassword 'WebServers'</code>. The rotation interval can only be set at creation (<code>-ManagedPasswordIntervalInDays</code>).</li><li>On each host: <code>Install-ADServiceAccount gmsaWeb</code> and check with <code>Test-ADServiceAccount gmsaWeb</code>; configure the service to log on as <code>CONTOSO\\gmsaWeb$</code> with a blank password.</li></ol>",
        "gMSA names must be unique in the forest. A dMSA requires a Windows Server 2025 DC and the KDS root key; it can migrate an existing service account so that the old password stops working, which blocks credential harvesting of that account.",
        "<figure class=\"topic-example\"><div class=\"topic-example-label\">Example</div><p>Four IIS servers behind a load balancer must run their app pool under one identity with an SPN. A gMSA fits: one account, password retrieved by the four servers only, no admin ever knows it.</p></figure>"
      ],
      "keypoint": "One server: sMSA or virtual account. Several servers: gMSA (needs the KDS root key). Replacing a legacy service account on Windows Server 2025: dMSA.",
      "code": "Add-KdsRootKey -EffectiveImmediately\nNew-ADServiceAccount -Name 'gmsaWeb' -DNSHostName 'gmsaWeb.contoso.com' -PrincipalsAllowedToRetrieveManagedPassword 'WebServers'\nInstall-ADServiceAccount -Identity 'gmsaWeb'\nTest-ADServiceAccount -Identity 'gmsaWeb'",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Creates the forest KDS root key that DCs use to compute gMSA passwords (only once per forest)."
        },
        {
          "line": 2,
          "text": "Creates the gMSA and lets members of the WebServers group (computer accounts) retrieve its password."
        },
        {
          "line": 3,
          "text": "Run on each web server: installs the gMSA locally so services can use it."
        },
        {
          "line": 4,
          "text": "Returns True when this host can retrieve the managed password."
        }
      ],
      "learnLinks": [
        {
          "title": "Service accounts",
          "url": "https://learn.microsoft.com/windows-server/identity/ad-ds/manage/understand-service-accounts"
        },
        {
          "title": "Manage group Managed Service Accounts",
          "url": "https://learn.microsoft.com/windows-server/identity/ad-ds/manage/group-managed-service-accounts/group-managed-service-accounts/manage-group-managed-service-accounts"
        },
        {
          "title": "Delegated Managed Service Accounts overview",
          "url": "https://learn.microsoft.com/windows-server/identity/ad-ds/manage/delegated-managed-service-accounts/delegated-managed-service-accounts-overview"
        }
      ]
    },
    {
      "title": "Group Policy and Group Policy Preferences",
      "paragraphs": [
        "A <strong>Group Policy Object (GPO)</strong> is stored in two places: the Group Policy container in AD and the Group Policy template in <code>SYSVOL</code>. You link GPOs to sites, domains or OUs with the <strong>Group Policy Management Console (GPMC)</strong>.",
        "<h4>Processing order and scope</h4>",
        "<ul><li>Order is <strong>Local, Site, Domain, OU</strong> (parent OU before child). When settings conflict, the GPO applied <strong>last</strong> wins; within one container, link order 1 wins.</li><li><strong>Block Inheritance</strong> on an OU stops parent GPOs, except links set to <strong>Enforced</strong>, which always apply and win.</li><li><strong>Security filtering</strong> (Read and Apply group policy) and <strong>WMI filters</strong> narrow which users or computers apply a GPO. <strong>Loopback processing</strong> (Merge or Replace) applies user settings based on the computer's location, for example on Remote Desktop Session Hosts.</li><li>Store ADMX templates in the <strong>Central Store</strong> (<code>\\\\contoso.com\\SYSVOL\\contoso.com\\Policies\\PolicyDefinitions</code>) so every admin sees the same settings.</li></ul>",
        "<h4>Refresh and troubleshooting</h4>",
        "Computer policy applies at startup and user policy at sign-in. After that:",
        "<ul class=\"topic-bullets\"><li>Members refresh every <strong>90 minutes plus a random 0 to 30 minutes</strong>, and DCs every <strong>5 minutes</strong>.</li><li>Some extensions (software installation, folder redirection) process only at startup or sign-in.</li><li>Force a refresh with <code>gpupdate /force</code>, <code>Invoke-GPUpdate</code> (remote) or <em>Group Policy Update</em> on an OU in GPMC.</li><li>See the result with <code>gpresult /r</code> or <code>/h report.html</code>, and use the Group Policy Results and Modeling wizards.</li></ul>",
        "<h4>Group Policy preferences</h4>",
        "<strong>Preferences</strong> (under Computer or User Configuration, Preferences) configure items such as drive maps, printers, registry values, files, shortcuts, scheduled tasks and local users and groups. Unlike policy settings, they are not locked: users can change them, and by default they are reapplied at each refresh.",
        "<ul><li>Actions: <strong>Create</strong> (only if missing), <strong>Replace</strong> (delete and recreate), <strong>Update</strong> (default; change only configured properties), <strong>Delete</strong>.</li><li><strong>Item-level targeting</strong> applies one item only when conditions match (security group, OS version, IP range, site and more), without extra GPOs.</li><li>Common tab: <strong>Remove this item when it is no longer applied</strong> (forces Replace) and <strong>Apply once and do not reapply</strong>.</li><li>Never store passwords in preferences: security update MS14-025 removed that option, and old password data left in SYSVOL can be decrypted by any domain user.</li></ul>"
      ],
      "keypoint": "LSDOU, last applied wins, Enforced beats Block Inheritance. Preferences are not enforced, use Create/Replace/Update/Delete actions and item-level targeting.",
      "code": "New-GPO -Name 'Sales Drive Maps' | New-GPLink -Target 'OU=Sales,DC=contoso,DC=com'\nSet-GPInheritance -Target 'OU=Kiosks,DC=contoso,DC=com' -IsBlocked Yes\nInvoke-GPUpdate -Computer 'SALES-PC01' -Force\nGet-GPResultantSetOfPolicy -Computer 'SALES-PC01' -ReportType Html -Path C:\\Temp\\rsop.html",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Creates an empty GPO and links it to the Sales OU in one pipeline."
        },
        {
          "line": 2,
          "text": "Blocks inheritance on the Kiosks OU; only Enforced links from above still apply."
        },
        {
          "line": 3,
          "text": "Triggers a remote policy refresh on one computer instead of waiting for the 90-minute cycle."
        },
        {
          "line": 4,
          "text": "Writes an HTML Resultant Set of Policy report to check which GPOs applied and which won."
        }
      ],
      "learnLinks": [
        {
          "title": "Group Policy processing",
          "url": "https://learn.microsoft.com/windows-server/identity/ad-ds/manage/group-policy/group-policy-processing"
        },
        {
          "title": "Group Policy preferences",
          "url": "https://learn.microsoft.com/windows-server/identity/ad-ds/manage/group-policy/group-policy-preferences"
        }
      ]
    }
  ],
  "knowledgeChecks": [
    [
      {
        "q": "You deploy a domain controller on an Azure VM. How should you configure the data disk that holds NTDS.dit, logs and SYSVOL?",
        "opts": [
          [
            "A",
            "Read/write host caching"
          ],
          [
            "B",
            "Host caching set to None"
          ],
          [
            "C",
            "An ephemeral OS disk"
          ],
          [
            "D",
            "Read-only host caching"
          ]
        ],
        "ans": "B",
        "explain": "The AD database engine manages its own write ordering, so the data disk must use host caching None. Ephemeral OS disks are not supported for DCs."
      },
      {
        "q": "Which PowerShell cmdlet adds an extra domain controller to an existing domain?",
        "opts": [
          [
            "A",
            "Install-ADDSForest"
          ],
          [
            "B",
            "Install-ADDSDomain"
          ],
          [
            "C",
            "Add-ADDSReadOnlyDomainControllerAccount"
          ],
          [
            "D",
            "Install-ADDSDomainController"
          ]
        ],
        "ans": "D",
        "explain": "Install-ADDSDomainController adds a DC (writable or RODC) to an existing domain; Install-ADDSForest and Install-ADDSDomain create new forests or domains."
      }
    ],
    [
      {
        "q": "A user is in both the Allowed RODC Password Replication Group and the Denied RODC Password Replication Group. What happens?",
        "opts": [
          [
            "A",
            "The password is never cached on the RODC"
          ],
          [
            "B",
            "The password is cached because Allow is evaluated first"
          ],
          [
            "C",
            "The password is cached only after prepopulation"
          ],
          [
            "D",
            "The RODC prompts an administrator"
          ]
        ],
        "ans": "A",
        "explain": "In the password replication policy, Deny always wins over Allow."
      },
      {
        "q": "What does the delegated administrator of an RODC receive?",
        "opts": [
          [
            "A",
            "Membership of Domain Admins"
          ],
          [
            "B",
            "The right to transfer FSMO roles"
          ],
          [
            "C",
            "Local administrator rights on that RODC only"
          ],
          [
            "D",
            "Write access to the RODC database"
          ]
        ],
        "ans": "C",
        "explain": "The delegated admin gets local administrative rights on the RODC without any domain-wide admin group membership."
      }
    ],
    [
      {
        "q": "Which FSMO role is the default time source for its domain and processes account lockouts?",
        "opts": [
          [
            "A",
            "RID master"
          ],
          [
            "B",
            "PDC emulator"
          ],
          [
            "C",
            "Infrastructure master"
          ],
          [
            "D",
            "Domain naming master"
          ]
        ],
        "ans": "B",
        "explain": "The PDC emulator is the domain time source and receives urgent password changes and lockout processing."
      },
      {
        "q": "The schema master failed permanently. Which parameter do you add to Move-ADDirectoryServerOperationMasterRole to seize the role?",
        "opts": [
          [
            "A",
            "-PassThru"
          ],
          [
            "B",
            "-Confirm"
          ],
          [
            "C",
            "-WhatIf"
          ],
          [
            "D",
            "-Force"
          ]
        ],
        "ans": "D",
        "explain": "-Force switches the cmdlet from a transfer to a seizure; it still attempts a graceful transfer first."
      }
    ],
    [
      {
        "q": "Forest A has a two-way forest trust with Forest B, and Forest B has one with Forest C. Can users in Forest A access resources in Forest C?",
        "opts": [
          [
            "A",
            "Yes, forest trusts are fully transitive"
          ],
          [
            "B",
            "Only with selective authentication"
          ],
          [
            "C",
            "No, a forest trust does not extend to a third forest"
          ],
          [
            "D",
            "Only for universal groups"
          ]
        ],
        "ans": "C",
        "explain": "Forest trusts are transitive between the two forests only; A and C need their own trust."
      },
      {
        "q": "Which trust option limits trusted users to computers on which they have the Allowed to authenticate permission?",
        "opts": [
          [
            "A",
            "Selective authentication"
          ],
          [
            "B",
            "SID filtering"
          ],
          [
            "C",
            "Shortcut trust"
          ],
          [
            "D",
            "Forest-wide authentication"
          ]
        ],
        "ans": "A",
        "explain": "Selective authentication requires the Allowed to authenticate permission on each target computer object."
      }
    ],
    [
      {
        "q": "What is the default replication interval on a new site link?",
        "opts": [
          [
            "A",
            "15 minutes"
          ],
          [
            "B",
            "60 minutes"
          ],
          [
            "C",
            "180 minutes"
          ],
          [
            "D",
            "24 hours"
          ]
        ],
        "ans": "C",
        "explain": "The default interval is 180 minutes (3 hours); the minimum is 15 minutes."
      },
      {
        "q": "Two site links connect the same sites with costs 100 and 300. Which one does replication prefer when both are available?",
        "opts": [
          [
            "A",
            "The link with cost 300"
          ],
          [
            "B",
            "The link with cost 100"
          ],
          [
            "C",
            "Both equally"
          ],
          [
            "D",
            "The link created first"
          ]
        ],
        "ans": "B",
        "explain": "Lower cost is preferred. Higher costs are used for backup or unreliable links."
      }
    ],
    [
      {
        "q": "Users from a partner forest connected by a forest trust need access to a file share in your domain. Which group scope can contain them?",
        "opts": [
          [
            "A",
            "Domain local"
          ],
          [
            "B",
            "Global"
          ],
          [
            "C",
            "Universal"
          ],
          [
            "D",
            "Builtin local only"
          ]
        ],
        "ans": "A",
        "explain": "Only domain local groups accept members from other forests and external domains."
      },
      {
        "q": "Where is universal group membership stored?",
        "opts": [
          [
            "A",
            "Only on the PDC emulator"
          ],
          [
            "B",
            "In SYSVOL"
          ],
          [
            "C",
            "On the RID master"
          ],
          [
            "D",
            "In the global catalog"
          ]
        ],
        "ans": "D",
        "explain": "Universal group membership is replicated to every global catalog server in the forest."
      }
    ],
    [
      {
        "q": "What must exist in the forest before you can create a gMSA?",
        "opts": [
          [
            "A",
            "An RODC"
          ],
          [
            "B",
            "A KDS root key"
          ],
          [
            "C",
            "A forest trust"
          ],
          [
            "D",
            "A Windows Server 2025 schema"
          ]
        ],
        "ans": "B",
        "explain": "DCs compute gMSA passwords from the Key Distribution Services root key, created with Add-KdsRootKey."
      },
      {
        "q": "What is the default gMSA password rotation interval?",
        "opts": [
          [
            "A",
            "7 days"
          ],
          [
            "B",
            "14 days"
          ],
          [
            "C",
            "30 days"
          ],
          [
            "D",
            "90 days"
          ]
        ],
        "ans": "C",
        "explain": "The default is 30 days; you can only choose another value when you create the account."
      }
    ],
    [
      {
        "q": "An OU blocks inheritance. A domain-linked GPO is set to Enforced. Does the domain GPO apply to the OU?",
        "opts": [
          [
            "A",
            "No, Block Inheritance wins"
          ],
          [
            "B",
            "Only to computer settings"
          ],
          [
            "C",
            "Only after gpupdate /force"
          ],
          [
            "D",
            "Yes, Enforced links ignore Block Inheritance"
          ]
        ],
        "ans": "D",
        "explain": "Enforced links always apply and their settings win over lower GPOs, even through Block Inheritance."
      },
      {
        "q": "Which preference action deletes an item and creates it again on every refresh?",
        "opts": [
          [
            "A",
            "Create"
          ],
          [
            "B",
            "Update"
          ],
          [
            "C",
            "Replace"
          ],
          [
            "D",
            "Delete"
          ]
        ],
        "ans": "C",
        "explain": "Replace deletes and recreates the item; Update changes only configured properties, Create adds it only if it is missing."
      }
    ]
  ],
  "numbers": [
    {
      "concept": "Tombstone lifetime",
      "value": "180 days",
      "meaning": "Deleted objects stay as tombstones for this period so every DC can learn about the deletion.",
      "exam": "A DC offline longer than this must not be reconnected: it can reintroduce lingering objects.",
      "caveat": "Very old forests may still use 60 days; the value does not change when DCs are upgraded.",
      "source": "https://learn.microsoft.com/troubleshoot/windows-server/active-directory/information-lingering-objects"
    },
    {
      "concept": "Site link replication interval (default)",
      "value": "180 minutes",
      "meaning": "How often intersite replication runs while the schedule allows it.",
      "exam": "Need faster branch replication? Lower the interval (minimum 15 minutes, multiples of 15) or enable change notification on the link.",
      "source": "https://learn.microsoft.com/windows-server/identity/ad-ds/plan/determining-the-interval"
    },
    {
      "concept": "Site link cost (default)",
      "value": "100",
      "meaning": "Relative cost of a site link; lower cost is preferred.",
      "exam": "Give a backup or unreliable WAN link a higher cost so the primary link is used first.",
      "caveat": "Valid range 1 to 99,999.",
      "source": "https://learn.microsoft.com/exchange/route-mail-between-active-directory-sites-exchange-2013-help"
    },
    {
      "concept": "Group Policy background refresh (members)",
      "value": "90 min + 0–30 min random",
      "meaning": "Computer and user policy refresh interval on clients and member servers after startup and sign-in.",
      "exam": "Need a change now? Use gpupdate /force or Invoke-GPUpdate.",
      "source": "https://learn.microsoft.com/windows-server/identity/ad-ds/manage/group-policy/group-policy-processing"
    },
    {
      "concept": "Group Policy refresh (domain controllers)",
      "value": "5 minutes",
      "meaning": "DCs check for computer policy changes every five minutes.",
      "exam": "A setting in the Default Domain Controllers Policy reaches DCs much faster than it reaches members.",
      "source": "https://learn.microsoft.com/windows-server/identity/ad-ds/manage/group-policy/group-policy-processing"
    },
    {
      "concept": "gMSA password rotation (default)",
      "value": "30 days",
      "meaning": "The DC-managed gMSA password changes automatically on this interval.",
      "exam": "The interval is set only at creation (-ManagedPasswordIntervalInDays); recreate the gMSA to change it.",
      "source": "https://learn.microsoft.com/windows-server/identity/ad-ds/manage/understand-service-accounts"
    },
    {
      "concept": "KDS root key availability",
      "value": "Up to about 10 hours",
      "meaning": "After Add-KdsRootKey -EffectiveImmediately, DCs may wait this long before using the key.",
      "exam": "gMSA creation fails right after the key is made; in a lab, back-date it with -EffectiveTime ((Get-Date).AddHours(-10)).",
      "source": "https://learn.microsoft.com/windows-server/security/group-managed-service-accounts/create-the-key-distribution-services-kds-root-key"
    }
  ],
  "numbersConfused": [
    {
      "a": "180 minutes — default site link interval",
      "b": "180 days — default tombstone lifetime",
      "tip": "Minutes are about how often sites replicate; days are about how long deletions are remembered."
    }
  ],
  "learnLabs": [
    {
      "title": "Deploy and manage Azure IaaS Active Directory domain controllers in Azure",
      "url": "https://learn.microsoft.com/training/modules/deploy-manage-azure-iaas-active-directory-domain-controllers-azure/"
    },
    {
      "title": "Manage AD DS domain controllers and FSMO roles",
      "url": "https://learn.microsoft.com/training/modules/manage-active-directory-domain-services-flexible-single-master-operation-roles/"
    },
    {
      "title": "Implement Group Policy Objects",
      "url": "https://learn.microsoft.com/training/modules/implement-group-policy-objects/"
    }
  ],
  "scenarios": [
    [
      "A branch office has no secure server room and a slow WAN link. Users must still sign in when the link is down. What do you deploy and configure?",
      "An RODC with DNS (and the GC role or universal group membership caching), branch users and their computers in the Allowed list of its password replication policy, and their passwords prepopulated."
    ],
    [
      "The DC that holds the RID master role burned out and cannot be repaired. Users report that new accounts can no longer be created on some DCs. What do you do?",
      "Seize the RID master role to a healthy DC with Move-ADDirectoryServerOperationMasterRole -Force, clean up the failed DC metadata and never bring the old DC back online as it was."
    ],
    [
      "After a merger, users in fabrikam.com need access to a few servers in contoso.com, but must not be able to authenticate to any other Contoso computer. Which trust setup meets this?",
      "A forest trust (or external trust) where contoso.com trusts fabrikam.com, with selective authentication, and the Allowed to authenticate permission granted on the required servers only."
    ],
    [
      "Four web servers in a farm need one service identity with automatic password changes. What should you use and what is the first step?",
      "A group Managed Service Account. First make sure the forest has a KDS root key (Add-KdsRootKey), then create the gMSA and allow the web servers to retrieve its password."
    ],
    [
      "A drive mapping deployed with a Group Policy preference must reach only members of the Finance group in the Sales OU GPO. How do you do it without another GPO?",
      "Use item-level targeting on the drive map item with a security group condition for Finance."
    ]
  ],
  "labs": [
    {
      "type": "click-match",
      "id": "ch1-lab-fsmo-scope",
      "title": "Match the FSMO Role to its Scope",
      "instructions": "Click a role, then click whether there is one per forest or one per domain.",
      "categories": [
        "One per forest",
        "One per domain"
      ],
      "items": [
        {
          "text": "Schema master",
          "category": "One per forest"
        },
        {
          "text": "Domain naming master",
          "category": "One per forest"
        },
        {
          "text": "RID master",
          "category": "One per domain"
        },
        {
          "text": "PDC emulator",
          "category": "One per domain"
        },
        {
          "text": "Infrastructure master",
          "category": "One per domain"
        }
      ]
    },
    {
      "type": "click-order",
      "id": "ch1-lab-gpo-order",
      "title": "Order Group Policy Processing",
      "instructions": "Put the GPO locations in the order the client processes them, first to last.",
      "items": [
        "Domain",
        "Local",
        "Child OU",
        "Site",
        "Parent OU"
      ],
      "answer": [
        "Local",
        "Site",
        "Domain",
        "Parent OU",
        "Child OU"
      ]
    },
    {
      "type": "fill-blank",
      "id": "ch1-lab-adds-terms",
      "title": "AD DS Terms Fill-In",
      "instructions": "Type the missing term.",
      "questions": [
        {
          "prompt": "Before creating the first gMSA, create the KDS _____ key.",
          "answer": "root"
        },
        {
          "prompt": "A domain controller that replicates inbound only and caches only allowed passwords is a read-only domain _____.",
          "answer": "controller"
        },
        {
          "prompt": "The process on each DC that builds replication connection objects is the Knowledge Consistency _____.",
          "answer": "checker"
        },
        {
          "prompt": "A GPO link set to _____ applies even to OUs that block inheritance.",
          "answer": "enforced"
        }
      ]
    }
  ],
  "flashcards": [
    {
      "term": "RODC",
      "def": "Read-only domain controller: inbound-only replication, read-only database and DNS, caches only passwords allowed by its password replication policy.",
      "notes": "Default PRP denies Administrators, Server Operators, Backup Operators, Account Operators and the Denied RODC Password Replication Group.",
      "learnModule": {
        "title": "Deploy and manage Azure IaaS AD domain controllers in Azure",
        "url": "https://learn.microsoft.com/training/modules/deploy-manage-azure-iaas-active-directory-domain-controllers-azure/"
      }
    },
    {
      "term": "Password Replication Policy",
      "def": "The Allowed and Denied lists that decide which account passwords an RODC may cache. Deny wins.",
      "notes": "Prepopulate allowed passwords so branch users can sign in while the WAN is down."
    },
    {
      "term": "FSMO roles",
      "def": "Five single-master operations: schema master and domain naming master (forest), RID master, PDC emulator and infrastructure master (each domain).",
      "notes": "Transfer when both DCs are online; seize with Move-ADDirectoryServerOperationMasterRole -Force only for a failed holder.",
      "learnModule": {
        "title": "Manage AD DS domain controllers and FSMO roles",
        "url": "https://learn.microsoft.com/training/modules/manage-active-directory-domain-services-flexible-single-master-operation-roles/"
      }
    },
    {
      "term": "PDC emulator",
      "def": "Domain FSMO role that is the time source, handles urgent password changes and account lockout, and is the default target for GPO editing."
    },
    {
      "term": "Forest trust",
      "def": "A transitive trust between two forest root domains covering all domains in both forests, but not extended to a third forest.",
      "notes": "Needs name resolution between the forests (for example conditional forwarders)."
    },
    {
      "term": "Selective authentication",
      "def": "Trust setting that lets trusted users authenticate only to computers where they hold the Allowed to authenticate permission."
    },
    {
      "term": "Site link",
      "def": "Logical path between sites with a cost (default 100), schedule and replication interval (default 180 minutes, minimum 15)."
    },
    {
      "term": "Tombstone lifetime",
      "def": "How long deleted objects are kept as tombstones before garbage collection; 180 days by default in current forests.",
      "notes": "A DC that has not replicated longer than this can cause lingering objects."
    },
    {
      "term": "gMSA",
      "def": "Group Managed Service Account: one service identity for many hosts, password computed by DCs from the KDS root key and rotated every 30 days by default.",
      "learnModule": {
        "title": "Create and manage Active Directory objects",
        "url": "https://learn.microsoft.com/training/modules/create-manage-active-directory-objects/"
      }
    },
    {
      "term": "dMSA",
      "def": "Delegated Managed Service Account (Windows Server 2025): machine-bound account with randomized keys that can replace a legacy service account and disable its password."
    },
    {
      "term": "AGDLP",
      "def": "Accounts into Global groups, Global groups into Domain Local groups, Permissions to the Domain Local group."
    },
    {
      "term": "Item-level targeting",
      "def": "Group Policy preference feature that applies an individual preference item only when conditions (group, OS, IP range, site...) match.",
      "learnModule": {
        "title": "Implement Group Policy Objects",
        "url": "https://learn.microsoft.com/training/modules/implement-group-policy-objects/"
      }
    }
  ],
  "quiz": [
    {
      "q": "Which disk setting does Microsoft recommend for the data disk that stores NTDS.dit on an Azure DC VM?",
      "opts": [
        "Host caching None",
        "Host caching Read/Write",
        "Ephemeral disk",
        "Write Accelerator"
      ],
      "ans": 0,
      "topicIdx": 0,
      "exp": "Host caching None protects database consistency because the AD database engine controls its own write ordering."
    },
    {
      "q": "Which group is set to Allow in the default RODC password replication policy?",
      "opts": [
        "Denied RODC Password Replication Group",
        "Account Operators",
        "Allowed RODC Password Replication Group",
        "Backup Operators"
      ],
      "ans": 2,
      "topicIdx": 1,
      "exp": "The Allowed RODC Password Replication Group is the only default Allow entry, and it starts empty."
    },
    {
      "q": "Which role must be online to create a new child domain in the forest?",
      "opts": [
        "PDC emulator",
        "Infrastructure master",
        "RID master",
        "Domain naming master"
      ],
      "ans": 3,
      "topicIdx": 2,
      "exp": "The domain naming master controls adding and removing domains in the forest."
    },
    {
      "q": "Which trust type is non-transitive and links one domain to one domain in another forest?",
      "opts": [
        "External trust",
        "Forest trust",
        "Shortcut trust",
        "Tree-root trust"
      ],
      "ans": 0,
      "topicIdx": 3,
      "exp": "An external trust is non-transitive and connects two individual domains in different forests."
    },
    {
      "q": "Which command gives a quick summary of replication failures and deltas for all DCs?",
      "opts": [
        "dcdiag /fix",
        "repadmin /replsummary",
        "netdom query fsmo",
        "gpresult /r"
      ],
      "ans": 1,
      "topicIdx": 4,
      "exp": "repadmin /replsummary summarizes replication status for every DC."
    },
    {
      "q": "A global group can contain members from which location?",
      "opts": [
        "Any domain in the forest",
        "Any trusted forest",
        "Only its own domain",
        "Only the forest root domain"
      ],
      "ans": 2,
      "topicIdx": 5,
      "exp": "Global groups contain accounts and global groups from their own domain only."
    },
    {
      "q": "Which account type is designed to replace a legacy service account on Windows Server 2025 and disable its password?",
      "opts": [
        "Virtual account",
        "sMSA",
        "gMSA",
        "dMSA"
      ],
      "ans": 3,
      "topicIdx": 6,
      "exp": "A delegated MSA can supersede a legacy service account and binds authentication to specified machine identities."
    },
    {
      "q": "By default, how often do domain member computers refresh Group Policy in the background?",
      "opts": [
        "Every 5 minutes",
        "Every 90 minutes plus up to 30 minutes",
        "Every 8 hours",
        "Only at restart"
      ],
      "ans": 1,
      "topicIdx": 7,
      "exp": "Members refresh every 90 minutes with a random offset of up to 30 minutes; DCs refresh every 5 minutes."
    }
  ],
  "practice": [
    {
      "q": "Contoso extends its on-premises forest to Azure and deploys two domain controllers on Azure VMs in one virtual network. Domain-joined VMs in that virtual network fail to locate the domain. The DCs are healthy. What should you do?",
      "o": [
        "Assign a public IP address to each DC",
        "Configure the virtual network custom DNS servers to use the private IP addresses of the two DCs",
        "Enable host caching Read/Write on the DC data disks",
        "Move both DCs into one availability set"
      ],
      "a": "B",
      "e": "Domain-joined VMs find DCs through DNS SRV records. Pointing the virtual network DNS settings at the DCs gives every VM in the network (and peered networks) a resolver that knows the AD domain.",
      "w": {
        "A": "A public IP exposes the DC to the internet and does nothing for internal name resolution.",
        "C": "Read/Write caching on the database disk risks AD database consistency; the guidance is None.",
        "D": "Availability sets affect resiliency, not the DNS servers the VMs query."
      }
    },
    {
      "q": "You plan to deploy a domain controller on an Azure VM. Which two configurations follow Microsoft guidance? (Choose two.)",
      "o": [
        "Store NTDS.dit and SYSVOL on a separate data disk with host caching set to None",
        "Use an ephemeral OS disk to speed up restarts",
        "Assign a static private IP address to the VM network interface",
        "Configure the NIC to receive its IP address from DHCP with a short lease",
        "Expose RDP through a public IP so the DC can be managed during outages"
      ],
      "a": "AC",
      "e": "Microsoft recommends a dedicated persistent data disk with host caching None for the AD database, logs and SYSVOL, and a static private IP on the DC NIC so clients can always reach it.",
      "w": {
        "B": "Ephemeral OS disks are not supported for DCs; a persistent OS disk lets the DC recover after host maintenance.",
        "D": "DCs should use a static private address, not a dynamic one.",
        "E": "DCs should never have a public IP; use Azure Bastion for administration."
      }
    },
    {
      "q": "Fabrikam opens a branch office with no secure server room. A local technician who is not a Domain Admin must install and manage the branch DC. Only branch users should have passwords stored there. What should you do first?",
      "o": [
        "Promote a writable DC and add the technician to Server Operators",
        "Install an RODC from the technician account and add Domain Users to the Allowed RODC Password Replication Group",
        "Pre-create an RODC account, set the technician as delegated administrator and allow only the branch users group in its password replication policy",
        "Install a writable DC and enable BitLocker"
      ],
      "a": "C",
      "e": "A staged RODC installation lets a Domain Admin pre-create the account with the delegated administrator and the password replication policy; the technician then attaches the server without domain-wide rights.",
      "w": {
        "A": "A writable DC stores every password and Server Operators is a privileged domain group, so both requirements fail.",
        "B": "A non-admin cannot promote an unstaged RODC, and allowing Domain Users would cache every user password.",
        "D": "BitLocker protects the disk at rest but a writable DC still holds all passwords and needs a Domain Admin to install it."
      }
    },
    {
      "q": "A branch RODC was stolen. You must limit the damage to the accounts whose passwords were cached on it. What should you do?",
      "o": [
        "Delete the RODC computer account in Active Directory Users and Computers and choose to reset the passwords of the accounts that were stored on it",
        "Seize the PDC emulator role",
        "Run repadmin /syncall on a hub DC",
        "Remove the users from the Allowed RODC Password Replication Group"
      ],
      "a": "A",
      "e": "Deleting the RODC account offers to reset the passwords of every account cached on that RODC, which makes the stolen hashes useless.",
      "w": {
        "B": "The RODC never held FSMO roles, so seizing a role does nothing for the stolen passwords.",
        "C": "Forcing replication between other DCs does not invalidate credentials already cached on the stolen server.",
        "D": "Changing the Allowed list stops future caching but the stolen copy already contains the passwords."
      }
    },
    {
      "q": "Users at a branch office cannot sign in when the WAN link fails, although an RODC runs in the branch and their accounts are in its Allowed list. What should you do?",
      "o": [
        "Add the users to the Denied RODC Password Replication Group",
        "Transfer the infrastructure master role to the RODC",
        "Increase the site link cost",
        "Prepopulate the passwords of the branch users and their computers on the RODC"
      ],
      "a": "D",
      "e": "An allowed password is cached only after the account first authenticates through the RODC, unless you prepopulate it. Prepopulating the user and computer passwords makes offline sign-in possible.",
      "w": {
        "A": "Deny wins over Allow, so this would stop caching completely.",
        "B": "An RODC cannot hold FSMO roles.",
        "C": "Site link cost affects replication path selection, not credential caching."
      }
    },
    {
      "q": "The domain controller that holds the PDC emulator role must be taken offline for a planned two-day hardware upgrade. What should you do before the shutdown?",
      "o": [
        "Seize the role with ntdsutil after the shutdown",
        "Transfer the PDC emulator role to another DC with Move-ADDirectoryServerOperationMasterRole",
        "Demote the DC and promote it again after the upgrade",
        "Nothing; the role fails over automatically"
      ],
      "a": "B",
      "e": "For planned maintenance both DCs are online, so a graceful transfer is the right choice; it keeps time sync, lockout processing and password change handling working.",
      "w": {
        "A": "Seizing is for permanent failures, and a seized DC must not come back unchanged.",
        "C": "Demoting is unnecessary for a temporary outage and creates avoidable risk.",
        "D": "FSMO roles never move automatically."
      }
    },
    {
      "q": "Administrators can no longer create user accounts on several DCs in the contoso.com domain. Event logs show that the DCs cannot obtain a new pool of relative identifiers. Which role holder should you investigate?",
      "o": [
        "Schema master",
        "Domain naming master",
        "RID master",
        "Infrastructure master"
      ],
      "a": "C",
      "e": "The RID master hands out pools of relative IDs to DCs; when it is unreachable, DCs eventually run out and object creation fails.",
      "w": {
        "A": "The schema master is needed only for schema changes.",
        "B": "The domain naming master is needed only to add or remove domains and application partitions.",
        "D": "The infrastructure master updates cross-domain references and does not allocate RIDs."
      }
    },
    {
      "q": "You need to identify which domain controllers hold the schema master and the domain naming master roles. Which two commands provide this information? (Choose two.)",
      "o": [
        "Get-ADDomain",
        "Get-ADForest",
        "netdom query fsmo",
        "Get-ADDomainControllerPasswordReplicationPolicy",
        "gpresult /r"
      ],
      "a": "BC",
      "e": "Get-ADForest returns the forest-wide role holders (SchemaMaster and DomainNamingMaster) and netdom query fsmo lists all five role holders.",
      "w": {
        "A": "Get-ADDomain returns only the three domain-wide roles.",
        "D": "This cmdlet reports RODC password replication lists, not FSMO roles.",
        "E": "gpresult reports applied Group Policy."
      }
    },
    {
      "q": "Contoso acquires Fabrikam, which has its own single-domain forest. Fabrikam users need access to three file servers in Contoso. Security requires that Fabrikam users cannot authenticate to any other Contoso computer. What should you configure?",
      "o": [
        "A shortcut trust with forest-wide authentication",
        "A one-way forest trust in which Contoso trusts Fabrikam, with selective authentication and Allowed to authenticate granted on the three servers",
        "A one-way forest trust in which Fabrikam trusts Contoso",
        "A realm trust with SID filtering turned off"
      ],
      "a": "B",
      "e": "Contoso must trust Fabrikam so that Fabrikam accounts can be used on Contoso resources. Selective authentication blocks authentication everywhere except computers where the Allowed to authenticate permission is granted.",
      "w": {
        "A": "Shortcut trusts work only between domains of the same forest, and forest-wide authentication allows access to every computer.",
        "C": "This direction lets Contoso users into Fabrikam, the opposite of what is needed.",
        "D": "Realm trusts are for non-Windows Kerberos realms, and disabling SID filtering weakens security."
      }
    },
    {
      "q": "Contoso has three forests: Corp, Labs and Partner. Corp has a two-way forest trust with Labs, and Labs has a two-way forest trust with Partner. Users in Corp cannot access resources in Partner. What should you do?",
      "o": [
        "Enable SID history on the Corp-Labs trust",
        "Create a shortcut trust between Corp and Labs",
        "Convert the existing trusts to external trusts",
        "Create a forest trust between Corp and Partner"
      ],
      "a": "D",
      "e": "Forest trusts are transitive only between the two forests they connect, so Corp needs its own trust with Partner.",
      "w": {
        "A": "SID history is about migrated accounts and does not create a trust path.",
        "B": "Shortcut trusts are within a single forest.",
        "C": "External trusts are non-transitive, so they would not help either."
      }
    },
    {
      "q": "Users in the Lisbon office sign in slowly. You find they authenticate against DCs in Seattle. The Lisbon site has a DC. What is the most likely cause?",
      "o": [
        "The Lisbon client IP subnet is not associated with the Lisbon site",
        "The site link interval is 180 minutes",
        "The Lisbon DC is not the PDC emulator",
        "Universal group membership caching is enabled"
      ],
      "a": "A",
      "e": "DC Locator uses the client subnet to find its site. A subnet that is missing or linked to the wrong site sends clients to any DC, which can be far away.",
      "w": {
        "B": "The replication interval affects how fast changes arrive, not which DC clients choose.",
        "C": "Authentication does not require the PDC emulator.",
        "D": "Caching universal group membership reduces GC lookups and does not redirect clients."
      }
    },
    {
      "q": "Changes made at headquarters take up to three hours to reach the Oslo branch DC. You need intersite replication every 30 minutes during business hours with the least administrative effort. What should you do?",
      "o": [
        "Create a manual connection object on each DC",
        "Reduce the HQ-Oslo site link cost to 1",
        "Add the Oslo DC to the Allowed RODC Password Replication Group",
        "Set the replication interval on the HQ-Oslo site link to 30 minutes"
      ],
      "a": "D",
      "e": "The default site link interval is 180 minutes. Setting it to 30 minutes (a multiple of 15) within the existing schedule meets the requirement and keeps the KCC managing connections.",
      "w": {
        "A": "Manual connections bypass the KCC and add ongoing administration.",
        "C": "That group controls RODC password caching, not replication frequency.",
        "B": "Cost decides which path is used, not how often replication runs."
      }
    },
    {
      "q": "A DC at a remote site was disconnected for seven months and powered off. The forest uses the default tombstone lifetime. What should you do?",
      "o": [
        "Power it on and run repadmin /syncall",
        "Power it on and transfer the RID master to it",
        "Do not reconnect it; remove it from the domain with metadata cleanup and deploy a new DC",
        "Increase the site link cost and then reconnect it"
      ],
      "a": "C",
      "e": "Seven months exceeds the default 180-day tombstone lifetime, so the DC may hold deleted objects that other DCs no longer know about. Remove it and build a new DC instead.",
      "w": {
        "A": "Forcing replication from an out-of-date DC can spread lingering objects.",
        "B": "Giving an outdated DC a FSMO role makes the risk worse.",
        "D": "Link cost does not fix the stale database."
      }
    },
    {
      "q": "Users from the partner forest fabrikam.com, linked by a forest trust, must get Modify access to a share on a Contoso file server. Contoso users already get access through the GG-Projects global group. You want to follow AGDLP. Which two actions should you perform? (Choose two.)",
      "o": [
        "Create a domain local group in contoso.com and grant it Modify on the share",
        "Add the Fabrikam users directly to GG-Projects",
        "Add GG-Projects and the Fabrikam global group to the domain local group",
        "Create a universal group in fabrikam.com that contains GG-Projects",
        "Grant Modify on the share to each Fabrikam user account"
      ],
      "a": "AC",
      "e": "AGDLP grants permissions to a domain local group in the resource domain. Domain local groups accept global groups from the own domain and from trusted forests, so both role groups can be nested in it.",
      "w": {
        "B": "Global groups accept members only from their own domain.",
        "D": "Universal groups are forest-scoped and cannot contain groups from another forest.",
        "E": "Assigning permissions to individual accounts does not scale and breaks the AGDLP model."
      }
    },
    {
      "q": "A site has no global catalog server and a slow WAN link. Users in the site sign in slowly because a GC must be contacted for universal group membership. You cannot add a GC. What should you do?",
      "o": [
        "Convert all universal groups to domain local groups",
        "Enable universal group membership caching for the site",
        "Transfer the infrastructure master to the site DC",
        "Configure a shortcut trust"
      ],
      "a": "B",
      "e": "Universal group membership caching lets DCs in a site without a GC cache the universal group membership of users who sign in there, removing the GC lookup across the WAN.",
      "w": {
        "A": "Changing group scopes changes access across the forest and is not a targeted fix.",
        "C": "The infrastructure master does not answer universal group membership queries at sign-in.",
        "D": "Shortcut trusts shorten trust paths between domains; they do not provide GC data."
      }
    },
    {
      "q": "Fabrikam runs a web application on six load-balanced IIS servers. The application pool needs one domain identity, and security requires that no administrator knows its password and that it changes automatically. What should you use?",
      "o": [
        "A standalone managed service account",
        "A domain user account with a 30-day password policy",
        "A virtual account",
        "A group managed service account"
      ],
      "a": "D",
      "e": "A gMSA is a single managed identity that several hosts can use; DCs compute the password and authorized hosts retrieve it automatically.",
      "w": {
        "A": "A standalone MSA can be used on one computer only.",
        "B": "A user account still needs someone to set and know its password.",
        "C": "A virtual account is local to one computer and presents the computer account on the network."
      }
    },
    {
      "q": "You run New-ADServiceAccount to create a gMSA in a forest that has never used managed service accounts, and the command fails because no key is available. What should you do first?",
      "o": [
        "Run Add-KdsRootKey",
        "Run Install-ADServiceAccount on each host",
        "Raise the domain functional level",
        "Run Test-ADServiceAccount"
      ],
      "a": "A",
      "e": "DCs generate gMSA passwords from the KDS root key. Create it once per forest with Add-KdsRootKey, then retry the creation.",
      "w": {
        "B": "Hosts install the gMSA only after it exists.",
        "C": "The missing item is the KDS root key, not the functional level.",
        "D": "Test-ADServiceAccount only checks an installed gMSA on a host."
      }
    },
    {
      "q": "A GPO linked to the domain sets a desktop wallpaper. The Kiosks OU must not receive any domain-level GPO except the security baseline GPO, which is also linked to the domain. Which two actions should you perform? (Choose two.)",
      "o": [
        "Configure loopback processing in Replace mode",
        "Set Block Inheritance on the Kiosks OU",
        "Delete the wallpaper GPO",
        "Set the security baseline GPO link to Enforced",
        "Add a WMI filter to the security baseline GPO"
      ],
      "a": "BD",
      "e": "Block Inheritance stops domain GPOs from reaching the Kiosks OU, and Enforced on the baseline link makes that one GPO apply anyway.",
      "w": {
        "A": "Loopback changes which user settings apply based on the computer location; it does not filter domain GPOs.",
        "C": "Deleting the wallpaper GPO affects every other OU too.",
        "E": "A WMI filter can only narrow where the baseline applies; it cannot push it through a blocked OU."
      }
    },
    {
      "q": "You add a new registry preference item to the computer settings of a GPO linked to the Sales OU. Ten minutes later the value is still missing on a Sales computer, and you need it applied now without a restart. What should you run on that computer?",
      "o": [
        "gpresult /r",
        "repadmin /syncall",
        "gpupdate /force",
        "netdom query fsmo"
      ],
      "a": "C",
      "e": "gpupdate /force reapplies all policy and preference settings immediately instead of waiting for the background refresh of 90 minutes plus a random offset.",
      "w": {
        "A": "gpresult shows what applied; it does not apply anything.",
        "B": "repadmin forces AD replication between DCs, not policy processing on a client.",
        "D": "netdom query fsmo lists role holders."
      }
    },
    {
      "q": "A Group Policy preference creates a registry value on Sales computers. When a computer moves out of the Sales OU, the value must be removed automatically. What should you configure on the preference item?",
      "o": [
        "Apply once and do not reapply",
        "Run in logged-on user security context",
        "The Create action",
        "Remove this item when it is no longer applied"
      ],
      "a": "D",
      "e": "Remove this item when it is no longer applied deletes the setting when the item falls out of scope; it switches the item action to Replace.",
      "w": {
        "A": "Apply once prevents later reapplication but leaves the value behind.",
        "C": "Create only adds the value if it is missing and never removes it.",
        "B": "The security context controls which account applies the item, not cleanup."
      }
    }
  ]
};
