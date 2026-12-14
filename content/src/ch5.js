'use strict';
// AZ-802 Chapter 5: Manage storage and file services (skill area 5.0, objectives 5.1-5.3).
// Original content written for this course; facts checked against Microsoft Learn (links per topic).
module.exports = {
  "topics": [
    {
      "title": "Azure file shares: create, connect and set permissions",
      "paragraphs": [
        "<strong>Azure Files</strong> offers fully managed SMB (and NFS) file shares in an Azure storage account. A Windows Server or Windows client mounts an SMB share by its UNC path <code>\\\\&lt;account&gt;.file.core.windows.net\\&lt;share&gt;</code>. SMB needs <strong>TCP port 445</strong> open outbound; when an ISP or firewall blocks 445, connect over a site-to-site VPN or ExpressRoute instead. From outside the share's Azure region the client must support SMB 3.x.",
        "<h4>Creating and managing shares</h4>",
        "<ul><li>Share names use only lowercase letters, numbers and single hyphens.</li><li>Choose a <strong>media tier</strong>: SSD (premium) for low latency, HDD (standard) for general-purpose data.</li><li>With the <strong>provisioned v2</strong> billing model you provision storage, IOPS and throughput per share; a share can be provisioned up to 256 TiB. Azure suggests IOPS and throughput from the storage size, and you can override them.</li><li>Manage shares in the portal, with Azure PowerShell (<code>New-AzRmStorageShare</code>) or Azure CLI. Use share snapshots and Azure Backup for point-in-time protection.</li></ul>",
        "<h4>Two layers of permissions</h4>",
        "<table><tr><th>Layer</th><th>What controls it</th><th>Notes</th></tr><tr><td>Identity source</td><td>AD DS, Microsoft Entra Domain Services or Microsoft Entra Kerberos, enabled on the storage account</td><td>Needed for identity-based (Kerberos) access instead of the storage account key.</td></tr><tr><td>Share level</td><td>Azure RBAC roles: Storage File Data SMB Share Reader, Contributor, Elevated Contributor</td><td>Or a <strong>default share-level permission</strong> for all authenticated identities (starts as None). Changes usually apply within 30 minutes.</td></tr><tr><td>Directory / file level</td><td>Windows ACLs (NTFS permissions), including on the root</td><td>Set with File Explorer or icacls, or with the portal for Microsoft Entra Kerberos identities.</td></tr></table>",
        "A default share-level permission is the answer when identities cannot sync to Microsoft Entra ID, such as computer accounts, gMSAs or an AD DS forest synced to a different tenant, because RBAC roles can only be assigned to Entra identities. To edit ACLs without the storage account key, give admins the <strong>Storage File Data SMB Admin</strong> role, which includes share access plus the right to take ownership.",
        "<figure class=\"topic-example\"><div class=\"topic-example-label\">Example</div><p>Contoso enables AD DS authentication on its storage account, assigns the Finance group Storage File Data SMB Share Contributor on the <em>finance</em> share, and then sets NTFS permissions so only Finance-Managers can write to the Budgets folder. A user who has the RBAC role but no NTFS permission on Budgets still cannot open it: both layers must allow the access.</p></figure>",
        "The storage account key is a full administrator key for every share and service in the account. Use it only for break-glass tasks and prefer identity-based mounting."
      ],
      "keypoint": "Share-level access comes from Azure RBAC (or a default share-level permission); file and folder access comes from Windows ACLs. Both must allow it.",
      "code": "New-AzRmStorageShare -ResourceGroupName 'rg-files' -StorageAccountName 'contosofiles' -Name 'finance' -QuotaGiB 1024\nTest-NetConnection -ComputerName 'contosofiles.file.core.windows.net' -Port 445\nnet use Z: \\\\contosofiles.file.core.windows.net\\finance",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Creates the SMB share finance in the storage account with a 1 TiB size (quota)."
        },
        {
          "line": 2,
          "text": "Checks from the client that TCP 445 to the file endpoint is reachable before mounting."
        },
        {
          "line": 3,
          "text": "Mounts the share with the signed-in domain identity (identity-based authentication must be enabled)."
        }
      ],
      "learnLinks": [
        {
          "title": "Mount SMB Azure file share on Windows",
          "url": "https://learn.microsoft.com/azure/storage/files/storage-how-to-use-files-windows"
        },
        {
          "title": "Assign share-level permissions for Azure file shares",
          "url": "https://learn.microsoft.com/azure/storage/files/storage-files-identity-assign-share-level-permissions"
        },
        {
          "title": "Configure directory-level and file-level permissions for Azure file shares",
          "url": "https://learn.microsoft.com/azure/storage/files/storage-files-identity-configure-file-level-permissions"
        }
      ]
    },
    {
      "title": "Azure File Sync: deploy, tier and monitor",
      "paragraphs": [
        "<strong>Azure File Sync</strong> turns Windows Server (2016 or later) into a cache of an Azure file share. The building blocks are:",
        "<ol><li><strong>Storage Sync Service</strong>: the Azure resource that holds the sync topology.</li><li><strong>Azure File Sync agent</strong> installed on each server, which is then <strong>registered</strong> with the service.</li><li><strong>Sync group</strong>: one <strong>cloud endpoint</strong> (an Azure file share in the same region as the Storage Sync Service) plus one or more <strong>server endpoints</strong> (a folder or volume path on a registered server).</li></ol>",
        "Server endpoints must be on <strong>NTFS</strong> volumes (ReFS, FAT and FAT32 are not supported), cannot be nested, and cloud tiering is not supported on the system volume. In a failover cluster, only clustered disks are supported, not Cluster Shared Volumes.",
        "<h4>Cloud tiering</h4>",
        "With cloud tiering, the full namespace stays on the server, but cold file content lives only in Azure and is recalled on access. Two policies decide what is tiered:",
        "<ul class=\"topic-bullets\"><li>The <strong>volume free space policy</strong>: keep this percentage of the volume free (20% is the suggested starting point).</li><li>The optional <strong>date policy</strong>: tier files not accessed for N days.</li><li>When several server endpoints share a volume, the <strong>highest</strong> free space percentage becomes the effective policy for all of them.</li></ul>",
        "<h4>Changes made directly in the cloud</h4>",
        "Server-side changes are detected at once through the NTFS USN journal. Changes written straight into the Azure file share are found by a <strong>change detection job that runs every 24 hours</strong>. To sync them immediately, run <code>Invoke-AzStorageSyncChangeDetection</code>.",
        "<h4>Monitoring</h4>",
        "<ul><li><strong>Azure portal / Azure Monitor</strong>: metrics such as Sync Session Result, Files not syncing, Server online status, Cloud tiering recall size. Metrics arrive every 15 to 20 minutes, so evaluate alerts every 30 minutes or more. The Storage Sync Service offers a set of <strong>recommended alerts</strong>.</li><li><strong>On the server</strong>: the Telemetry event log under Applications and Services\\Microsoft\\FileSync\\Agent (for example event 9102 when a sync session completes, 9302 for progress, 9301 for service communication) and the <strong>AFS Bytes Transferred</strong> and <strong>AFS Sync Operations</strong> performance counters.</li></ul>",
        "<figure class=\"topic-example\"><div class=\"topic-example-label\">Example</div><p>A branch server holds 4 TB of project data on a 1 TB volume. With cloud tiering and a 20% free space policy, about 800 GB of the most recently used files stay local; everything else shows in File Explorer but is pulled from Azure only when someone opens it.</p></figure>"
      ],
      "keypoint": "Sync group = one cloud endpoint + server endpoints. Cloud tiering keeps hot files local; cloud-side changes wait for the 24-hour change detection job unless you invoke it.",
      "code": "Invoke-AzStorageSyncChangeDetection -ResourceGroupName 'rg-files' -StorageSyncServiceName 'sss-contoso' -SyncGroupName 'Projects' -CloudEndpointName '<cloud-endpoint-guid>'\nGet-WinEvent -LogName 'Microsoft-FileSync-Agent/Telemetry' -MaxEvents 20 | Where-Object Id -eq 9102",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Starts change detection on the Azure file share now instead of waiting for the daily job."
        },
        {
          "line": 2,
          "text": "Reads recent Telemetry events on the server and keeps the 9102 events, which report each completed sync session and its result."
        }
      ],
      "learnLinks": [
        {
          "title": "Deploy Azure File Sync",
          "url": "https://learn.microsoft.com/azure/storage/file-sync/file-sync-deployment-guide"
        },
        {
          "title": "Azure File Sync cloud tiering policies",
          "url": "https://learn.microsoft.com/azure/storage/file-sync/file-sync-cloud-tiering-policy"
        },
        {
          "title": "Monitor Azure File Sync",
          "url": "https://learn.microsoft.com/azure/storage/file-sync/file-sync-monitoring"
        }
      ]
    },
    {
      "title": "Migrating DFS Replication and file shares to Azure",
      "paragraphs": [
        "<h4>From DFS Replication to Azure File Sync</h4>",
        "DFS-R and Azure File Sync are both replication engines, so in most cases Azure File Sync replaces DFS-R. Microsoft's documented order is:",
        "<ol><li>Create a sync group that represents the DFS-R topology.</li><li>On the server that holds the <strong>full data set</strong>, install the agent, register it and create a server endpoint <strong>without</strong> cloud tiering.</li><li>Let all data sync to the Azure file share.</li><li>Install and register the agent on the remaining DFS-R members.</li><li><strong>Disable DFS-R</strong>.</li><li>Create server endpoints on the other servers, still without cloud tiering.</li><li>Confirm sync finished and test, then retire DFS-R.</li><li>Only now enable cloud tiering where needed.</li></ol>",
        "If both must run side by side (for example during migration, or for a hub server that collects data from branches), cloud tiering must be <strong>disabled</strong> on volumes with DFS-R replicated folders, and server endpoints must not be placed on DFS-R read-only replicated folders. <strong>DFS Namespaces</strong> work fully with Azure File Sync and keep user paths unchanged.",
        "<h4>From file shares to Azure Files</h4>",
        "<table><tr><th>Tool</th><th>Use it when</th></tr><tr><td>Azure File Sync</td><td>The source is a Windows file server (2016 or later can be synced in place) and you want a local cache or a hybrid end state.</td></tr><tr><td>Azure Storage Mover</td><td>A managed, large one-time or repeated migration from SMB or NFS sources (Windows, Linux, NAS) into Azure file shares when you will not keep Azure File Sync.</td></tr><tr><td>AzCopy / Robocopy</td><td>Smaller or scripted copies; Robocopy preserves ACLs and timestamps when you copy to a mounted share.</td></tr><tr><td>Storage Migration Service</td><td>Moving an old Windows (or Samba/NetApp) file server to a new Windows Server, including cutover of the server identity. It does not target Azure Files directly, but it supports destination servers that run Azure File Sync with cloud tiering.</td></tr></table>",
        "<figure class=\"topic-fig\"><img src=\"quiz_images/learn/storage-migration-service.png\" alt=\"Diagram of Storage Migration Service moving files and configuration from many on-premises source servers to new Windows Server destinations on-premises or in Azure.\" loading=\"lazy\" style=\"display:block;max-width:100%;max-height:560px;width:auto;height:auto;margin:0 auto;border-radius:4px;background:#fff\"><figcaption>Storage Migration Service inventories old servers, transfers data and configuration, and cuts over the server identity to the new destination.<br>Image source: <a href=\"https://learn.microsoft.com/windows-server/storage/storage-migration-service/overview\" target=\"_blank\" rel=\"noopener noreferrer\">Storage Migration Service overview</a> (Microsoft Learn)</figcaption></figure>",
        "<figure class=\"topic-example\"><div class=\"topic-example-label\">Example</div><p>Fabrikam runs a Windows Server 2012 R2 file server. It uses Storage Migration Service in Windows Admin Center to inventory, transfer and cut over to a new Windows Server 2025 VM (users keep the same server name), then installs the Azure File Sync agent on the new server to move cold data to Azure Files.</p></figure>"
      ],
      "keypoint": "DFS-R to Azure File Sync: seed from the full server without tiering, disable DFS-R before adding the other endpoints, enable tiering last.",
      "learnLinks": [
        {
          "title": "Plan an Azure File Sync deployment (DFS section)",
          "url": "https://learn.microsoft.com/azure/storage/file-sync/file-sync-planning"
        },
        {
          "title": "Use Azure Storage Mover to migrate to Azure file shares",
          "url": "https://learn.microsoft.com/azure/storage/files/migrate-files-storage-mover"
        },
        {
          "title": "Storage Migration Service overview",
          "url": "https://learn.microsoft.com/windows-server/storage/storage-migration-service/overview"
        }
      ]
    },
    {
      "title": "Windows Server file shares, SMB settings and SMB over QUIC",
      "paragraphs": [
        "Access to a Windows Server share is the <strong>more restrictive</strong> of the share permission and the NTFS permission. A common pattern is to grant Authenticated Users or a broad group Full Control at the share and do the real control with NTFS. <strong>Access-based enumeration</strong> (ABE) hides folders a user cannot read.",
        "<h4>SMB settings worth knowing</h4>",
        "<ul><li><strong>SMB signing</strong>: starting with Windows Server 2025 and Windows 11 24H2, the SMB client requires signing for <strong>outbound</strong> connections by default (previously only SYSVOL and NETLOGON on DCs). Windows 11 24H2 Enterprise, Pro and Education also require inbound signing. Required signing blocks guest access, so guest fallback no longer works.</li><li><strong>SMB encryption</strong>: per share (<code>Set-SmbShare -EncryptData $true</code>) or server-wide; clients can also be told to require encryption for all outbound connections.</li><li><strong>SMB 1.0</strong>: obsolete and insecure; keep it disabled or removed.</li><li><strong>Firewall</strong>: on Windows Server 2025, creating a share enables the <em>File and Printer Sharing (Restrictive)</em> rule group, which no longer opens NetBIOS ports 137-139.</li><li><strong>Alternative ports</strong>: Windows Server 2025 lets clients connect over non-default TCP, QUIC and RDMA ports (defaults 445, 443 and 5445).</li></ul>",
        "<h4>SMB over QUIC</h4>",
        "SMB over QUIC carries SMB inside a TLS 1.3 encrypted QUIC tunnel on <strong>UDP 443</strong>, so mobile users reach an edge file server without a VPN. Requirements:",
        "<ul class=\"topic-bullets\"><li>Windows Server 2025 (any edition) or Windows Server 2022 Datacenter: Azure Edition</li><li>Windows 11 clients</li><li>A <strong>server certificate</strong> from a trusted CA, mapped to the server name</li><li>A firewall rule for UDP 443 inbound</li></ul>",
        "Do <strong>not</strong> open TCP 445 to the internet. Users still authenticate with Kerberos or NTLM; the domain controller does not need internet access.",
        "<strong>Client access control</strong> (Windows Server 2025; Learn also documents it for Windows Server 2022 Datacenter: Azure Edition) adds an allow/deny list of client certificates: <code>Grant-SmbClientAccessToServer</code>, <code>Block-SmbClientAccessToServer</code>, by SHA256 hash of a leaf certificate or by issuer. A client is admitted if no certificate in its chain is denied and at least one is allowed.",
        "<figure class=\"topic-example\"><div class=\"topic-example-label\">Example</div><p>Contoso publishes fs-edge.contoso.com on UDP 443 with a certificate from its enterprise CA. Sales laptops map <code>\\\\fs-edge.contoso.com\\Sales</code> with <code>New-SmbMapping -TransportType QUIC</code>, and only laptops whose client certificate was issued by the Contoso Devices CA are granted access.</p></figure>"
      ],
      "keypoint": "Effective share access = most restrictive of share and NTFS permissions. SMB over QUIC = UDP 443 + server certificate, never TCP 445 to the internet.",
      "code": "New-SmbShare -Name 'Finance' -Path 'D:\\Shares\\Finance' -FullAccess 'CONTOSO\\Domain Admins' -ChangeAccess 'CONTOSO\\Finance' -FolderEnumerationMode AccessBased\nSet-SmbShare -Name 'Finance' -EncryptData $true -Force\nSet-SmbServerConfiguration -EnableSMB1Protocol $false -Force\nNew-SmbServerCertificateMapping -Name 'fs-edge.contoso.com' -Thumbprint '<thumbprint>' -StoreName 'My'",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Creates the share with share permissions and access-based enumeration turned on."
        },
        {
          "line": 2,
          "text": "Requires SMB encryption for every connection to this share."
        },
        {
          "line": 3,
          "text": "Turns off the SMB 1.0 server protocol."
        },
        {
          "line": 4,
          "text": "Maps a certificate to the server name so SMB over QUIC can accept connections for that name."
        }
      ],
      "learnLinks": [
        {
          "title": "SMB over QUIC",
          "url": "https://learn.microsoft.com/windows-server/storage/file-server/smb-over-quic"
        },
        {
          "title": "Configure SMB over QUIC client access control",
          "url": "https://learn.microsoft.com/windows-server/storage/file-server/configure-smb-over-quic-client-access-control"
        },
        {
          "title": "SMB security hardening",
          "url": "https://learn.microsoft.com/windows-server/storage/file-server/smb-security-hardening"
        }
      ]
    },
    {
      "title": "File Server Resource Manager and DFS",
      "paragraphs": [
        "<strong>File Server Resource Manager (FSRM)</strong> is a File Server role service with five features:",
        "<ul><li><strong>Quota management</strong>: limit space per folder or volume; <em>hard</em> quotas block writes, <em>soft</em> quotas only notify. Auto-apply quotas and templates cover new subfolders.</li><li><strong>File screening</strong>: <em>active</em> screens block file types (by file group, such as audio files); <em>passive</em> screens only log or notify.</li><li><strong>File Classification Infrastructure</strong>: tag files by location or content.</li><li><strong>File management tasks</strong>: act on classified files, for example expire or encrypt them, or run a command.</li><li><strong>Storage reports</strong>: scheduled or on-demand usage reports, including users who tried to save blocked files.</li></ul>",
        "FSRM works on <strong>NTFS volumes only</strong>; ReFS is not supported. With Azure File Sync cloud tiering, put FSRM quotas on folders rather than on the volume root.",
        "<h4>DFS Namespaces</h4>",
        "A namespace presents shares from many servers under one path.",
        "<ul class=\"topic-bullets\"><li>A <strong>domain-based</strong> namespace (<code>\\\\contoso.com\\Public</code>) stores its data in AD DS and gets availability from multiple namespace servers.</li><li>A <strong>stand-alone</strong> namespace (<code>\\\\FS1\\Public</code>) uses a failover cluster for availability.</li><li>Use <strong>Windows Server 2008 mode</strong> for domain-based namespaces: it scales past about 5,000 folders and is required for <strong>access-based enumeration</strong>.</li><li>Clients get a <strong>referral</strong> (an ordered list of folder targets). You can set target priority, disable a target for maintenance and enable client failback.</li></ul>",
        "<figure class=\"topic-fig\"><img src=\"quiz_images/learn/dfs-namespaces.png\" alt=\"Diagram of a DFS namespace: a namespace server hosts the namespace root \\\\Contoso\\Public, whose folders Software, Tools and Training Guides point to folder targets on servers in London and New York.\" loading=\"lazy\" style=\"display:block;max-width:100%;max-height:560px;width:auto;height:auto;margin:0 auto;border-radius:4px;background:#fff\"><figcaption>A DFS namespace root with folders that refer clients to folder targets on several servers.<br>Image source: <a href=\"https://learn.microsoft.com/windows-server/storage/dfs-namespaces/dfs-overview\" target=\"_blank\" rel=\"noopener noreferrer\">DFS Namespaces overview</a> (Microsoft Learn)</figcaption></figure>",
        "<h4>DFS Replication</h4>",
        "DFS-R is a multi-master replication engine that sends only changed blocks with <strong>remote differential compression</strong>. Organise it as replication groups and replicated folders; use read-only members for branch copies. Don't restore a DFS-R server from VM snapshots (except for SYSVOL handling) and back it up from inside the guest. DFS-R uses RPC (endpoint mapper port 135 plus a dynamic port unless you set a static one)."
      ],
      "keypoint": "FSRM = quotas, file screens, classification, file management tasks and reports, NTFS only. Domain-based DFS namespaces in Windows Server 2008 mode support ABE.",
      "learnLinks": [
        {
          "title": "File Server Resource Manager (FSRM) overview",
          "url": "https://learn.microsoft.com/windows-server/storage/fsrm/fsrm-overview"
        },
        {
          "title": "Choose a namespace type",
          "url": "https://learn.microsoft.com/windows-server/storage/dfs-namespaces/choose-a-namespace-type"
        },
        {
          "title": "DFS Replication overview",
          "url": "https://learn.microsoft.com/windows-server/storage/dfs-replication/dfs-replication-overview"
        }
      ]
    },
    {
      "title": "Disks, file systems, Storage Spaces and Storage Spaces Direct",
      "paragraphs": [
        "<h4>Disks and volumes</h4>",
        "New disks default to <strong>GPT</strong>, which supports volumes larger than 2 TB and more than four partitions. <strong>MBR</strong> is limited to 2 TB. A disk can change partition style only when it has no partitions (<code>Clear-Disk</code>, then <code>Initialize-Disk -PartitionStyle GPT</code>).",
        "<h4>NTFS or ReFS?</h4>",
        "<table><tr><th></th><th>NTFS</th><th>ReFS</th></tr><tr><td>Max volume / file size</td><td>256 TB</td><td>35 PB</td></tr><tr><td>Only on this file system</td><td>Disk quotas, bootable (ReFS boot exists only as a preview in Windows Server Insider builds), shrink, ODX, transactions, removable media</td><td>Block cloning, sparse VDL, mirror-accelerated parity (on S2D), integrity streams</td></tr><tr><td>Typical use</td><td>General purpose, boot volume, FSRM, Azure File Sync</td><td>Storage Spaces Direct and Hyper-V volumes (fast VHDX operations), backup targets</td></tr></table>",
        "Both support BitLocker, Data Deduplication (ReFS from Windows Server 2019) and failover clustering. Remember the traps: FSRM and Azure File Sync server endpoints need NTFS.",
        "<h4>Storage Spaces (single server)</h4>",
        "Pool physical disks (<code>New-StoragePool</code>), then create virtual disks (<code>New-VirtualDisk</code>) with a layout and provisioning type:",
        "<ul><li><strong>Simple</strong>: striping, no resiliency, 1 disk minimum.</li><li><strong>Mirror</strong>: two-way (2 disks minimum) or three-way (5 disks minimum).</li><li><strong>Parity</strong>: 3 disks minimum, best for sequential archive or backup data.</li><li><strong>Thin</strong> provisioning allocates on demand (monitor the pool); <strong>fixed</strong> allocates the full size at once.</li></ul>",
        "<h4>Storage Spaces Direct (S2D)</h4>",
        "S2D pools the local drives of clustered servers over the network (SMB 3, ideally RDMA). Resiliency depends on the number of servers (fault domains):",
        "<ul class=\"topic-bullets\"><li><strong>Two-way mirror</strong> needs 2 (50% efficiency).</li><li><strong>Three-way mirror</strong> needs 3 (33.3%).</li><li><strong>Dual parity</strong> and <strong>mirror-accelerated parity</strong> need 4.</li><li>A two-server cluster can use <strong>nested resiliency</strong> (nested two-way mirror at 25% efficiency, or nested mirror-accelerated parity) to survive two failures at once. Microsoft recommends it for production two-node clusters.</li></ul>",
        "Two-way volumes can't be converted in place to three-way; create a new volume and move the data.",
        "<figure class=\"topic-fig\"><img src=\"quiz_images/learn/s2d-hyperconverged.png\" alt=\"Diagram of a hyperconverged Storage Spaces Direct cluster: Hyper-V VMs run on three servers whose local drives are pooled by Storage Spaces Direct.\" loading=\"lazy\" style=\"display:block;max-width:100%;max-height:560px;width:auto;height:auto;margin:0 auto;border-radius:4px;background:#fff\"><figcaption>Hyperconverged S2D: the same cluster runs Hyper-V VMs and pools the servers' local drives.<br>Image source: <a href=\"https://learn.microsoft.com/windows-server/storage/storage-spaces/storage-spaces-direct-overview\" target=\"_blank\" rel=\"noopener noreferrer\">Storage Spaces Direct overview</a> (Microsoft Learn)</figcaption></figure>"
      ],
      "keypoint": "GPT beyond 2 TB. ReFS for S2D and Hyper-V, NTFS for FSRM, quotas and Azure File Sync. S2D: 2 servers two-way or nested, 3 servers three-way, 4 for parity.",
      "code": "New-StoragePool -FriendlyName 'Pool1' -StorageSubsystemFriendlyName 'Windows Storage*' -PhysicalDisks (Get-PhysicalDisk -CanPool $true)\nNew-VirtualDisk -StoragePoolFriendlyName 'Pool1' -FriendlyName 'Data' -ResiliencySettingName Mirror -ProvisioningType Thin -Size 2TB\nGet-VirtualDisk -FriendlyName 'Data' | Get-Disk | Initialize-Disk -PartitionStyle GPT -PassThru | New-Partition -AssignDriveLetter -UseMaximumSize | Format-Volume -FileSystem ReFS",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Builds a storage pool from every disk that is eligible for pooling."
        },
        {
          "line": 2,
          "text": "Creates a thin-provisioned two-way mirror space of 2 TB from that pool."
        },
        {
          "line": 3,
          "text": "Initializes the new space as GPT, creates one partition and formats it with ReFS."
        }
      ],
      "learnLinks": [
        {
          "title": "Deploy Storage Spaces on a stand-alone server",
          "url": "https://learn.microsoft.com/windows-server/storage/storage-spaces/deploy-standalone-storage-spaces"
        },
        {
          "title": "Fault tolerance and storage efficiency",
          "url": "https://learn.microsoft.com/windows-server/storage/storage-spaces/fault-tolerance"
        },
        {
          "title": "Resilient File System (ReFS) overview",
          "url": "https://learn.microsoft.com/windows-server/storage/refs/refs-overview"
        }
      ]
    },
    {
      "title": "Storage Replica, Data Deduplication, SMB Direct, Storage QoS and iSCSI",
      "paragraphs": [
        "<h4>Storage Replica</h4>",
        "Block-level volume replication for <strong>server-to-server</strong>, <strong>cluster-to-cluster</strong> and <strong>stretch cluster</strong> designs.",
        "<ul class=\"topic-bullets\"><li><strong>Synchronous</strong> mode writes to both sites before acknowledging (zero data loss; aim for 5 ms round trip or less).</li><li><strong>Asynchronous</strong> mode acknowledges locally first (longer distances, possible data loss).</li><li>Each side needs a data volume and a separate <strong>log volume</strong> (GPT, matching sector sizes, fast flash storage; default log size 8 GB).</li><li>Datacenter edition has no volume limits; <strong>Standard</strong> edition replicates a <strong>single volume up to 2 TB</strong>.</li><li>Validate with <code>Test-SRTopology</code>, and create with <code>New-SRPartnership</code> or Windows Admin Center.</li><li>Destination volumes are dismounted while they replicate.</li><li>Windows Server 2025 adds replication compression.</li></ul>",
        "<figure class=\"topic-fig\"><img src=\"quiz_images/learn/storage-replica-sync.png\" alt=\"Diagram of synchronous Storage Replica between two server clusters, with numbered steps for the application write, the log writes on both sides and the acknowledgements.\" loading=\"lazy\" style=\"display:block;max-width:100%;max-height:560px;width:auto;height:auto;margin:0 auto;border-radius:4px;background:#fff\"><figcaption>Synchronous replication: the write goes to the source log and the destination log, and the application gets its acknowledgement only after both succeed; data volumes are updated afterward.<br>Image source: <a href=\"https://learn.microsoft.com/windows-server/storage/storage-replica/storage-replica-overview\" target=\"_blank\" rel=\"noopener noreferrer\">Storage Replica overview</a> (Microsoft Learn)</figcaption></figure>",
        "<h4>Data Deduplication</h4>",
        "Post-process optimization that stores duplicate chunks once. Pick a usage type: <strong>Default</strong> (general file servers; minimum file age 3 days), <strong>Hyper-V</strong> (VDI; optimizes open and partial files) or <strong>Backup</strong> (virtualized backup apps such as DPM; minimum file age 0). Jobs include optimization, garbage collection and scrubbing. With Storage Replica, don't run deduplication on the destination copy.",
        "<h4>SMB Direct and Storage QoS</h4>",
        "<strong>SMB Direct</strong> is SMB 3 over RDMA network adapters (iWARP, RoCE or InfiniBand): high throughput, low latency, low CPU. It is on by default and relies on <strong>SMB Multichannel</strong> to detect RDMA; disabling Multichannel disables SMB Direct. Check adapters with <code>Get-SmbClientNetworkInterface</code> / <code>Get-SmbServerNetworkInterface</code> (RDMA Capable column). Since Windows Server 2022 SMB Direct supports encryption.",
        "<strong>Storage QoS</strong> sets minimum and maximum <em>normalized</em> IOPS (8 KB by default) for VHDX files on a Scale-Out File Server or S2D cluster. An <strong>Aggregated</strong> policy shares one allowance among all disks assigned to it; a <strong>Dedicated</strong> policy gives each VHDX its own minimum and maximum. The policy type cannot be changed after creation.",
        "<h4>iSCSI</h4>",
        "The <strong>iSCSI Target Server</strong> role service turns a Windows Server into block storage over Ethernet (TCP 3260 by default).",
        "<ul class=\"topic-bullets\"><li>Create iSCSI virtual disks (VHDX) and a target that lists allowed initiators by IQN, optionally with CHAP.</li><li>Servers connect with the built-in <strong>iSCSI Initiator</strong>.</li><li>For path redundancy, install <strong>Multipath I/O</strong>, add support for iSCSI devices and connect through more than one initiator/target IP pair (or use MCS).</li></ul>"
      ],
      "keypoint": "Storage Replica Standard = 1 volume up to 2 TB. Dedup usage types: Default, Hyper-V, Backup. Storage QoS: Aggregated shares, Dedicated is per VHDX.",
      "code": "Test-SRTopology -SourceComputerName 'SR-SRV05' -SourceVolumeName 'F:' -SourceLogVolumeName 'G:' -DestinationComputerName 'SR-SRV06' -DestinationVolumeName 'F:' -DestinationLogVolumeName 'G:' -DurationInMinutes 30 -ResultPath 'C:\\Temp'\nNew-SRPartnership -SourceComputerName 'SR-SRV05' -SourceRGName 'rg01' -SourceVolumeName 'F:' -SourceLogVolumeName 'G:' -DestinationComputerName 'SR-SRV06' -DestinationRGName 'rg02' -DestinationVolumeName 'F:' -DestinationLogVolumeName 'G:'\nEnable-DedupVolume -Volume 'E:' -UsageType Default",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Runs a 30-minute test of the proposed replication and writes an HTML report with requirement checks and a log size recommendation."
        },
        {
          "line": 2,
          "text": "Creates the replication partnership from the source data and log volumes to the destination."
        },
        {
          "line": 3,
          "text": "Turns on Data Deduplication for a general-purpose file server volume."
        }
      ],
      "learnLinks": [
        {
          "title": "Storage Replica overview",
          "url": "https://learn.microsoft.com/windows-server/storage/storage-replica/storage-replica-overview"
        },
        {
          "title": "Understanding Data Deduplication",
          "url": "https://learn.microsoft.com/windows-server/storage/data-deduplication/understand"
        },
        {
          "title": "Storage Quality of Service",
          "url": "https://learn.microsoft.com/windows-server/storage/storage-qos/storage-qos-overview"
        }
      ]
    },
    {
      "title": "BitLocker: manage and recover encrypted volumes",
      "paragraphs": [
        "<strong>BitLocker</strong> encrypts operating system, fixed data and removable volumes (NTFS or ReFS). On servers the OS volume usually unlocks with the <strong>TPM</strong>; data volumes can auto-unlock. Install the BitLocker feature on Windows Server first.",
        "<h4>Recovery options</h4>",
        "<table><tr><th>Option</th><th>What it is</th></tr><tr><td>Recovery password</td><td>A 48-digit numerical password; can be backed up to AD DS or Microsoft Entra ID.</td></tr><tr><td>Recovery key</td><td>A <code>.bek</code> file on removable media.</td></tr><tr><td>Key package</td><td>Used with <code>repair-bde</code> to rebuild a badly damaged volume; can be stored in AD DS (not in Entra ID).</td></tr><tr><td>Data Recovery Agent</td><td>A certificate-based protector that can unlock any drive configured with its public key.</td></tr></table>",
        "Recovery information is <strong>not</strong> backed up to AD DS by default. To back it up:",
        "<ul class=\"topic-bullets\"><li>Configure the Group Policy setting that chooses how drives can be recovered (and optionally require the backup before BitLocker turns on).</li><li>Or back up existing protectors with <code>manage-bde -protectors -adbackup</code> or <code>Backup-BitLockerKeyProtector</code>.</li></ul>",
        "Helpdesk staff find the password with the BitLocker Recovery Password Viewer, using the first 8 characters of the password ID.",
        "<h4>Recovering</h4>",
        "<ul><li>Locked data drive, or a drive moved to another server: <code>Unlock-BitLocker -MountPoint D: -RecoveryPassword ...</code> or <code>manage-bde -unlock D: -RecoveryPassword ...</code>.</li><li>Corrupted drive: <code>repair-bde</code> with the recovery password or key, plus the key package if the BitLocker metadata is damaged.</li><li>Before firmware or boot changes, <code>Suspend-BitLocker</code> to avoid a recovery prompt; protection resumes after the set number of reboots.</li><li>After a recovery password was used, rotate it (delete and add a new RecoveryPassword protector, then back it up).</li></ul>"
      ],
      "keypoint": "Back up the 48-digit recovery password (and key package) to AD DS before you need it; unlock with manage-bde -unlock or Unlock-BitLocker, repair with repair-bde.",
      "code": "manage-bde -protectors -get D: -Type RecoveryPassword\nmanage-bde -protectors -adbackup D: -id '{GUID-of-protector}'\nUnlock-BitLocker -MountPoint 'D:' -RecoveryPassword '111111-222222-333333-444444-555555-666666-777777-888888'",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Lists the recovery password protector on D: and shows its ID."
        },
        {
          "line": 2,
          "text": "Backs up that recovery password to the computer object in AD DS."
        },
        {
          "line": 3,
          "text": "Unlocks the volume with the 48-digit recovery password (sample value)."
        }
      ],
      "learnLinks": [
        {
          "title": "BitLocker recovery overview",
          "url": "https://learn.microsoft.com/windows/security/operating-system-security/data-protection/bitlocker/recovery-overview"
        },
        {
          "title": "BitLocker operations guide",
          "url": "https://learn.microsoft.com/windows/security/operating-system-security/data-protection/bitlocker/operations-guide"
        },
        {
          "title": "repair-bde",
          "url": "https://learn.microsoft.com/windows-server/administration/windows-commands/repair-bde"
        }
      ]
    }
  ],
  "knowledgeChecks": [
    [
      {
        "q": "Which TCP port must be reachable from a Windows client to mount an SMB Azure file share over its public endpoint?",
        "opts": [
          [
            "A",
            "443"
          ],
          [
            "B",
            "3389"
          ],
          [
            "C",
            "445"
          ],
          [
            "D",
            "5985"
          ]
        ],
        "ans": "C",
        "explain": "SMB uses TCP 445. If it is blocked, use a VPN or ExpressRoute connection to reach the share."
      },
      {
        "q": "Computer accounts from on-premises AD DS need access to an Azure file share. They cannot be synced to Microsoft Entra ID. What should you configure?",
        "opts": [
          [
            "A",
            "A default share-level permission for all authenticated identities"
          ],
          [
            "B",
            "An RBAC role assignment on each computer account"
          ],
          [
            "C",
            "Anonymous access on the storage account"
          ],
          [
            "D",
            "A shared access signature for each computer"
          ]
        ],
        "ans": "A",
        "explain": "RBAC needs Entra identities. A default share-level permission applies to every identity that authenticates against the associated AD DS."
      }
    ],
    [
      {
        "q": "Three server endpoints on one volume have volume free space policies of 15%, 20% and 30%. Which policy is effective?",
        "opts": [
          [
            "A",
            "15%"
          ],
          [
            "B",
            "20%"
          ],
          [
            "C",
            "The average, about 22%"
          ],
          [
            "D",
            "30%"
          ]
        ],
        "ans": "D",
        "explain": "The largest free space percentage on a volume becomes the effective policy for every endpoint on it."
      },
      {
        "q": "How often does the scheduled change detection job scan an Azure file share that is a cloud endpoint?",
        "opts": [
          [
            "A",
            "Every 15 minutes"
          ],
          [
            "B",
            "Every 24 hours"
          ],
          [
            "C",
            "Every hour"
          ],
          [
            "D",
            "Only when the agent restarts"
          ]
        ],
        "ans": "B",
        "explain": "Change detection runs every 24 hours; use Invoke-AzStorageSyncChangeDetection to start it sooner."
      }
    ],
    [
      {
        "q": "During a DFS-R to Azure File Sync migration, when should cloud tiering be enabled?",
        "opts": [
          [
            "A",
            "After DFS-R is retired and sync has finished on all endpoints"
          ],
          [
            "B",
            "On the first server endpoint, before the initial upload"
          ],
          [
            "C",
            "On every server before DFS-R is disabled"
          ],
          [
            "D",
            "Never; tiering is incompatible with migrated data"
          ]
        ],
        "ans": "A",
        "explain": "All endpoints are created without tiering; tiering is enabled only after DFS-R is retired."
      },
      {
        "q": "Which tool migrates a Windows Server 2012 R2 file server to a new Windows Server and lets the new server take over the old server name?",
        "opts": [
          [
            "A",
            "AzCopy"
          ],
          [
            "B",
            "Azure Storage Mover"
          ],
          [
            "C",
            "Storage Replica"
          ],
          [
            "D",
            "Storage Migration Service"
          ]
        ],
        "ans": "D",
        "explain": "Storage Migration Service inventories, transfers and optionally cuts over the identity of the source server."
      }
    ],
    [
      {
        "q": "Which port must be open inbound on the edge file server for SMB over QUIC with default settings?",
        "opts": [
          [
            "A",
            "TCP 445"
          ],
          [
            "B",
            "UDP 443"
          ],
          [
            "C",
            "TCP 5445"
          ],
          [
            "D",
            "UDP 137"
          ]
        ],
        "ans": "B",
        "explain": "SMB over QUIC uses a TLS 1.3 tunnel on UDP 443. TCP 445 should not be exposed."
      },
      {
        "q": "A user has Full Control in the share permissions and Read in NTFS permissions. What is the effective access over the network?",
        "opts": [
          [
            "A",
            "Full Control"
          ],
          [
            "B",
            "Change"
          ],
          [
            "C",
            "Read"
          ],
          [
            "D",
            "No access"
          ]
        ],
        "ans": "C",
        "explain": "Over the network, the more restrictive of the share and NTFS permissions applies."
      }
    ],
    [
      {
        "q": "Which FSRM feature prevents users from saving video files to a home folder share?",
        "opts": [
          [
            "A",
            "A soft quota"
          ],
          [
            "B",
            "A passive file screen"
          ],
          [
            "C",
            "A storage report"
          ],
          [
            "D",
            "An active file screen"
          ]
        ],
        "ans": "D",
        "explain": "Active file screens block the screened file groups; passive screens only log and notify."
      },
      {
        "q": "What must be true to enable access-based enumeration on a domain-based DFS namespace?",
        "opts": [
          [
            "A",
            "The namespace uses Windows Server 2008 mode"
          ],
          [
            "B",
            "The namespace is stand-alone"
          ],
          [
            "C",
            "DFS Replication is configured"
          ],
          [
            "D",
            "Client failback is enabled"
          ]
        ],
        "ans": "A",
        "explain": "ABE needs Windows Server 2008 or later namespace servers and, for domain-based namespaces, Windows Server 2008 mode."
      }
    ],
    [
      {
        "q": "A new 6 TB data disk must be used as a single volume. Which partition style should you use?",
        "opts": [
          [
            "A",
            "MBR"
          ],
          [
            "B",
            "Dynamic MBR"
          ],
          [
            "C",
            "GPT"
          ],
          [
            "D",
            "Any; Windows converts it automatically"
          ]
        ],
        "ans": "C",
        "explain": "MBR stops at 2 TB; GPT supports volumes larger than 2 TB."
      },
      {
        "q": "What is the minimum number of servers for a three-way mirror volume in Storage Spaces Direct?",
        "opts": [
          [
            "A",
            "Two"
          ],
          [
            "B",
            "Three"
          ],
          [
            "C",
            "Four"
          ],
          [
            "D",
            "Five"
          ]
        ],
        "ans": "B",
        "explain": "Three-way mirror needs three fault domains (servers). Dual parity needs four."
      }
    ],
    [
      {
        "q": "Which Storage QoS policy type gives every VHDX it is applied to its own minimum and maximum IOPS?",
        "opts": [
          [
            "A",
            "Aggregated"
          ],
          [
            "B",
            "Dedicated"
          ],
          [
            "C",
            "SingleInstance"
          ],
          [
            "D",
            "Normalized"
          ]
        ],
        "ans": "B",
        "explain": "Dedicated (formerly MultiInstance) applies limits per VHDX. Aggregated shares one allowance among all assigned disks."
      },
      {
        "q": "Which Data Deduplication usage type suits a Hyper-V host that runs VDI virtual desktops?",
        "opts": [
          [
            "A",
            "Default"
          ],
          [
            "B",
            "Backup"
          ],
          [
            "C",
            "General purpose"
          ],
          [
            "D",
            "Hyper-V"
          ]
        ],
        "ans": "D",
        "explain": "The Hyper-V usage type is tuned for VDI and optimizes in-use and partial files."
      }
    ],
    [
      {
        "q": "How many digits does a BitLocker recovery password have?",
        "opts": [
          [
            "A",
            "48"
          ],
          [
            "B",
            "32"
          ],
          [
            "C",
            "24"
          ],
          [
            "D",
            "64"
          ]
        ],
        "ans": "A",
        "explain": "The recovery password is a 48-digit number, entered in eight groups of six."
      },
      {
        "q": "A BitLocker data volume is corrupted and its metadata is damaged. Besides the recovery password, what do you need to run repair-bde?",
        "opts": [
          [
            "A",
            "The TPM owner password"
          ],
          [
            "B",
            "The Data Recovery Agent CSR"
          ],
          [
            "C",
            "The BitLocker key package"
          ],
          [
            "D",
            "The startup PIN"
          ]
        ],
        "ans": "C",
        "explain": "When the metadata is corrupt, repair-bde needs the key package along with the recovery password or key."
      }
    ]
  ],
  "numbers": [
    {
      "concept": "SMB to Azure Files",
      "value": "TCP 445",
      "meaning": "Clients mount SMB Azure file shares over TCP port 445.",
      "exam": "Port 445 blocked by an ISP or firewall: use VPN or ExpressRoute, or Azure File Sync on a local server.",
      "source": "https://learn.microsoft.com/azure/storage/files/storage-how-to-use-files-windows"
    },
    {
      "concept": "SMB over QUIC port",
      "value": "UDP 443",
      "meaning": "SMB over QUIC uses a TLS 1.3 encrypted QUIC tunnel on UDP 443 inbound by default.",
      "exam": "Open UDP 443, keep TCP 445 closed to the internet.",
      "caveat": "Windows Server 2025 can use an alternative port if the server listens on it.",
      "source": "https://learn.microsoft.com/windows-server/storage/file-server/smb-over-quic"
    },
    {
      "concept": "Azure File Sync change detection",
      "value": "Every 24 hours",
      "meaning": "Changes made directly in the Azure file share are found by a scheduled job that runs once a day.",
      "exam": "Need them now? Run Invoke-AzStorageSyncChangeDetection.",
      "source": "https://learn.microsoft.com/azure/storage/file-sync/file-sync-deployment-guide"
    },
    {
      "concept": "Cloud tiering volume free space",
      "value": "20% starting point",
      "meaning": "Microsoft suggests 20% volume free space for most volumes, with the date policy off.",
      "exam": "Several endpoints on one volume: the highest percentage wins.",
      "caveat": "During some migrations a temporary 99% is used to tier aggressively.",
      "source": "https://learn.microsoft.com/azure/storage/file-sync/file-sync-choose-cloud-tiering-policies"
    },
    {
      "concept": "Share-level permission propagation",
      "value": "About 30 minutes",
      "meaning": "Azure RBAC share-level permission changes usually take effect within 30 minutes.",
      "exam": "A user still gets access denied right after assignment: wait for propagation.",
      "source": "https://learn.microsoft.com/azure/storage/files/storage-files-identity-assign-share-level-permissions"
    },
    {
      "concept": "Storage Replica on Standard edition",
      "value": "1 volume, up to 2 TB",
      "meaning": "Standard edition (Windows Server 2019 and later) replicates a single volume of up to 2 TB.",
      "exam": "More volumes or larger ones need Datacenter edition.",
      "source": "https://learn.microsoft.com/windows-server/storage/storage-replica/storage-replica-overview"
    },
    {
      "concept": "Synchronous Storage Replica latency",
      "value": "5 ms round trip or less",
      "meaning": "Synchronous replication needs enough bandwidth and an average round trip of about 5 ms.",
      "exam": "Higher latency across sites: choose asynchronous replication.",
      "source": "https://learn.microsoft.com/windows-server/storage/storage-replica/storage-replica-overview"
    },
    {
      "concept": "MBR size limit",
      "value": "2 TB",
      "meaning": "MBR disks address up to 2 TB; GPT supports larger volumes.",
      "exam": "Disk bigger than 2 TB shows unallocated space it cannot use: convert to GPT (after removing partitions).",
      "source": "https://learn.microsoft.com/windows-server/storage/disk-management/initialize-new-disks"
    },
    {
      "concept": "Three-way mirror (S2D)",
      "value": "3 servers, 33.3% efficiency",
      "meaning": "Three-way mirror tolerates two failures and needs three fault domains.",
      "exam": "Two servers: two-way mirror or nested resiliency. Four servers: dual parity possible.",
      "source": "https://learn.microsoft.com/windows-server/storage/storage-spaces/fault-tolerance"
    },
    {
      "concept": "Storage QoS IOPS normalization",
      "value": "8 KB",
      "meaning": "Any IO of 8 KB or less counts as one normalized IO; larger IOs count as several.",
      "exam": "A 256 KB request counts as 32 normalized IOPS.",
      "source": "https://learn.microsoft.com/windows-server/storage/storage-qos/storage-qos-overview"
    },
    {
      "concept": "BitLocker recovery password",
      "value": "48 digits",
      "meaning": "The numerical recovery password used to unlock a volume in recovery mode.",
      "exam": "Back it up to AD DS or Entra ID by policy; it is not backed up by default.",
      "source": "https://learn.microsoft.com/windows/security/operating-system-security/data-protection/bitlocker/recovery-overview"
    }
  ],
  "numbersConfused": [
    {
      "a": "TCP 445 — SMB (Azure Files, classic shares)",
      "b": "UDP 443 — SMB over QUIC",
      "tip": "Classic SMB runs over TCP 445; SMB over QUIC wraps SMB in TLS 1.3 over UDP 443 for internet-facing edge file servers."
    }
  ],
  "learnLabs": [
    {
      "title": "Implement a hybrid file server infrastructure (Azure Files and Azure File Sync)",
      "url": "https://learn.microsoft.com/training/modules/implement-hybrid-file-server-infrastructure/"
    },
    {
      "title": "Implement Storage Spaces and Storage Spaces Direct",
      "url": "https://learn.microsoft.com/training/modules/implement-storage-spaces-storage-spaces-direct/"
    },
    {
      "title": "Learning path: Manage storage and file services",
      "url": "https://learn.microsoft.com/training/paths/manage-storage-file-services/"
    }
  ],
  "scenarios": [
    [
      "A branch file server has a 1 TB volume but the team stores 3 TB of drawings. Recent files must open quickly; old ones can be slower. What should you deploy?",
      "Azure File Sync with cloud tiering. The full 3 TB lives in the Azure file share, the server keeps the namespace and the hot files, and cold files are recalled when opened."
    ],
    [
      "An automated process copies reports straight into an Azure file share every morning. Users at the office server endpoint see them only the next day. Why, and how do you fix it?",
      "Cloud-side changes are found by the change detection job, which runs every 24 hours. Have the process run Invoke-AzStorageSyncChangeDetection (scoped to the folder) after it copies the files."
    ],
    [
      "Sales staff must reach an internal file share from hotels without a VPN. Security forbids exposing TCP 445. What should you configure?",
      "SMB over QUIC on a Windows Server 2025 edge file server with a CA-issued certificate mapped to its name, UDP 443 open inbound, and optionally client access control with client certificates."
    ],
    [
      "A two-node Storage Spaces Direct cluster at a store must keep running even if one node is down for patching and a drive fails in the other node. Which resiliency should the volumes use?",
      "Nested resiliency (nested two-way mirror or nested mirror-accelerated parity), which survives two simultaneous failures in a two-server cluster."
    ],
    [
      "A domain-joined server will not boot past the BitLocker recovery screen after a motherboard replacement. Where does the helpdesk find the key?",
      "In the computer object in AD DS (BitLocker Recovery Password Viewer), searched by the first 8 characters of the password ID shown on the screen, provided recovery passwords were backed up by policy."
    ]
  ],
  "labs": [
    {
      "type": "click-match",
      "id": "ch5-lab-storage-tech",
      "title": "🎯 Match the requirement to the storage technology",
      "instructions": "Click a requirement, then click the technology that meets it.",
      "categories": [
        "Azure File Sync",
        "Storage Replica",
        "Data Deduplication",
        "Storage QoS",
        "FSRM"
      ],
      "items": [
        {
          "text": "Keep hot files on a branch server and cold files in Azure",
          "category": "Azure File Sync"
        },
        {
          "text": "Replicate a volume block by block to a second site",
          "category": "Storage Replica"
        },
        {
          "text": "Store repeated chunks of VDI disks only once",
          "category": "Data Deduplication"
        },
        {
          "text": "Guarantee minimum IOPS to a VHDX on a Scale-Out File Server",
          "category": "Storage QoS"
        },
        {
          "text": "Block MP3 files in user home folders",
          "category": "FSRM"
        },
        {
          "text": "Limit each home folder to 2 GB with a hard limit",
          "category": "FSRM"
        },
        {
          "text": "Replace DFS Replication between offices",
          "category": "Azure File Sync"
        }
      ]
    },
    {
      "type": "click-order",
      "id": "ch5-lab-dfsr-to-afs",
      "title": "🧠 Order the DFS-R to Azure File Sync migration",
      "instructions": "Put the documented migration steps in the right order.",
      "items": [
        "Create a sync group for the DFS-R topology",
        "Register the server with the full data set and add its server endpoint (no tiering)",
        "Wait for all data to sync to the Azure file share",
        "Install and register the agent on the other DFS-R members",
        "Disable DFS Replication",
        "Create server endpoints on the other servers (no tiering)",
        "Enable cloud tiering where needed"
      ],
      "answer": [
        "Create a sync group for the DFS-R topology",
        "Register the server with the full data set and add its server endpoint (no tiering)",
        "Wait for all data to sync to the Azure file share",
        "Install and register the agent on the other DFS-R members",
        "Disable DFS Replication",
        "Create server endpoints on the other servers (no tiering)",
        "Enable cloud tiering where needed"
      ]
    },
    {
      "type": "fill-blank",
      "id": "ch5-lab-storage-terms",
      "title": "✏️ Storage terms fill-in",
      "instructions": "Type the missing term.",
      "questions": [
        {
          "prompt": "In Azure File Sync, the Azure file share in a sync group is called the _____ endpoint.",
          "answer": "cloud"
        },
        {
          "prompt": "SMB over QUIC listens on UDP port _____ by default.",
          "answer": "443"
        },
        {
          "prompt": "FSRM supports volumes formatted with the _____ file system only.",
          "answer": "NTFS"
        },
        {
          "prompt": "A Storage QoS policy of type _____ shares one IOPS allowance among all assigned VHDX files.",
          "answer": "Aggregated"
        },
        {
          "prompt": "The PowerShell cmdlet that validates Storage Replica requirements is _____.",
          "answer": "Test-SRTopology"
        }
      ]
    }
  ],
  "flashcards": [
    {
      "term": "Sync group",
      "def": "The Azure File Sync topology unit: one cloud endpoint (Azure file share) plus one or more server endpoints.",
      "notes": "The storage account must be in the same region as the Storage Sync Service.",
      "learnModule": {
        "title": "Implement a hybrid file server infrastructure",
        "url": "https://learn.microsoft.com/training/modules/implement-hybrid-file-server-infrastructure/"
      }
    },
    {
      "term": "Cloud tiering",
      "def": "Azure File Sync feature that keeps the namespace and hot files on the server and leaves cold file content only in Azure.",
      "notes": "Policies: volume free space (highest wins per volume) and optional date policy. Not on the system volume."
    },
    {
      "term": "Default share-level permission",
      "def": "An Azure Files setting that grants one RBAC-equivalent role to every authenticated identity on all shares in the storage account.",
      "notes": "Starts as None. Use it for identities that cannot sync to Microsoft Entra ID, such as computer accounts."
    },
    {
      "term": "Storage File Data SMB Admin",
      "def": "Azure RBAC role that grants share access plus take-ownership rights so admins can set ACLs without the storage account key."
    },
    {
      "term": "SMB over QUIC",
      "def": "SMB carried in a TLS 1.3 QUIC tunnel on UDP 443, for secure access to edge file servers without a VPN.",
      "notes": "Needs a server certificate; Windows Server 2025 adds client access control with client certificates.",
      "learnModule": {
        "title": "Manage Windows Server file servers",
        "url": "https://learn.microsoft.com/training/modules/manage-windows-server-file-servers/"
      }
    },
    {
      "term": "File screen",
      "def": "FSRM rule that blocks (active) or only reports (passive) saving of chosen file types in a folder."
    },
    {
      "term": "Windows Server 2008 mode",
      "def": "Domain-based DFS namespace mode that scales beyond about 5,000 folders and supports access-based enumeration."
    },
    {
      "term": "Nested resiliency",
      "def": "Storage Spaces Direct option for exactly two servers that survives two simultaneous hardware failures.",
      "notes": "Nested two-way mirror is 25% efficient; nested mirror-accelerated parity is about 35-40%."
    },
    {
      "term": "Storage Replica log volume",
      "def": "The separate, fast volume on each side that records writes before they are replicated.",
      "notes": "GPT, same sector size on both sides, never used for other workloads; default log size 8 GB."
    },
    {
      "term": "SMB Direct",
      "def": "SMB 3 over RDMA adapters (iWARP, RoCE, InfiniBand) for high throughput with low CPU use.",
      "notes": "Detected through SMB Multichannel; disabling Multichannel also disables SMB Direct."
    },
    {
      "term": "Dedicated Storage QoS policy",
      "def": "A policy whose minimum and maximum IOPS apply to each VHDX separately."
    },
    {
      "term": "BitLocker key package",
      "def": "Data used with repair-bde and the recovery password or key to rebuild a damaged BitLocker volume.",
      "notes": "Can be saved in AD DS, not in Microsoft Entra ID."
    }
  ],
  "quiz": [
    {
      "q": "Which component must you install on a Windows Server before it can join an Azure File Sync sync group?",
      "opts": [
        "The Azure File Sync agent",
        "The Azure Monitor Agent",
        "The Azure Connected Machine agent",
        "The Storage Migration Service proxy"
      ],
      "ans": 0,
      "topicIdx": 1,
      "exp": "The Azure File Sync agent is installed and the server is registered with the Storage Sync Service before you add a server endpoint."
    },
    {
      "q": "Which Azure RBAC role lets a user read, write and delete files in an Azure file share over SMB but not change NTFS permissions?",
      "opts": [
        "Storage File Data SMB Share Reader",
        "Storage File Data SMB Share Contributor",
        "Storage File Data SMB Share Elevated Contributor",
        "Storage Account Contributor"
      ],
      "ans": 1,
      "topicIdx": 0,
      "exp": "Share Contributor allows read, write and delete. Elevated Contributor also allows changing ACLs."
    },
    {
      "q": "Which Windows Server feature should you use to limit each user home folder to 500 MB and warn at 450 MB?",
      "opts": [
        "Storage QoS",
        "Disk quotas in Storage Spaces",
        "An FSRM quota with a notification threshold",
        "DFS Replication staging quota"
      ],
      "ans": 2,
      "topicIdx": 4,
      "exp": "FSRM folder quotas support hard or soft limits plus notification thresholds, and auto-apply quotas cover new home folders."
    },
    {
      "q": "Which file system is required for an Azure File Sync server endpoint?",
      "opts": [
        "ReFS",
        "FAT32",
        "exFAT",
        "NTFS"
      ],
      "ans": 3,
      "topicIdx": 1,
      "exp": "Server endpoints can be created only on NTFS volumes."
    },
    {
      "q": "Which statement about SMB signing on Windows Server 2025 is correct?",
      "opts": [
        "Signing is required by default for all outbound SMB connections",
        "Signing is required only for SYSVOL and NETLOGON",
        "Signing is disabled by default and replaced by encryption",
        "Signing is available only over SMB over QUIC"
      ],
      "ans": 0,
      "topicIdx": 3,
      "exp": "From Windows Server 2025 and Windows 11 24H2, the SMB client requires signing on all outbound connections by default, not just for SYSVOL and NETLOGON."
    },
    {
      "q": "You need block-level replication of one 1.5 TB volume between two Windows Server 2025 Standard servers. What is true?",
      "opts": [
        "Standard edition cannot run Storage Replica",
        "It is supported because Standard allows one volume up to 2 TB",
        "You must use Storage Spaces Direct first",
        "Only asynchronous mode is available on Standard"
      ],
      "ans": 1,
      "topicIdx": 6,
      "exp": "Standard edition replicates a single volume of up to 2 TB; Datacenter removes those limits."
    },
    {
      "q": "Which Storage Spaces layout should you choose for an archive volume with mostly sequential writes and at least three disks?",
      "opts": [
        "Simple",
        "Two-way mirror",
        "Parity",
        "Three-way mirror"
      ],
      "ans": 2,
      "topicIdx": 5,
      "exp": "Parity protects against a disk failure with good capacity efficiency and suits sequential archive and backup data."
    },
    {
      "q": "Which command unlocks BitLocker-protected drive E: on a server by using the recovery password?",
      "opts": [
        "manage-bde -off E:",
        "Suspend-BitLocker -MountPoint E:",
        "repair-bde E: F: -kp",
        "manage-bde -unlock E: -RecoveryPassword <password>"
      ],
      "ans": 3,
      "topicIdx": 7,
      "exp": "manage-bde -unlock (or Unlock-BitLocker) with the 48-digit recovery password unlocks the volume."
    },
    {
      "q": "What happens to existing DFS Replication when you enable Azure File Sync cloud tiering on the same volume?",
      "opts": [
        "It is not supported: tiering must stay off on volumes with DFS-R replicated folders",
        "DFS-R automatically stops",
        "DFS-R replicates only tiered stubs",
        "Nothing; they are fully compatible"
      ],
      "ans": 0,
      "topicIdx": 2,
      "exp": "When DFS-R and Azure File Sync coexist, cloud tiering must be disabled on volumes that hold DFS-R replicated folders."
    }
  ],
  "practice": [
    {
      "q": "Contoso has a file server named FS1 that runs Windows Server 2022 and holds 6 TB of project files on a 2 TB volume that is almost full. Users open mostly recent files. Contoso wants to keep the same server and share paths, keep frequently used files on FS1, and store the complete data set in Azure, with the least administrative effort. What should you do?",
      "o": [
        "Configure Storage Replica from FS1 to an Azure VM",
        "Install the Azure File Sync agent on FS1, register it, and add the data folder as a server endpoint with cloud tiering enabled",
        "Configure DFS Replication between FS1 and an Azure VM",
        "Schedule a nightly AzCopy job that copies the data to an Azure file share and deletes old files"
      ],
      "a": "B",
      "e": "Azure File Sync keeps FS1 and its shares in place, holds the full data set in the Azure file share, and cloud tiering keeps only hot files on the local volume.",
      "w": {
        "A": "Storage Replica copies the whole volume block by block; it does not free local space or tier files.",
        "C": "DFS-R needs a full copy on each member, so FS1 still needs room for all 6 TB.",
        "D": "A copy-and-delete script breaks the namespace for users and is a lot of custom administration."
      }
    },
    {
      "q": "Fabrikam uses Azure File Sync. Every night an application writes new price lists directly into the Azure file share. Staff at the branch server endpoint report that the files appear only the next day. You need the files to appear on the server shortly after the application finishes. What should you do?",
      "o": [
        "Set the cloud tiering date policy to 1 day",
        "Restart the Storage Sync Agent service on the branch server",
        "Have the application run Invoke-AzStorageSyncChangeDetection for the folder after it writes the files",
        "Delete and recreate the server endpoint each morning"
      ],
      "a": "C",
      "e": "Changes made directly in the Azure file share are found by a change detection job that runs every 24 hours; invoking change detection starts it immediately for the affected path.",
      "w": {
        "A": "The date policy decides which local files are tiered; it does not detect changes in the cloud.",
        "B": "Restarting the agent does not trigger change enumeration of the Azure file share.",
        "D": "Recreating the endpoint forces a long initial sync and is far more effort than invoking change detection."
      }
    },
    {
      "q": "Contoso enables AD DS authentication for a storage account. A line-of-business service runs under a group Managed Service Account (gMSA) that is not synchronized to Microsoft Entra ID and must read and write files in an Azure file share. What should you configure?",
      "o": [
        "A default share-level permission of Storage File Data SMB Share Contributor for all authenticated identities",
        "A Storage File Data SMB Share Contributor role assignment to the gMSA",
        "The storage account key in the service configuration",
        "Anonymous read and write access on the file share"
      ],
      "a": "A",
      "e": "Identities that are not synced to Microsoft Entra ID, such as gMSAs and computer accounts, cannot receive RBAC assignments; a default share-level permission applies to every identity that authenticates against the associated AD DS.",
      "w": {
        "B": "RBAC share-level roles can only be assigned to Microsoft Entra identities, and this gMSA is not synced.",
        "C": "The storage account key gives full administrative access to the whole account, which violates least privilege.",
        "D": "Azure Files SMB shares do not offer anonymous access."
      }
    },
    {
      "q": "Your helpdesk administrators must be able to take ownership of folders and change NTFS ACLs on an Azure file share by using their own AD DS identities instead of the storage account key. You need to follow the principle of least privilege. Which role should you assign on the file share?",
      "o": [
        "Storage Account Contributor",
        "Storage File Data SMB Share Reader",
        "Owner",
        "Storage File Data SMB Admin"
      ],
      "a": "D",
      "e": "Storage File Data SMB Admin grants share-level access plus the take-ownership permission, so admins can take ownership and then edit ACLs without the account key.",
      "w": {
        "A": "Storage Account Contributor manages the account resource and could read keys; it is broader than needed and is not a data role.",
        "B": "Share Reader allows only read access and cannot change ACLs.",
        "C": "Owner is a control-plane role with far more rights than required and does not by itself grant SMB data access."
      }
    },
    {
      "q": "Contoso is replacing a three-server DFS Replication group with Azure File Sync. You created a sync group, installed the agent on FS1 (the server with the full data set), created its server endpoint without cloud tiering, and the initial sync to Azure finished. You installed and registered the agent on FS2 and FS3. What should you do next?",
      "o": [
        "Disable DFS Replication",
        "Enable cloud tiering on the FS1 server endpoint",
        "Delete the DFS namespace that points users to the shares",
        "Make the replicated folders on FS2 and FS3 read-only"
      ],
      "a": "A",
      "e": "The documented order is to disable DFS-R before creating server endpoints on the remaining servers, so the two engines do not replicate the same data.",
      "w": {
        "B": "Cloud tiering is enabled only at the end, after DFS-R is retired.",
        "C": "DFS Namespaces work with Azure File Sync and keep user paths unchanged, so the namespace should stay.",
        "D": "Server endpoints should not be created on DFS-R read-only replicated folders."
      }
    },
    {
      "q": "You deploy SMB over QUIC on a Windows Server 2025 file server in a perimeter network. Remote Windows 11 users must connect from the internet. Which inbound firewall rule should you create on the perimeter firewall?",
      "o": [
        "Allow TCP 445",
        "Allow UDP 443",
        "Allow TCP 5445",
        "Allow UDP 3389"
      ],
      "a": "B",
      "e": "SMB over QUIC uses a TLS 1.3 encrypted QUIC connection on UDP 443 by default.",
      "w": {
        "A": "TCP 445 is classic SMB and should not be allowed inbound from the internet.",
        "C": "TCP 5445 is used by SMB Direct over RDMA, not by QUIC.",
        "D": "UDP 3389 relates to Remote Desktop, not SMB."
      }
    },
    {
      "q": "Contoso wants to stop users from storing music and video files in the Users share on FS1 while still allowing all other file types. Users must get an error when they try to save such files. What should you configure?",
      "o": [
        "A soft quota on the Users folder",
        "A passive file screen on the Users folder",
        "An active file screen on the Users folder that blocks the audio and video file group",
        "A file management task that expires media files"
      ],
      "a": "C",
      "e": "An active file screen blocks the screened file groups at save time, which gives users an error and keeps the files off the share.",
      "w": {
        "A": "A soft quota only notifies about space usage and does not care about file types.",
        "B": "A passive file screen only logs or notifies; it does not block the save.",
        "D": "A file management task acts later on existing files and does not stop users saving them."
      }
    },
    {
      "q": "Fabrikam formats a new data volume on FS2 with ReFS and then tries to create File Server Resource Manager quotas on it, but the volume is not available for FSRM. What should you do?",
      "o": [
        "Enable Data Deduplication on the volume",
        "Create a soft quota instead of a hard quota",
        "Install FSRM on a different server and manage FS2 remotely",
        "Move the data to a volume formatted with NTFS and apply the quotas there"
      ],
      "a": "D",
      "e": "FSRM supports volumes formatted with NTFS only; ReFS volumes cannot use FSRM quotas or file screens.",
      "w": {
        "A": "Deduplication saves space but does not make ReFS volumes supported by FSRM.",
        "B": "Soft and hard quotas are both FSRM features and both need NTFS.",
        "C": "Remote management does not change the file system limitation of the volume."
      }
    },
    {
      "q": "Contoso has a domain-based DFS namespace \\\\contoso.com\\Depts that was created years ago in Windows 2000 Server mode. You must hide namespace folders from users who do not have permission to them. What should you do first?",
      "o": [
        "Export the namespace, re-create it in Windows Server 2008 mode, and import it, then enable access-based enumeration",
        "Deny Read in the NTFS permissions on each folder target",
        "Change the referral ordering method to lowest cost",
        "Convert the namespace to a stand-alone namespace hosted on a domain controller"
      ],
      "a": "A",
      "e": "Access-based enumeration on a domain-based namespace requires Windows Server 2008 mode; you migrate by exporting, re-creating and importing the namespace.",
      "w": {
        "B": "NTFS permissions on folder targets control access, not whether the DFS folder is shown in the namespace.",
        "C": "Referral ordering only affects which target a client tries first.",
        "D": "Moving to stand-alone loses AD DS-based availability and is not required for ABE."
      }
    },
    {
      "q": "A retail store runs a two-node Storage Spaces Direct cluster on Windows Server 2025. Volumes must stay online if one node is restarted for updates and, at the same time, a capacity drive fails in the other node. What should you use when creating the volumes?",
      "o": [
        "Three-way mirror",
        "Nested two-way mirror",
        "Dual parity",
        "Simple"
      ],
      "a": "B",
      "e": "Nested resiliency is designed for exactly two servers and tolerates two simultaneous failures, such as a server and a drive on the remaining server.",
      "w": {
        "A": "Three-way mirror needs at least three servers.",
        "C": "Dual parity needs at least four servers.",
        "D": "Simple has no resiliency at all."
      }
    },
    {
      "q": "Contoso must replicate three 1 TB data volumes synchronously from a server in Site A to a server in Site B. Both servers run Windows Server 2025 Standard. Test-SRTopology shows the network meets the latency requirement. What should you do?",
      "o": [
        "Switch to asynchronous replication",
        "Increase the log volume to 100 GB",
        "Upgrade both servers to Windows Server 2025 Datacenter",
        "Combine the volumes into a single 3 TB volume"
      ],
      "a": "C",
      "e": "Storage Replica on Standard edition is limited to one volume of up to 2 TB; Datacenter edition removes the volume count and size limits.",
      "w": {
        "A": "The edition limit applies to both synchronous and asynchronous modes.",
        "B": "A larger log does not change the edition limits.",
        "D": "A 3 TB volume exceeds the 2 TB size limit for Standard edition."
      }
    },
    {
      "q": "Fabrikam hosts pooled VDI desktops on a Hyper-V server and stores the VHDX files on a dedicated volume. You want to enable Data Deduplication with settings tuned for this workload. Which usage type should you choose?",
      "o": [
        "Default",
        "Backup",
        "NTFS compression",
        "Hyper-V"
      ],
      "a": "D",
      "e": "The Hyper-V usage type is tuned for VDI servers and optimizes in-use and partially written files.",
      "w": {
        "A": "Default targets general-purpose file servers and skips in-use files.",
        "B": "Backup targets virtualized backup applications such as DPM.",
        "C": "NTFS compression is not a deduplication usage type and works per file only."
      }
    },
    {
      "q": "A BitLocker-protected data disk from a failed server is attached to a new server. The recovery password is stored in AD DS. You must access the data. What should you do after retrieving the password?",
      "o": [
        "Run manage-bde -unlock with the -RecoveryPassword parameter on the new server",
        "Run repair-bde without any key to rebuild the volume",
        "Run manage-bde -off to decrypt the volume",
        "Run Suspend-BitLocker on the volume"
      ],
      "a": "A",
      "e": "manage-bde -unlock (or Unlock-BitLocker) with the 48-digit recovery password unlocks the drive on any server.",
      "w": {
        "B": "repair-bde is for damaged volumes and still needs a recovery password or key.",
        "C": "Decryption cannot start while the volume is locked.",
        "D": "Suspending protection also requires an unlocked volume."
      }
    },
    {
      "q": "Contoso runs a Scale-Out File Server that hosts VHDX files for 20 Hyper-V virtual machines. Each of the 20 VMs must be guaranteed at least 100 IOPS and capped at 400 IOPS, independently of the others. You want to create as few policies as possible. What should you create?",
      "o": [
        "One Aggregated Storage QoS policy applied to all 20 VMs",
        "One Dedicated Storage QoS policy applied to all 20 VMs",
        "Twenty Aggregated Storage QoS policies",
        "An SMB bandwidth limit for the default category"
      ],
      "a": "B",
      "e": "A Dedicated policy applies its minimum and maximum to each virtual hard disk separately, so one policy covers all 20 VMs.",
      "w": {
        "A": "An Aggregated policy would make all 20 VMs share a single 100 to 400 IOPS allowance.",
        "C": "Twenty policies work but contradict the requirement to create as few as possible.",
        "D": "SMB bandwidth limits cap throughput by traffic category and do not guarantee minimum IOPS per VM."
      }
    },
    {
      "q": "You plan Azure File Sync server endpoints on a Windows Server 2022 file server. Which two statements are true? (Choose two.)",
      "o": [
        "Server endpoints must be on NTFS volumes",
        "Server endpoints can be created on ReFS volumes",
        "Cloud tiering is not supported on the system volume",
        "A server endpoint can be nested inside another server endpoint"
      ],
      "a": "AC",
      "e": "Azure File Sync supports server endpoints only on NTFS and does not allow cloud tiering on the system volume.",
      "w": {
        "B": "ReFS, FAT and FAT32 are not supported for server endpoints.",
        "D": "Server endpoints cannot be nested; they can only sit side by side on a volume."
      }
    },
    {
      "q": "Contoso adds two Hyper-V hosts that store virtual machines on a Scale-Out File Server. The hosts and file servers have RDMA-capable network adapters. You need SMB Direct to be used for storage traffic. Which two conditions must be met? (Choose two.)",
      "o": [
        "SMB encryption must be disabled on all shares",
        "The network adapters must support RDMA, such as iWARP, RoCE or InfiniBand",
        "SMB 1.0 must be enabled on the hosts",
        "SMB Multichannel must remain enabled"
      ],
      "a": "BD",
      "e": "SMB Direct needs RDMA-capable adapters on both ends, and SMB Multichannel is what detects RDMA and builds the RDMA connections.",
      "w": {
        "A": "Since Windows Server 2022, SMB Direct supports encryption, so encryption does not need to be turned off.",
        "C": "SMB Direct is an SMB 3 feature; SMB 1.0 should stay disabled."
      }
    },
    {
      "q": "Fabrikam has a file server that runs Windows Server 2012 R2. It must be replaced by a new Windows Server 2025 VM that keeps the old server name, and cold data must later be moved to Azure Files while frequently used files stay local. Which two actions should you perform? (Choose two.)",
      "o": [
        "Use Storage Migration Service to inventory the old server, transfer the data and cut over to the new server",
        "Use Storage Migration Service to transfer the data directly into an Azure file share",
        "Configure Storage Replica between the old and new server",
        "Install the Azure File Sync agent on the new server and add its data path to a sync group with cloud tiering"
      ],
      "a": "AD",
      "e": "Storage Migration Service moves files, shares and security settings and can transfer the server identity; Azure File Sync with cloud tiering on the new server then moves cold data to Azure Files.",
      "w": {
        "B": "Storage Migration Service does not support Azure Files as a destination; it supports servers running Azure File Sync.",
        "C": "Storage Replica does not run on Windows Server 2012 R2 and does not transfer the server name."
      }
    },
    {
      "q": "Two Windows Server 2025 Hyper-V hosts connect to a Windows Server iSCSI target that has two network interfaces on separate subnets. The connection to the storage must survive the loss of one network path. Which two actions should you perform on each host? (Choose two.)",
      "o": [
        "Create a Storage QoS policy for the iSCSI disks",
        "Install the Multipath I/O feature and add support for iSCSI devices",
        "Connect to the target with multi-path enabled through both initiator and target IP address pairs",
        "Enable Data Deduplication on the iSCSI volume"
      ],
      "a": "BC",
      "e": "MPIO with iSCSI support claims the disk once, and connecting a session through each network path gives the redundant paths that MPIO uses.",
      "w": {
        "A": "Storage QoS controls IOPS for VHDX flows on a Scale-Out File Server; it adds no network redundancy.",
        "D": "Deduplication saves space and has nothing to do with path failover."
      }
    }
  ]
};
