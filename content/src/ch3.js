'use strict';
// AZ-802 Chapter 3 — Manage Virtual Machines (skill area 3.0: objectives 3.1, 3.2).
// Original content written for this course; facts checked against Microsoft Learn (December 2026).
module.exports = {
  "topics": [
    {
      "title": "Connecting to and Managing Hyper-V Guests",
      "paragraphs": [
        "Hyper-V gives you several ways to reach a guest operating system. Some go over the network like any other server, and some go through the <strong>VMBus</strong>, the host-to-guest channel that works even when the VM has no network connection at all.",
        "<h4>Enhanced Session Mode</h4>",
        "<ul><li>Virtual Machine Connection (VMConnect) normally shows a basic console: keyboard, mouse and screen only.</li><li><strong>Enhanced Session Mode</strong> runs an RDP session over the VMBus. It adds clipboard sharing, local drive, printer, USB device, smart card and audio redirection, and lets you pick the display resolution.</li><li>It must be allowed on the host (<code>Set-VMHost -EnableEnhancedSessionMode $true</code>; off by default on Windows Server) and the guest needs Remote Desktop Services available. The guest does not need a network adapter.</li></ul>",
        "<h4>PowerShell Direct</h4>",
        "<ul><li>Run PowerShell inside a guest from the host with <code>Enter-PSSession -VMName</code>, <code>Invoke-Command -VMName</code> or <code>New-PSSession -VMName</code> (or <code>-VMId</code>). No network, firewall rule or remote management setting is needed.</li><li>Requirements: host and guest run Windows 10 / Windows Server 2016 or later, the VM runs <strong>on the local host</strong> and is <strong>running</strong>, you are a Hyper-V administrator on the host, and you supply credentials that are valid <strong>inside the guest</strong>.</li><li>Copy files into a guest with <code>Copy-Item -ToSession $s</code> over a PowerShell Direct session. The guest service behind it is <code>vmicvmsession</code> (Hyper-V PowerShell Direct Service).</li></ul>",
        "<h4>Linux guests and SSH</h4>",
        "For Linux VMs you normally manage over SSH on the network. The AZ-802 skills outline also names <strong>SSH Direct</strong> for Linux guests.",
        "Microsoft Learn has no dedicated article for it, so keep the idea simple: an SSH session to the guest that is carried over the host-to-guest <strong>Hyper-V socket</strong> channel rather than the virtual network. That makes it the Linux counterpart of PowerShell Direct.",
        "Hyper-V sockets in a Linux guest need kernel support (<code>CONFIG_VSOCKET</code> and <code>CONFIG_HYPERV_VSOCKETS</code>) and Linux Integration Services.",
        "<h4>Integration services</h4>",
        "<table><tr><th>Service</th><th>Windows service</th><th>What it does</th></tr><tr><td>Heartbeat</td><td><code>vmicheartbeat</code></td><td>Reports that the guest is responsive</td></tr><tr><td>Guest shutdown</td><td><code>vmicshutdown</code></td><td>Lets the host shut the guest down cleanly</td></tr><tr><td>Time synchronization</td><td><code>vmictimesync</code></td><td>Syncs the guest clock with the host</td></tr><tr><td>Data Exchange (KVP)</td><td><code>vmickvpexchange</code></td><td>Shares key-value metadata such as the guest IP address</td></tr><tr><td>Backup (VSS)</td><td><code>vmicvss</code></td><td>Application-consistent backups and production checkpoints</td></tr><tr><td>Guest Service Interface</td><td><code>vmicguestinterface</code></td><td>Host-to-guest file copy (<code>Copy-VMFile</code>); <strong>off by default</strong></td></tr><tr><td>PowerShell Direct</td><td><code>vmicvmsession</code></td><td>PowerShell over the VMBus</td></tr></table>",
        "<p>A service works only when it is enabled on the host side and running in the guest. Manage the host side with <code>Get-VMIntegrationService</code>, <code>Enable-VMIntegrationService</code> and <code>Disable-VMIntegrationService</code>. Modern Windows guests get integration components through Windows Update; Linux guests use the Linux Integration Services built into the upstream kernel.</p>",
        "<figure class=\"topic-example\"><div class=\"topic-example-label\">Example</div><p>A new VM was connected to the wrong virtual switch and has no network. Instead of fixing the switch first, the administrator runs <code>Enter-PSSession -VMName APP01 -Credential APP01\\Administrator</code> on the host, sets the IP configuration inside the guest, and only then moves the adapter to the correct switch.</p></figure>"
      ],
      "keypoint": "PowerShell Direct and Enhanced Session Mode use the VMBus, so they work without guest networking; PowerShell Direct needs a local, running VM and guest credentials. Guest Service Interface is the only integration service off by default.",
      "learnLinks": [
        {
          "title": "Manage Windows virtual machines with PowerShell Direct",
          "url": "https://learn.microsoft.com/windows-server/virtualization/hyper-v/powershell-direct"
        },
        {
          "title": "Hyper-V integration services reference",
          "url": "https://learn.microsoft.com/windows-server/virtualization/hyper-v/integration-services"
        },
        {
          "title": "Use local resources on a Hyper-V VM with VMConnect",
          "url": "https://learn.microsoft.com/windows-server/virtualization/hyper-v/use-local-resources-virtual-machine-connection"
        },
        {
          "title": "Hyper-V sockets (make your own integration services)",
          "url": "https://learn.microsoft.com/windows-server/virtualization/hyper-v/make-integration-service"
        }
      ],
      "code": "Set-VMHost -EnableEnhancedSessionMode $true\n$cred = Get-Credential APP01\\Administrator\nEnter-PSSession -VMName APP01 -Credential $cred\n$s = New-PSSession -VMName APP01 -Credential $cred\nCopy-Item -ToSession $s -Path C:\\Tools\\agent.msi -Destination C:\\Temp\\\nEnable-VMIntegrationService -VMName APP01 -Name 'Guest Service Interface'",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Allows Enhanced Session Mode connections on this host (off by default on Windows Server)."
        },
        {
          "line": 2,
          "text": "Credentials must be valid inside the guest, not just on the host."
        },
        {
          "line": 3,
          "text": "PowerShell Direct: an interactive session over the VMBus, no network required."
        },
        {
          "line": 5,
          "text": "Copies a file into the guest through the PowerShell Direct session."
        },
        {
          "line": 6,
          "text": "Turns on the host-to-guest file copy service, which is disabled by default."
        }
      ]
    },
    {
      "title": "VM Resources: Memory, Nested Virtualization, DDA and GPU Partitioning",
      "paragraphs": [
        "<h4>Memory</h4>",
        "<ul><li><strong>Static memory</strong> reserves the full amount when the VM starts.</li><li><strong>Dynamic Memory</strong> lets Hyper-V move memory between running VMs. Settings: <strong>Startup RAM</strong>, <strong>Minimum RAM</strong> (can be lower than startup), <strong>Maximum RAM</strong>, <strong>memory buffer</strong> (percentage of extra memory to keep available) and <strong>memory weight</strong> (priority when memory is short).</li><li>While a VM runs you can <strong>raise the maximum</strong> and <strong>lower the minimum</strong>; other changes need the VM off. You cannot switch Dynamic Memory on or off while the VM runs.</li><li><strong>Smart Paging</strong> uses disk briefly to bridge the gap when a VM restarts and its startup memory is higher than the physical memory available. It is a short-term fallback, not a way to overcommit.</li><li>With static memory, Windows Server 2016 and later hosts also support <strong>runtime memory resize</strong> of a running VM whose guest is Windows 10 / Windows Server 2016 or later.</li></ul>",
        "<h4>Nested virtualization</h4>",
        "<ul><li>Lets a VM run Hyper-V itself (labs, containers with Hyper-V isolation, Azure Local evaluation).</li><li>Turn it on with the VM <strong>off</strong>: <code>Set-VMProcessor -VMName X -ExposeVirtualizationExtensions $true</code>.</li><li>Intel VT-x with EPT: host Windows Server 2016 or later, VM configuration version 8.0 or later. AMD EPYC/Ryzen: host Windows Server 2022 or later, VM configuration version 9.3 or later.</li><li>Nested guests need network access through <strong>MAC address spoofing</strong> on the outer VM adapter (<code>Set-VMNetworkAdapter -MacAddressSpoofing On</code>) or through NAT.</li><li>Dynamic Memory and runtime memory resize do not work while Hyper-V is running inside the VM.</li></ul>",
        "<h4>Discrete Device Assignment (DDA)</h4>",
        "<p>DDA passes a whole PCIe device (an NVMe drive or a full GPU) to one VM. Steps: set <code>Set-VM -AutomaticStopAction TurnOff</code>, disable the device on the host, <code>Dismount-VMHostAssignableDevice -LocationPath</code>, then <code>Add-VMAssignableDevice -LocationPath -VMName</code>. Reverse with <code>Remove-VMAssignableDevice</code> and <code>Mount-VMHostAssignableDevice</code>. A VM with an assigned device cannot be live migrated or saved.</p>",
        "<h4>GPU partitioning (GPU-P)</h4>",
        "<ul><li>Shares one physical GPU between several VMs, each receiving a dedicated slice, using SR-IOV.</li><li>Windows Server 2025 adds <strong>live migration</strong> of GPU-P VMs and failover clustering support (for unplanned failover, Datacenter edition).</li><li>A GPU is either assigned with DDA or partitioned, never both. Supported GPUs are specific data-centre models (for example NVIDIA A2, A10, A16, A40, L4, L40S).</li><li>Configure with Windows Admin Center or <code>Set-VMGpuPartitionAdapter</code> / <code>Add-VMGpuPartitionAdapter</code>.</li></ul>",
        "<figure class=\"topic-example\"><div class=\"topic-example-label\">Example</div><p>A design team needs GPU acceleration in eight VDI-style VMs on one Windows Server 2025 host with two NVIDIA L4 cards. DDA would give a full card to only two VMs, so the admin partitions both cards and assigns a partition to each VM. Because GPU-P supports live migration in Windows Server 2025, the VMs can still be moved for host maintenance.</p></figure>"
      ],
      "keypoint": "Dynamic Memory: raise maximum or lower minimum while running. Nested virtualization: VM off, ExposeVirtualizationExtensions, MAC spoofing. DDA gives a whole device to one VM; GPU-P shares a GPU and, in Windows Server 2025, can live migrate.",
      "learnLinks": [
        {
          "title": "Hyper-V Dynamic Memory overview",
          "url": "https://learn.microsoft.com/windows-server/virtualization/hyper-v/dynamic-memory"
        },
        {
          "title": "Enable nested virtualization",
          "url": "https://learn.microsoft.com/windows-server/virtualization/hyper-v/enable-nested-virtualization"
        },
        {
          "title": "GPU partitioning",
          "url": "https://learn.microsoft.com/windows-server/virtualization/hyper-v/gpu-partitioning"
        }
      ],
      "code": "Stop-VM -Name LAB-HV1\nSet-VMProcessor -VMName LAB-HV1 -ExposeVirtualizationExtensions $true\nSet-VMNetworkAdapter -VMName LAB-HV1 -MacAddressSpoofing On\nSet-VMMemory -VMName LAB-HV1 -DynamicMemoryEnabled $false -StartupBytes 16GB\nStart-VM -Name LAB-HV1",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Nested virtualization can only be turned on while the VM is off."
        },
        {
          "line": 2,
          "text": "Exposes the processor virtualization extensions to the guest so it can run Hyper-V."
        },
        {
          "line": 3,
          "text": "Lets traffic from the nested VMs (with their own MAC addresses) pass through the outer adapter."
        },
        {
          "line": 4,
          "text": "Uses static memory, because Dynamic Memory does not work while the guest runs Hyper-V."
        }
      ]
    },
    {
      "title": "Virtual Hard Disks and Checkpoints",
      "paragraphs": [
        "<h4>Formats and types</h4>",
        "<ul><li><strong>VHD</strong>: legacy format, up to about 2 TB (2,040 GB).</li><li><strong>VHDX</strong>: up to <strong>64 TB</strong>, metadata logging that protects against corruption on power loss, 4 KB logical sectors and online resize. Use it unless a VM must move to a very old Hyper-V host.</li><li><strong>Fixed</strong> disks allocate the full size up front; <strong>dynamically expanding</strong> disks grow as data is written; <strong>differencing</strong> disks store changes against a read-only parent (useful for labs and pooled images).</li></ul>",
        "<h4>Disk maintenance cmdlets</h4>",
        "<ul><li><code>Resize-VHD</code> expands VHD or VHDX and can shrink <strong>only VHDX</strong>. A disk on a <strong>SCSI</strong> controller can be resized while the VM runs; a disk on an <strong>IDE</strong> controller cannot. After expanding, extend the partition inside the guest.</li><li><code>Convert-VHD</code> changes format (VHD to VHDX) or type (dynamic to fixed) by writing a new file.</li><li><code>Optimize-VHD</code> reclaims unused space from a dynamically expanding or differencing disk; <code>Resize-VHD</code> does not.</li><li><code>Merge-VHD</code> merges a differencing disk into its parent.</li></ul>",
        "<h4>Checkpoints</h4>",
        "<table><tr><th></th><th>Production checkpoint (default)</th><th>Standard checkpoint</th></tr><tr><td>Method</td><td>VSS in Windows guests, file-system freeze in Linux</td><td>Saves disk and memory state</td></tr><tr><td>Memory state</td><td>Not captured</td><td>Captured</td></tr><tr><td>After applying</td><td>VM is off and boots like a restored backup</td><td>VM returns to the running state it had</td></tr><tr><td>Use for</td><td>Production workloads, domain controllers</td><td>Test and development where exact state matters</td></tr></table>",
        "<p>Set the type with <code>Set-VM -CheckpointType Production | ProductionOnly | Standard | Disabled</code>. <strong>ProductionOnly</strong> fails rather than falling back to a standard checkpoint when VSS cannot run. Checkpoints create <code>.avhdx</code> differencing files and are not a backup: deleting a checkpoint merges its file back into the parent. A VM can hold up to 50 checkpoints.</p>",
        "<figure class=\"topic-example\"><div class=\"topic-example-label\">Example</div><p>Before installing a cumulative update on a SQL Server VM, the admin takes a production checkpoint. The update fails, the admin applies the checkpoint, starts the VM, and SQL Server recovers cleanly because VSS made the data consistent when the checkpoint was taken.</p></figure>"
      ],
      "keypoint": "VHDX = 64 TB and online resize on SCSI; only VHDX can shrink. Optimize-VHD reclaims space, Convert-VHD changes format or type. Production checkpoints (default) use VSS and leave the VM off when applied; use them for DCs.",
      "learnLinks": [
        {
          "title": "Hyper-V features and terminology (storage and checkpoints)",
          "url": "https://learn.microsoft.com/windows-server/virtualization/hyper-v/features-terminology"
        },
        {
          "title": "Using checkpoints to revert VMs to a previous state",
          "url": "https://learn.microsoft.com/windows-server/virtualization/hyper-v/checkpoints"
        },
        {
          "title": "Resize-VHD cmdlet",
          "url": "https://learn.microsoft.com/powershell/module/hyper-v/resize-vhd"
        }
      ],
      "code": "Resize-VHD -Path D:\\VMs\\APP01\\data.vhdx -SizeBytes 500GB\nConvert-VHD -Path D:\\Old\\web.vhd -DestinationPath D:\\VMs\\web.vhdx -VHDType Dynamic\nOptimize-VHD -Path D:\\VMs\\web.vhdx -Mode Full\nSet-VM -Name DC01 -CheckpointType ProductionOnly\nCheckpoint-VM -Name APP01 -SnapshotName 'Before CU'",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Expands the VHDX; online if attached to a SCSI controller. Extend the volume in the guest afterwards."
        },
        {
          "line": 2,
          "text": "Writes a new VHDX file from the old VHD; the source must not be in use."
        },
        {
          "line": 3,
          "text": "Reclaims unused blocks from a dynamically expanding disk (the disk must be detached or mounted read-only)."
        },
        {
          "line": 4,
          "text": "Domain controllers should only ever get production (VSS-based) checkpoints."
        },
        {
          "line": 5,
          "text": "Creates a checkpoint using the VM checkpoint type."
        }
      ]
    },
    {
      "title": "Hyper-V Networking: Virtual Switches, Adapters and Teaming",
      "paragraphs": [
        "<h4>Virtual switch types</h4>",
        "<table><tr><th>Type</th><th>Connects VMs to</th><th>Typical use</th></tr><tr><td>External</td><td>The physical network through a host NIC</td><td>Production VMs</td></tr><tr><td>Internal</td><td>Each other and the host (not the physical network)</td><td>Host-to-VM labs, NAT setups</td></tr><tr><td>Private</td><td>Each other only</td><td>Isolated test networks</td></tr></table>",
        "<p><code>New-VMSwitch -NetAdapterName</code> creates an external switch; add <code>-AllowManagementOS $false</code> to dedicate the NIC to VMs. <code>-SwitchType Internal</code> or <code>Private</code> creates the other types.</p>",
        "<h4>Virtual network adapter settings</h4>",
        "<ul><li><strong>VLAN</strong>: <code>Set-VMNetworkAdapterVlan -VMName X -Access -VlanId 20</code> (trunk mode is also available).</li><li><strong>Bandwidth management</strong>: minimum and maximum bandwidth with <code>Set-VMNetworkAdapter -MaximumBandwidth</code>.</li><li><strong>DHCP guard</strong> drops DHCP server messages from a VM that should not be a DHCP server; <strong>router guard</strong> drops router advertisement and redirect messages.</li><li><strong>MAC address spoofing</strong> lets a VM send traffic from other MAC addresses (nested virtualization, some load balancers).</li><li><strong>Port mirroring</strong>, <strong>static MAC</strong>, <strong>SR-IOV</strong> and <strong>VMQ</strong> offloads are also configured per adapter.</li></ul>",
        "<h4>NIC teaming on the host: Switch Embedded Teaming</h4>",
        "<ul><li>For Hyper-V hosts use <strong>Switch Embedded Teaming (SET)</strong>: <code>New-VMSwitch -Name SETswitch -NetAdapterName NIC1,NIC2 -EnableEmbeddedTeaming $true</code>.</li><li>SET is <strong>switch-independent</strong> only, needs identical adapters, and supports RDMA and SDN. An LBFO team cannot be bound to a Hyper-V virtual switch in current Windows Server versions.</li></ul>",
        "<figure class=\"topic-fig\"><img src=\"quiz_images/learn/hyperv-converged-network.png\" alt=\"Diagram of a converged Hyper-V network: management, migration, SMB, cluster and replica host adapters and two VMs connect to one Hyper-V virtual switch bound to a team of two 10 Gb physical NICs.\" loading=\"lazy\" style=\"display:block;max-width:100%;max-height:560px;width:auto;height:auto;margin:0 auto;border-radius:4px;background:#fff\"><figcaption>A converged design: host traffic (management, live migration, SMB, cluster, replica) and VM traffic share one virtual switch on teamed physical NICs.<br>Image source: <a href=\"https://learn.microsoft.com/windows-server/virtualization/hyper-v/failover-cluster-network-recommendations\" target=\"_blank\" rel=\"noopener noreferrer\">Recommendations for failover cluster networking with Hyper-V</a> (Microsoft Learn)</figcaption></figure>",
        "<h4>NIC teaming inside a VM</h4>",
        "<p>Give the VM two adapters, ideally on switches bound to different physical NICs, allow teaming on the host with <code>Set-VMNetworkAdapter -VMName X -AllowTeaming On</code>, then create the team in the guest with <code>New-NetLbfoTeam</code>. Guest teaming is switch-independent.</p>",
        "<figure class=\"topic-example\"><div class=\"topic-example-label\">Example</div><p>A lab VM accidentally runs the DHCP Server role and hands out wrong addresses on the production VLAN. Enabling <strong>DHCP guard</strong> on that VM adapter stops its offers from reaching clients immediately, without touching the guest.</p></figure>"
      ],
      "keypoint": "External = physical network, Internal = host plus VMs, Private = VMs only. Use SET (-EnableEmbeddedTeaming) on hosts; LBFO cannot attach to a vSwitch. Guest teaming needs -AllowTeaming On. DHCP guard and router guard block rogue servers.",
      "learnLinks": [
        {
          "title": "Create and configure a virtual switch with Hyper-V",
          "url": "https://learn.microsoft.com/windows-server/virtualization/hyper-v/get-started/create-a-virtual-switch-for-hyper-v-virtual-machines"
        },
        {
          "title": "Set-VMNetworkAdapter cmdlet",
          "url": "https://learn.microsoft.com/powershell/module/hyper-v/set-vmnetworkadapter"
        }
      ],
      "code": "New-VMSwitch -Name SETswitch -NetAdapterName 'NIC1','NIC2' -EnableEmbeddedTeaming $true -AllowManagementOS $true\nSet-VMNetworkAdapterVlan -VMName WEB01 -Access -VlanId 20\nSet-VMNetworkAdapter -VMName LAB07 -DhcpGuard On -RouterGuard On\nSet-VMNetworkAdapter -VMName FW01 -AllowTeaming On",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Creates an external switch with Switch Embedded Teaming across two identical NICs."
        },
        {
          "line": 2,
          "text": "Tags WEB01 traffic with VLAN 20 in access mode."
        },
        {
          "line": 3,
          "text": "Drops DHCP server and router advertisement messages sent by LAB07."
        },
        {
          "line": 4,
          "text": "Allows the guest to team its adapters with New-NetLbfoTeam."
        }
      ]
    },
    {
      "title": "Hyper-V High Availability and Hyper-V Replica",
      "paragraphs": [
        "<h4>Failover clustering and live migration</h4>",
        "<ul><li>A Hyper-V <strong>failover cluster</strong> makes VMs highly available: if a node fails, the VMs restart on another node. VM files sit on shared storage, usually <strong>Cluster Shared Volumes (CSV)</strong> on SAN, iSCSI, Storage Spaces Direct or SMB 3 shares.</li><li><strong>Live migration</strong> moves a running VM between hosts with no perceived downtime (planned maintenance, load balancing). <strong>Shared-nothing live migration</strong> moves the VM and its storage between hosts without shared storage; <strong>storage migration</strong> moves only the disks.</li><li>Hosts need processors from the same vendor; use <strong>processor compatibility mode</strong> when CPU generations differ.</li><li>Windows Server 2025 supports live migration in <strong>workgroup clusters</strong> (no Active Directory, certificate-based authentication), and <strong>Network ATC</strong> for intent-based host networking.</li><li>Use a dedicated network for live migration traffic; it is not encrypted by default.</li></ul>",
        "<h4>Hyper-V Replica</h4>",
        "<ul><li>Asynchronous replication of a VM to a second host or cluster, usually in another site, for disaster recovery. No shared storage needed.</li><li>Replication frequency: <strong>30 seconds, 5 minutes or 15 minutes</strong>. Extended (third-site) replication supports only 5 or 15 minutes.</li><li>Keep up to <strong>24 hourly recovery points</strong>, optionally with VSS app-consistent snapshots.</li><li>Configure the <strong>replica server</strong> first to accept replication: Kerberos over HTTP (port 80) or certificate-based HTTPS (port 443, required between untrusted domains or workgroups). For a cluster target, configure the <strong>Hyper-V Replica Broker</strong> role.</li><li>Initial copy over the network, from external media, or from an existing VM on the replica server.</li><li>Failover types: <strong>test failover</strong> (creates a test VM, no impact on replication), <strong>planned failover</strong> (primary shut down first, no data loss, then reverse replication) and <strong>unplanned failover</strong> (primary lost, start the replica from a recovery point).</li></ul>",
        "<figure class=\"topic-fig\"><img src=\"quiz_images/learn/hyperv-replica.svg\" alt=\"Diagram of Hyper-V Replica: a primary site and a secondary site, each with a Hyper-V host or cluster and virtual hard disks. Tracked changes replicate over TCP port 80 or 443, after a one-time initial virtual machine copy.\" loading=\"lazy\" style=\"display:block;max-width:100%;max-height:560px;width:auto;height:auto;margin:0 auto;border-radius:4px;background:#fff\"><figcaption>Hyper-V Replica: after a one-time initial copy, tracked changes are sent asynchronously from the primary site to the replica site over TCP 80 or 443.<br>Image source: <a href=\"https://learn.microsoft.com/windows-server/virtualization/hyper-v/replication-overview\" target=\"_blank\" rel=\"noopener noreferrer\">Hyper-V Replica overview</a> (Microsoft Learn)</figcaption></figure>",
        "<figure class=\"topic-example\"><div class=\"topic-example-label\">Example</div><p>Contoso runs a two-node cluster in Seattle and wants disaster recovery to a standalone host in Denver that is in a different, untrusted forest. The admin enables the Replica Broker in Seattle, configures the Denver server to accept certificate-based (HTTPS) replication, and sets a 5-minute frequency with 12 hourly recovery points.</p></figure>"
      ],
      "keypoint": "Cluster + CSV = high availability; live migration = no downtime for planned moves. Hyper-V Replica = asynchronous DR at 30 s, 5 min or 15 min; HTTPS for untrusted hosts; Replica Broker for clusters; test, planned and unplanned failover.",
      "learnLinks": [
        {
          "title": "Hyper-V Replica overview",
          "url": "https://learn.microsoft.com/windows-server/virtualization/hyper-v/replication-overview"
        },
        {
          "title": "Network recommendations for Hyper-V in a failover cluster",
          "url": "https://learn.microsoft.com/windows-server/virtualization/hyper-v/failover-cluster-network-recommendations"
        },
        {
          "title": "Live migration with workgroup clusters",
          "url": "https://learn.microsoft.com/windows-server/virtualization/hyper-v/manage/live-migration-workgroup-cluster"
        }
      ],
      "code": "Set-VMReplicationServer -ReplicationEnabled $true -AllowedAuthenticationType Certificate -CertificateThumbprint $thumb -ReplicationAllowedFromAnyServer $true -DefaultStorageLocation D:\\Replica\nEnable-VMReplication -VMName APP01 -ReplicaServerName hv-dr01.contoso.com -ReplicaServerPort 443 -AuthenticationType Certificate -CertificateThumbprint $thumb -ReplicationFrequencySec 300 -RecoveryHistory 12\nStart-VMInitialReplication -VMName APP01\nStart-VMFailover -VMName APP01 -AsTest",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Run on the replica server: accept certificate-based (HTTPS) replication and choose where replicas are stored."
        },
        {
          "line": 2,
          "text": "Run on the primary: replicate every 300 seconds and keep 12 recovery points."
        },
        {
          "line": 3,
          "text": "Sends the initial copy over the network."
        },
        {
          "line": 4,
          "text": "Run on the replica server: creates a test VM without interrupting replication."
        }
      ]
    },
    {
      "title": "Azure VM Storage and Capacity",
      "paragraphs": [
        "<h4>Managed disk types</h4>",
        "<table><tr><th>Type</th><th>Use</th><th>OS disk?</th></tr><tr><td>Ultra Disk</td><td>Top-tier databases, SAP HANA; IOPS and throughput set independently</td><td>No</td></tr><tr><td>Premium SSD v2</td><td>Most production databases; adjustable performance, no host caching</td><td>No</td></tr><tr><td>Premium SSD</td><td>Production workloads needing low latency</td><td>Yes</td></tr><tr><td>Standard SSD</td><td>Web servers, light production, dev/test</td><td>Yes</td></tr><tr><td>Standard HDD</td><td>Backup and infrequent access</td><td>Yes (OS disk use retiring in 2028)</td></tr></table>",
        "<ul><li>Every VM has an <strong>OS disk</strong> and a <strong>temporary disk</strong> (D: on Windows for most sizes). Data on the temporary disk can be lost on maintenance, redeploy or deallocation. Put application data on <strong>data disks</strong>; the number allowed depends on the VM size.</li><li><strong>Host caching</strong>: OS disks default to <strong>ReadWrite</strong>, data disks to <strong>ReadOnly</strong>. Use None for write-heavy disks such as SQL Server log files. Caching is not supported on disks of 4 TiB or larger, nor on Ultra Disk or Premium SSD v2. Changing the cache setting detaches and reattaches the disk.</li><li><strong>Expanding a disk</strong>: data disks can often be expanded without deallocating; OS disks require the VM to be <strong>deallocated</strong>, and a Standard or Premium disk of 4 TiB or less must also be deallocated to grow past 4 TiB. Shrinking is not supported. After expanding, extend the volume in Windows.</li></ul>",
        "<figure class=\"topic-fig\"><img src=\"quiz_images/learn/managed-disk-decision-tree.png\" alt=\"Decision tree that chooses an Azure managed disk type (Standard HDD, Standard SSD, Premium SSD, Premium SSD v2 or Ultra Disk) from latency, IOPS and throughput needs.\" loading=\"lazy\" style=\"display:block;max-width:100%;max-height:560px;width:auto;height:auto;margin:0 auto;border-radius:4px;background:#fff\"><figcaption>Choosing a managed disk type from latency, IOPS and throughput requirements.<br>Image source: <a href=\"https://learn.microsoft.com/azure/virtual-machines/disks-types\" target=\"_blank\" rel=\"noopener noreferrer\">Azure managed disk types</a> (Microsoft Learn)</figcaption></figure>",
        "<h4>Resizing a VM</h4>",
        "<ul><li>Change size in the portal (<strong>Size</strong>), with <code>Update-AzVM</code> after setting <code>HardwareProfile.VmSize</code>, or <code>az vm resize</code>. Resizing a running VM <strong>restarts</strong> it.</li><li>If the new size is not offered on the current hardware cluster (<code>Get-AzVMSize -VMName</code> lists what is), <strong>deallocate</strong> the VM first. In an availability set you may have to deallocate <strong>all</strong> VMs in the set.</li><li>Deallocation releases dynamic public IPs and wipes the temporary disk; OS and data disks are kept.</li></ul>",
        "<h4>Virtual Machine Scale Sets</h4>",
        "<ul><li>A scale set manages a group of load-balanced VMs. <strong>Flexible orchestration</strong> is the recommended mode: you can mix VM sizes and spread instances across zones or fault domains. <strong>Uniform</strong> mode uses identical instances.</li><li><strong>Autoscale</strong> rules use host metrics (CPU, disk, network), guest or Application Insights metrics, or a <strong>schedule</strong>; <strong>predictive autoscale</strong> forecasts cyclical load. Always define both scale-out and scale-in rules with a gap between thresholds to avoid flapping.</li></ul>",
        "<figure class=\"topic-example\"><div class=\"topic-example-label\">Example</div><p>A reporting VM needs a larger size from a different series. <code>Get-AzVMSize -VMName RPT01</code> does not list it, so the admin stops (deallocates) RPT01, changes the size, and starts it. The public IP was static, so DNS records still point to the right address.</p></figure>"
      ],
      "keypoint": "Ultra Disk and Premium SSD v2 are data disks only. Default caching: OS ReadWrite, data ReadOnly. Resize restarts the VM; deallocate when the size is not on the current cluster. Scale sets (Flexible) plus autoscale handle capacity changes.",
      "learnLinks": [
        {
          "title": "Azure managed disk types",
          "url": "https://learn.microsoft.com/azure/virtual-machines/disks-types"
        },
        {
          "title": "Change the size of a virtual machine",
          "url": "https://learn.microsoft.com/azure/virtual-machines/sizes/resize-vm"
        },
        {
          "title": "Overview of autoscale with Virtual Machine Scale Sets",
          "url": "https://learn.microsoft.com/azure/virtual-machine-scale-sets/virtual-machine-scale-sets-autoscale-overview"
        }
      ],
      "code": "Get-AzVMSize -ResourceGroupName RG-App -VMName RPT01\nStop-AzVM -ResourceGroupName RG-App -Name RPT01 -Force\n$vm = Get-AzVM -ResourceGroupName RG-App -Name RPT01\n$vm.HardwareProfile.VmSize = 'Standard_E8s_v5'\nUpdate-AzVM -ResourceGroupName RG-App -VM $vm\nStart-AzVM -ResourceGroupName RG-App -Name RPT01",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Lists the sizes available on the hardware cluster currently hosting the VM."
        },
        {
          "line": 2,
          "text": "Deallocates the VM so the new size can be allocated on any cluster."
        },
        {
          "line": 4,
          "text": "Sets the new size in the VM model."
        },
        {
          "line": 5,
          "text": "Applies the change."
        }
      ]
    },
    {
      "title": "Azure VM Availability, Secure Access and Networking",
      "paragraphs": [
        "<h4>Availability sets and availability zones</h4>",
        "<table><tr><th>Option</th><th>Protects against</th><th>VM SLA (2+ VMs)</th></tr><tr><td>Availability set</td><td>Rack (fault domain) failures and planned maintenance (update domains) within one datacenter</td><td>99.95%</td></tr><tr><td>Availability zones</td><td>Loss of a whole datacenter (zone) in the region</td><td>99.99%</td></tr></table>",
        "<ul><li>An availability set has up to <strong>3 fault domains</strong> and <strong>20 update domains</strong>; only one update domain is rebooted at a time during planned maintenance. These counts cannot be changed after creation.</li><li>A VM joins an availability set <strong>only when it is created</strong>; to move it, delete and re-create the VM (keeping its disks).</li><li>A VM can use an availability set or a zone, <strong>not both</strong>. Microsoft now recommends Flexible scale sets for new designs.</li></ul>",
        "<figure class=\"topic-fig\"><img src=\"quiz_images/learn/fault-update-domains.png\" alt=\"Diagram of three fault domains, each a separate rack, holding VMs spread across update domains.\" loading=\"lazy\" style=\"display:block;max-width:100%;max-height:560px;width:auto;height:auto;margin:0 auto;border-radius:4px;background:#fff\"><figcaption>An availability set spreads VMs across fault domains (separate racks) and update domains (rebooted one at a time during maintenance).<br>Image source: <a href=\"https://learn.microsoft.com/azure/virtual-machines/availability-set-overview\" target=\"_blank\" rel=\"noopener noreferrer\">Availability sets overview</a> (Microsoft Learn)</figcaption></figure>",
        "<h4>Just-in-time (JIT) VM access</h4>",
        "<ul><li>A feature of <strong>Microsoft Defender for Servers Plan 2</strong>. JIT keeps management ports (22, 3389, 5985, 5986 by default) closed with deny rules in the <strong>NSG</strong> or Azure Firewall, and opens them for an approved request: specific ports, source IP and time.</li><li>Enabling from the VM blade uses defaults: RDP 3389 or SSH 22, maximum <strong>3 hours</strong>, any source IP. Change them in Defender for Cloud.</li><li>A VM needs an NSG (or Azure Firewall) to be eligible. Requests are audited in the Activity Log.</li></ul>",
        "<h4>Azure Bastion</h4>",
        "<ul><li>A managed PaaS jump host: RDP and SSH to VMs through the portal over TLS 443, so VMs need <strong>no public IP</strong>.</li><li>Needs a dedicated subnet named exactly <strong>AzureBastionSubnet</strong>, <strong>/26 or larger</strong>, with no other resources and no user-defined routes. Basic, Standard and Premium SKUs need a Standard, static public IP (a Premium private-only deployment needs none).</li><li>Standard and higher add host scaling, native client support, file transfer and connections to peered virtual networks.</li></ul>",
        "<figure class=\"topic-fig\"><img src=\"quiz_images/learn/bastion-architecture.png\" alt=\"Diagram of Azure Bastion deployed in AzureBastionSubnet, with users connecting from the Azure portal or a native client over TLS 443 and Bastion opening RDP or SSH sessions to VMs that have only private IP addresses.\" loading=\"lazy\" style=\"display:block;max-width:100%;max-height:560px;width:auto;height:auto;margin:0 auto;border-radius:4px;background:#fff\"><figcaption>Azure Bastion: users connect over TLS 443, and Bastion opens RDP or SSH to VMs on their private IP addresses.<br>Image source: <a href=\"https://learn.microsoft.com/azure/bastion/bastion-overview\" target=\"_blank\" rel=\"noopener noreferrer\">What is Azure Bastion?</a> (Microsoft Learn)</figcaption></figure>",
        "<h4>Azure VM network configuration</h4>",
        "<ul><li>Each VM has one or more <strong>network interfaces (NICs)</strong>; each NIC has IP configurations in one subnet. Multiple NICs let a VM sit in different subnets; the number allowed depends on the VM size.</li><li>Private IPs are <strong>dynamic</strong> by default but stay with the NIC until it is deleted; set <strong>static</strong> on the NIC IP configuration in Azure (never hard-code it in the guest unless it matches). Azure reserves <strong>5 addresses</strong> in every subnet (first four and last).</li><li><strong>NSGs</strong> can be applied to the subnet, the NIC, or both; inbound traffic must be allowed by both. <strong>Accelerated networking</strong> uses SR-IOV for lower latency on supported sizes.</li></ul>",
        "<figure class=\"topic-example\"><div class=\"topic-example-label\">Example</div><p>Auditors flag RDP open to the internet on three VMs. The admin removes their public IPs, deploys Bastion Standard in a /26 AzureBastionSubnet, and enables JIT on the NSGs for engineers who still need direct RDP from the corporate VPN range for up to 3 hours.</p></figure>"
      ],
      "keypoint": "Availability set = 3 FD / 20 UD, 99.95%, set at creation only; zones = 99.99%. JIT needs Defender for Servers Plan 2 and an NSG (default 3 hours). Bastion needs AzureBastionSubnet /26 or larger. Azure reserves 5 IPs per subnet.",
      "learnLinks": [
        {
          "title": "Availability sets overview",
          "url": "https://learn.microsoft.com/azure/virtual-machines/availability-set-overview"
        },
        {
          "title": "Enable just-in-time access on VMs",
          "url": "https://learn.microsoft.com/azure/defender-for-cloud/enable-just-in-time-access"
        },
        {
          "title": "About Azure Bastion configuration settings",
          "url": "https://learn.microsoft.com/azure/bastion/configuration-settings"
        }
      ]
    }
  ],
  "knowledgeChecks": [
    [
      {
        "q": "Which requirement applies to PowerShell Direct?",
        "opts": [
          [
            "A",
            "The VM must have a network adapter connected to an external switch"
          ],
          [
            "B",
            "WinRM must be enabled in the guest"
          ],
          [
            "C",
            "The VM must be running on the local Hyper-V host"
          ],
          [
            "D",
            "The guest must run Windows Server 2025"
          ]
        ],
        "ans": "C",
        "explain": "PowerShell Direct works over the VMBus, so the VM must run on the host where you run the command. It needs no network or WinRM, and any guest from Windows 10 or Windows Server 2016 works."
      },
      {
        "q": "Which integration service is disabled by default on new Windows VMs?",
        "opts": [
          [
            "A",
            "Guest Service Interface"
          ],
          [
            "B",
            "Heartbeat"
          ],
          [
            "C",
            "Time Synchronization"
          ],
          [
            "D",
            "Data Exchange"
          ]
        ],
        "ans": "A",
        "explain": "Guest Service Interface (used by Copy-VMFile) is the only integration service that is off by default."
      }
    ],
    [
      {
        "q": "Which cmdlet turns on nested virtualization for a VM?",
        "opts": [
          [
            "A",
            "Set-VMHost -EnableNestedVirtualization"
          ],
          [
            "B",
            "Set-VMProcessor -ExposeVirtualizationExtensions $true"
          ],
          [
            "C",
            "Set-VM -NestedVirtualization On"
          ],
          [
            "D",
            "Enable-VMIntegrationService -Name Hypervisor"
          ]
        ],
        "ans": "B",
        "explain": "Set-VMProcessor -ExposeVirtualizationExtensions $true, run while the VM is off, exposes VT-x or AMD-V to the guest."
      },
      {
        "q": "Which Dynamic Memory change can you make while the VM is running?",
        "opts": [
          [
            "A",
            "Turn Dynamic Memory on"
          ],
          [
            "B",
            "Raise the startup RAM"
          ],
          [
            "C",
            "Turn Dynamic Memory off"
          ],
          [
            "D",
            "Raise the maximum RAM"
          ]
        ],
        "ans": "D",
        "explain": "While running you can increase the maximum and decrease the minimum; enabling or disabling Dynamic Memory and changing startup RAM need the VM off."
      }
    ],
    [
      {
        "q": "Which statement about Resize-VHD is correct?",
        "opts": [
          [
            "A",
            "It can shrink only VHDX files"
          ],
          [
            "B",
            "It reclaims unused blocks from dynamic disks"
          ],
          [
            "C",
            "It can resize an IDE-attached disk while the VM runs"
          ],
          [
            "D",
            "It converts VHD to VHDX"
          ]
        ],
        "ans": "A",
        "explain": "Resize-VHD expands VHD and VHDX but shrinks only VHDX. Optimize-VHD reclaims space, Convert-VHD changes format, and IDE disks cannot be resized online."
      },
      {
        "q": "What happens when you apply a production checkpoint?",
        "opts": [
          [
            "A",
            "The VM resumes running exactly where it was"
          ],
          [
            "B",
            "The VM is left off and boots as if restored from backup"
          ],
          [
            "C",
            "Only the memory state is restored"
          ],
          [
            "D",
            "The checkpoint is converted to a backup"
          ]
        ],
        "ans": "B",
        "explain": "Production checkpoints use VSS and capture no memory state, so the VM is off after you apply one."
      }
    ],
    [
      {
        "q": "Which virtual switch type lets VMs talk to each other and to the host but not to the physical network?",
        "opts": [
          [
            "A",
            "External"
          ],
          [
            "B",
            "Private"
          ],
          [
            "C",
            "Internal"
          ],
          [
            "D",
            "SET"
          ]
        ],
        "ans": "C",
        "explain": "An internal switch connects VMs and the host. A private switch excludes the host; an external switch reaches the physical network."
      },
      {
        "q": "Which teaming option should you use for the NICs that back a Hyper-V virtual switch on Windows Server 2025?",
        "opts": [
          [
            "A",
            "An LBFO team in LACP mode"
          ],
          [
            "B",
            "Guest NIC teaming"
          ],
          [
            "C",
            "An LBFO team in static mode"
          ],
          [
            "D",
            "Switch Embedded Teaming"
          ]
        ],
        "ans": "D",
        "explain": "SET is built into the virtual switch (-EnableEmbeddedTeaming). An LBFO team cannot be bound to a Hyper-V switch."
      }
    ],
    [
      {
        "q": "Which Hyper-V Replica frequency is NOT available for extended replication?",
        "opts": [
          [
            "A",
            "30 seconds"
          ],
          [
            "B",
            "5 minutes"
          ],
          [
            "C",
            "15 minutes"
          ],
          [
            "D",
            "All three are available"
          ]
        ],
        "ans": "A",
        "explain": "Primary replication supports 30 seconds, 5 minutes or 15 minutes; extended replication supports only 5 or 15 minutes."
      },
      {
        "q": "Which failover type lets you validate a replica VM without interrupting ongoing replication?",
        "opts": [
          [
            "A",
            "Planned failover"
          ],
          [
            "B",
            "Unplanned failover"
          ],
          [
            "C",
            "Reverse replication"
          ],
          [
            "D",
            "Test failover"
          ]
        ],
        "ans": "D",
        "explain": "Test failover creates a separate test VM on the replica server while replication continues."
      }
    ],
    [
      {
        "q": "What is the default host caching setting for an Azure VM data disk?",
        "opts": [
          [
            "A",
            "None"
          ],
          [
            "B",
            "ReadOnly"
          ],
          [
            "C",
            "ReadWrite"
          ],
          [
            "D",
            "WriteOnly"
          ]
        ],
        "ans": "B",
        "explain": "Data disks default to ReadOnly and OS disks to ReadWrite. There is no WriteOnly setting."
      },
      {
        "q": "Which disk type can be used as an Azure VM OS disk?",
        "opts": [
          [
            "A",
            "Ultra Disk"
          ],
          [
            "B",
            "Premium SSD v2"
          ],
          [
            "C",
            "Premium SSD"
          ],
          [
            "D",
            "None of the SSD types"
          ]
        ],
        "ans": "C",
        "explain": "Premium SSD, Standard SSD and Standard HDD can be OS disks; Ultra Disk and Premium SSD v2 are data disks only."
      }
    ],
    [
      {
        "q": "What is the minimum size of AzureBastionSubnet for a new Bastion deployment?",
        "opts": [
          [
            "A",
            "/27"
          ],
          [
            "B",
            "/29"
          ],
          [
            "C",
            "/26"
          ],
          [
            "D",
            "/24"
          ]
        ],
        "ans": "C",
        "explain": "Deployments since November 2021 need /26 or larger; /24 works but is not the minimum."
      },
      {
        "q": "Which plan must be enabled on the subscription to use just-in-time VM access?",
        "opts": [
          [
            "A",
            "Defender for Servers Plan 2"
          ],
          [
            "B",
            "Defender for Servers Plan 1"
          ],
          [
            "C",
            "Defender CSPM"
          ],
          [
            "D",
            "Azure Bastion Premium"
          ]
        ],
        "ans": "A",
        "explain": "JIT machine access is a Defender for Servers Plan 2 feature."
      }
    ]
  ],
  "numbers": [
    {
      "concept": "Hyper-V Replica frequency",
      "value": "30 s, 5 min or 15 min",
      "meaning": "How often changes are sent from the primary to the replica server.",
      "exam": "Extended (third-site) replication accepts only 5 or 15 minutes.",
      "source": "https://learn.microsoft.com/windows-server/virtualization/hyper-v/replication-overview"
    },
    {
      "concept": "VHDX maximum size",
      "value": "64 TB",
      "meaning": "Largest VHDX virtual disk; VHD tops out at 2,040 GB.",
      "exam": "A disk above 2 TB means VHDX.",
      "source": "https://learn.microsoft.com/windows-server/virtualization/hyper-v/maximum-scale-limits"
    },
    {
      "concept": "Checkpoints per VM",
      "value": "50",
      "meaning": "Maximum checkpoints for one Hyper-V VM, subject to available storage.",
      "exam": "Checkpoints are not backups; long chains slow disk I/O.",
      "source": "https://learn.microsoft.com/windows-server/virtualization/hyper-v/maximum-scale-limits"
    },
    {
      "concept": "Windows Server 2025 VM scale (generation 2)",
      "value": "2,048 vCPUs / 240 TB RAM",
      "meaning": "Maximum virtual processors and memory for one generation 2 VM on a Windows Server 2025 host.",
      "exam": "Generation 1 VMs stay at 64 vCPUs and 1 TB.",
      "caveat": "The 2,048 vCPU configuration is set with PowerShell only.",
      "source": "https://learn.microsoft.com/windows-server/virtualization/hyper-v/maximum-scale-limits"
    },
    {
      "concept": "Availability set domains",
      "value": "3 fault / 20 update",
      "meaning": "Maximum fault domains and update domains in one availability set.",
      "exam": "Only one update domain is rebooted at a time; the counts cannot change after creation.",
      "caveat": "Some regions allow only 2 managed-disk fault domains.",
      "source": "https://learn.microsoft.com/azure/virtual-machines/availability-set-overview"
    },
    {
      "concept": "VM SLA by deployment",
      "value": "99.95% set / 99.99% zones",
      "meaning": "Connectivity SLA for two or more VMs in an availability set versus across availability zones.",
      "exam": "Need protection from a datacenter outage? Use zones.",
      "source": "https://learn.microsoft.com/azure/virtual-machine-scale-sets/virtual-machine-scale-sets-orchestration-modes"
    },
    {
      "concept": "AzureBastionSubnet size",
      "value": "/26 or larger",
      "meaning": "Minimum prefix for the dedicated Bastion subnet (deployments since November 2021).",
      "exam": "A /27 subnet makes a new Bastion deployment fail.",
      "source": "https://learn.microsoft.com/azure/bastion/configuration-settings"
    },
    {
      "concept": "JIT default maximum access",
      "value": "3 hours",
      "meaning": "Default request window when JIT is enabled from the VM blade (ports 3389 or 22, any source).",
      "exam": "Edit ports, source IPs and time in Defender for Cloud.",
      "source": "https://learn.microsoft.com/azure/defender-for-cloud/enable-just-in-time-access"
    },
    {
      "concept": "Reserved IPs per Azure subnet",
      "value": "5",
      "meaning": "Azure keeps the first four and the last address of every subnet.",
      "exam": "A /29 leaves only 3 usable addresses.",
      "source": "https://learn.microsoft.com/azure/virtual-network/ip-services/private-ip-addresses"
    },
    {
      "concept": "Host caching size limit",
      "value": "Below 4 TiB",
      "meaning": "Host caching (ReadOnly or ReadWrite) works only on disks smaller than 4,096 GiB.",
      "exam": "Large disks and Ultra or Premium SSD v2 disks run with caching None.",
      "source": "https://learn.microsoft.com/azure/virtual-machines/faq-for-disks"
    }
  ],
  "numbersConfused": [
    {
      "a": "Availability set 99.95%",
      "b": "Availability zones 99.99%",
      "tip": "Sets spread VMs over racks inside one datacenter; zones spread them over separate datacenters, hence the higher SLA."
    },
    {
      "a": "Bastion /26",
      "b": "Azure reserved 5 IPs",
      "tip": "/26 is the minimum Bastion subnet size; the five reserved addresses apply to every subnet, Bastion included."
    }
  ],
  "learnLabs": [
    {
      "title": "Manage virtual machines (AZ-802 learning path: Hyper-V and Azure VMs)",
      "url": "https://learn.microsoft.com/training/paths/manage-virtual-machines/"
    },
    {
      "title": "Configure and manage Hyper-V (switches, SET, DHCP guard, nested virtualization)",
      "url": "https://learn.microsoft.com/training/modules/configure-manage-hyper-v/",
      "minutes": 45
    },
    {
      "title": "Enable and enforce just-in-time VM access",
      "url": "https://learn.microsoft.com/training/modules/enable-enforce-just-in-time-vm-access/",
      "minutes": 40
    }
  ],
  "scenarios": [
    [
      "A Hyper-V VM lost network connectivity after a bad IP change made inside the guest. You are signed in to the host as a Hyper-V administrator and know the guest local administrator password. What is the quickest way to fix it?",
      "Use PowerShell Direct: Enter-PSSession -VMName with the guest credentials, then correct the IP configuration. PowerShell Direct uses the VMBus, so the broken guest networking does not matter."
    ],
    [
      "Developers want to run Hyper-V inside a lab VM on a Windows Server 2025 host with Intel CPUs, and the nested VMs must reach the corporate network. What do you configure?",
      "With the VM off, run Set-VMProcessor -ExposeVirtualizationExtensions $true, enable MAC address spoofing on its network adapter (or use NAT inside the VM), and give it static memory because Dynamic Memory does not work while Hyper-V runs inside it."
    ],
    [
      "Fabrikam needs disaster recovery for 20 VMs on a cluster in its main site to a standalone host in a branch that is not domain-joined. Data loss of up to five minutes is acceptable. What should you set up?",
      "Hyper-V Replica with certificate-based (HTTPS) authentication, a 5-minute replication frequency, and the Hyper-V Replica Broker role on the source cluster. Run a test failover to validate."
    ],
    [
      "An Azure VM in an availability set must move to a larger size that Get-AzVMSize does not list. What must you do?",
      "Stop (deallocate) the VM, and if the size is still not available, deallocate all VMs in the availability set; then resize and start them again. Expect a new dynamic public IP and an empty temporary disk."
    ],
    [
      "Security wants no public IPs on Azure VMs, but administrators must still RDP to them from home with only a browser. What do you deploy?",
      "Azure Bastion in a dedicated AzureBastionSubnet of /26 or larger in the VM virtual network (or a peered hub with Standard SKU), then remove the public IPs from the VMs."
    ]
  ],
  "labs": [
    {
      "type": "click-match",
      "id": "ch3-lab-hyperv-features",
      "title": "🎯 Match the Requirement to the Hyper-V Feature",
      "instructions": "Click a requirement, then click the feature that meets it.",
      "categories": [
        "PowerShell Direct",
        "Nested virtualization",
        "GPU partitioning",
        "Hyper-V Replica"
      ],
      "items": [
        {
          "text": "Run commands in a guest that has no network adapter",
          "category": "PowerShell Direct"
        },
        {
          "text": "Copy a file into a guest with Copy-Item -ToSession",
          "category": "PowerShell Direct"
        },
        {
          "text": "Run Hyper-V inside a lab VM",
          "category": "Nested virtualization"
        },
        {
          "text": "Requires ExposeVirtualizationExtensions and MAC address spoofing",
          "category": "Nested virtualization"
        },
        {
          "text": "Share one data-centre GPU between several VMs",
          "category": "GPU partitioning"
        },
        {
          "text": "Live migrate a GPU-accelerated VM on Windows Server 2025",
          "category": "GPU partitioning"
        },
        {
          "text": "Asynchronous copy of a VM to another site every 5 minutes",
          "category": "Hyper-V Replica"
        },
        {
          "text": "Test failover without stopping replication",
          "category": "Hyper-V Replica"
        }
      ]
    },
    {
      "type": "click-order",
      "id": "ch3-lab-azure-resize",
      "title": "🧠 Order the Steps to Resize an Azure VM to an Unavailable Size",
      "instructions": "Put the steps in the order you would perform them.",
      "items": [
        "Run Get-AzVMSize to check sizes on the current cluster",
        "Stop (deallocate) the VM",
        "Set HardwareProfile.VmSize to the new size",
        "Run Update-AzVM",
        "Start the VM"
      ],
      "answer": [
        "Run Get-AzVMSize to check sizes on the current cluster",
        "Stop (deallocate) the VM",
        "Set HardwareProfile.VmSize to the new size",
        "Run Update-AzVM",
        "Start the VM"
      ]
    },
    {
      "type": "fill-blank",
      "id": "ch3-lab-vm-values",
      "title": "✏️ Virtual Machine Values Fill-In",
      "instructions": "Type the missing word or value.",
      "questions": [
        {
          "prompt": "The dedicated Azure Bastion subnet must be named _____.",
          "answer": "AzureBastionSubnet"
        },
        {
          "prompt": "A VHDX virtual disk can be up to _____ TB.",
          "answer": "64"
        },
        {
          "prompt": "Switch Embedded Teaming is created with New-VMSwitch -Enable_____Teaming $true.",
          "answer": "Embedded"
        },
        {
          "prompt": "An availability set can have up to _____ update domains.",
          "answer": "20"
        }
      ]
    }
  ],
  "flashcards": [
    {
      "term": "PowerShell Direct",
      "def": "PowerShell remoting from a Hyper-V host into a local, running Windows guest over the VMBus, using -VMName or -VMId.",
      "notes": "No network or WinRM needed; guest credentials required; host and guest Windows 10 or Server 2016 and later."
    },
    {
      "term": "Enhanced Session Mode",
      "def": "VMConnect session that uses RDP over the VMBus to add clipboard, drive, printer, USB and audio redirection.",
      "notes": "Enable on the host with Set-VMHost -EnableEnhancedSessionMode $true."
    },
    {
      "term": "Integration services",
      "def": "Host-guest services such as heartbeat, shutdown, time sync, KVP, VSS, guest services and PowerShell Direct.",
      "notes": "Must be enabled on the host and running in the guest; Guest Service Interface is off by default."
    },
    {
      "term": "Dynamic Memory",
      "def": "Hyper-V feature that adjusts VM memory between minimum and maximum values based on demand, using buffer and weight.",
      "notes": "Running VM: raise maximum or lower minimum only. Smart Paging covers restart gaps."
    },
    {
      "term": "Nested virtualization",
      "def": "Running Hyper-V inside a Hyper-V VM by exposing virtualization extensions to the guest.",
      "notes": "VM off, Set-VMProcessor -ExposeVirtualizationExtensions, MAC spoofing or NAT for networking."
    },
    {
      "term": "Discrete Device Assignment",
      "def": "Passing an entire PCIe device such as an NVMe drive or GPU to one VM.",
      "notes": "Dismount-VMHostAssignableDevice then Add-VMAssignableDevice; blocks live migration."
    },
    {
      "term": "GPU partitioning",
      "def": "Sharing one physical GPU between VMs, each receiving a dedicated partition via SR-IOV.",
      "notes": "Windows Server 2025 supports live migration of GPU-P VMs."
    },
    {
      "term": "Production checkpoint",
      "def": "Default Hyper-V checkpoint that uses VSS (or Linux file-system freeze) and captures no memory state.",
      "notes": "VM is off after applying; ProductionOnly refuses to fall back to standard."
    },
    {
      "term": "Switch Embedded Teaming",
      "def": "NIC teaming built into the Hyper-V virtual switch, switch-independent, supporting RDMA.",
      "notes": "New-VMSwitch -EnableEmbeddedTeaming $true; replaces LBFO for Hyper-V hosts."
    },
    {
      "term": "Hyper-V Replica Broker",
      "def": "Clustered role that lets a failover cluster act as a Hyper-V Replica source or target.",
      "notes": "Required when the replica server is a cluster."
    },
    {
      "term": "Availability set",
      "def": "Logical group that spreads VMs across up to 3 fault domains and 20 update domains in one datacenter.",
      "notes": "99.95% SLA; set only at VM creation; cannot combine with zones.",
      "learnModule": {
        "title": "Administer and manage Windows Server IaaS VMs remotely",
        "url": "https://learn.microsoft.com/training/modules/administer-manage-windows-server-iaas-virtual-machine-remotely/"
      }
    },
    {
      "term": "Just-in-time VM access",
      "def": "Defender for Servers Plan 2 feature that keeps management ports closed in the NSG and opens them per approved request.",
      "notes": "Default from the VM blade: 3 hours, ports 3389 or 22.",
      "learnModule": {
        "title": "Enable and enforce just-in-time VM access",
        "url": "https://learn.microsoft.com/training/modules/enable-enforce-just-in-time-vm-access/"
      }
    },
    {
      "term": "Azure Bastion",
      "def": "Managed service that provides browser-based RDP and SSH to VMs over TLS without public IPs on the VMs.",
      "notes": "AzureBastionSubnet /26 or larger, no other resources, no UDRs."
    }
  ],
  "quiz": [
    {
      "q": "You must run a script inside a Windows Server 2022 guest that has no network adapter. What should you use from the host?",
      "opts": [
        "Invoke-Command -ComputerName",
        "Invoke-Command -VMName",
        "Enter-PSSession -HostName",
        "Remote Desktop"
      ],
      "ans": 1,
      "topicIdx": 0,
      "exp": "-VMName uses PowerShell Direct over the VMBus; the other options need a network path."
    },
    {
      "q": "Which setting must be applied to a VM adapter so nested guests can reach the physical network without NAT?",
      "opts": [
        "DHCP guard",
        "Router guard",
        "Port mirroring",
        "MAC address spoofing"
      ],
      "ans": 3,
      "topicIdx": 1,
      "exp": "Nested guests use their own MAC addresses, so the outer VM adapter must allow MAC address spoofing."
    },
    {
      "q": "You need to reclaim unused space inside a dynamically expanding VHDX. Which cmdlet should you run?",
      "opts": [
        "Optimize-VHD",
        "Resize-VHD",
        "Convert-VHD",
        "Merge-VHD"
      ],
      "ans": 0,
      "topicIdx": 2,
      "exp": "Optimize-VHD compacts dynamic and differencing disks; Resize-VHD changes the maximum size."
    },
    {
      "q": "A test VM runs a rogue DHCP server. Which adapter setting stops its offers from reaching clients?",
      "opts": [
        "Router guard",
        "DHCP guard",
        "VMQ",
        "Bandwidth management"
      ],
      "ans": 1,
      "topicIdx": 3,
      "exp": "DHCP guard drops DHCP server messages from that VM."
    },
    {
      "q": "Replication between two Hyper-V hosts in untrusted forests must be configured. Which authentication should you use?",
      "opts": [
        "Kerberos over HTTP",
        "NTLM over SMB",
        "Certificate-based over HTTPS",
        "CredSSP"
      ],
      "ans": 2,
      "topicIdx": 4,
      "exp": "Kerberos needs a trust; certificate-based authentication works across untrusted domains and workgroups."
    },
    {
      "q": "Which disk type should host a SQL Server transaction log on an Azure VM with Premium SSD and host caching set correctly?",
      "opts": [
        "Premium SSD with ReadWrite caching",
        "Premium SSD with ReadOnly caching",
        "Standard HDD with ReadOnly caching",
        "Premium SSD with caching None"
      ],
      "ans": 3,
      "topicIdx": 5,
      "exp": "Write-heavy log files should use host caching None."
    },
    {
      "q": "Which deployment gives the highest VM connectivity SLA for a two-VM web tier?",
      "opts": [
        "Two VMs in an availability set",
        "Two VMs in different availability zones",
        "One VM with Premium SSD",
        "Two VMs in the same zone"
      ],
      "ans": 1,
      "topicIdx": 6,
      "exp": "VMs spread across zones have a 99.99% SLA versus 99.95% for an availability set."
    },
    {
      "q": "Which change makes an existing Azure VM a member of an availability set?",
      "opts": [
        "Edit the availability set property on the VM",
        "Resize the VM",
        "Delete the VM and re-create it in the set from its disks",
        "Move the VM to a new resource group"
      ],
      "ans": 2,
      "topicIdx": 6,
      "exp": "A VM can only be placed in an availability set when it is created."
    }
  ],
  "practice": [
    {
      "q": "You manage a Hyper-V host named HV1 that runs Windows Server 2025. A guest VM named APP01 runs Windows Server 2022 and its network adapter is disconnected. You need to run a PowerShell script inside APP01 from HV1. What should you use?",
      "o": [
        "Invoke-Command -ComputerName APP01",
        "Enter-PSSession -VMName APP01 with credentials for APP01",
        "Copy-VMFile followed by Remote Desktop",
        "Enable-PSRemoting on HV1"
      ],
      "a": "B",
      "e": "PowerShell Direct (-VMName) connects over the VMBus, so APP01 needs no network connection; you provide credentials valid inside the guest.",
      "w": {
        "A": "-ComputerName uses WinRM over the network, which APP01 does not have.",
        "C": "Copy-VMFile only copies files, and Remote Desktop needs a network path to APP01.",
        "D": "Remoting settings on the host do not create a path into a disconnected guest."
      }
    },
    {
      "q": "You attempt to use Copy-VMFile to place an installer in a guest VM, and the command fails. PowerShell Direct to the same VM works. What should you do first?",
      "o": [
        "Enable Enhanced Session Mode on the host",
        "Enable MAC address spoofing on the VM adapter",
        "Enable the Guest Service Interface integration service for the VM",
        "Convert the VM disk to VHDX"
      ],
      "a": "C",
      "e": "Copy-VMFile relies on the Guest Service Interface integration service, the only integration service that is turned off by default.",
      "w": {
        "A": "Enhanced Session Mode affects VMConnect sessions, not Copy-VMFile.",
        "B": "MAC address spoofing affects network traffic, which Copy-VMFile does not use.",
        "D": "The disk format has nothing to do with host-to-guest file copy."
      }
    },
    {
      "q": "You plan to run Hyper-V inside a VM named LAB-HV on a host with Intel processors. The nested VMs must obtain addresses from the corporate DHCP server. Which two actions should you perform? (Choose two.)",
      "o": [
        "Run Set-VMProcessor -ExposeVirtualizationExtensions $true while LAB-HV is off",
        "Enable DHCP guard on the LAB-HV adapter",
        "Enable MAC address spoofing on the LAB-HV adapter",
        "Enable Dynamic Memory on LAB-HV"
      ],
      "a": "AC",
      "e": "Exposing the virtualization extensions lets the guest run Hyper-V, and MAC address spoofing lets frames from the nested VMs, which use their own MAC addresses, pass to the physical network.",
      "w": {
        "B": "DHCP guard blocks DHCP server messages from the VM; it does nothing to help nested clients get addresses.",
        "D": "Dynamic Memory does not work while Hyper-V runs in the guest, so you would use static memory."
      }
    },
    {
      "q": "A VM uses Dynamic Memory with Minimum 1 GB, Startup 2 GB and Maximum 4 GB. The VM is running and needs more memory immediately. Which change can you make without shutting the VM down?",
      "o": [
        "Change the startup memory to 4 GB",
        "Disable Dynamic Memory and assign 8 GB",
        "Raise the minimum memory to 2 GB",
        "Raise the maximum memory to 8 GB"
      ],
      "a": "D",
      "e": "On a running VM you can increase the maximum and decrease the minimum; other Dynamic Memory changes need the VM off.",
      "w": {
        "A": "Startup memory can only be changed when the VM is off.",
        "B": "Dynamic Memory cannot be turned on or off while the VM runs.",
        "C": "Raising the minimum is not allowed while running; only lowering it is."
      }
    },
    {
      "q": "A Windows Server 2025 host has two NVIDIA L4 GPUs. Six VMs need GPU acceleration, and the VMs must remain live-migratable to a second host for maintenance. What should you configure?",
      "o": [
        "GPU partitioning on both GPUs",
        "Discrete Device Assignment of each GPU",
        "RemoteFX vGPU",
        "Nested virtualization"
      ],
      "a": "A",
      "e": "GPU partitioning shares each GPU among several VMs, and Windows Server 2025 supports live migration of VMs that use GPU partitions.",
      "w": {
        "B": "DDA gives a whole GPU to one VM, so only two VMs could be served, and assigned devices block live migration.",
        "C": "RemoteFX vGPU was removed from Windows Server years ago and is not an option.",
        "D": "Nested virtualization runs Hyper-V inside a VM and has nothing to do with GPU sharing."
      }
    },
    {
      "q": "A VM has a 200 GB VHDX attached to its SCSI controller and the data volume is almost full. You must add 100 GB with no downtime. What should you do?",
      "o": [
        "Shut down the VM and run Convert-VHD",
        "Run Optimize-VHD, then extend the volume in the guest",
        "Run Resize-VHD with the VM running, then extend the volume in the guest",
        "Move the disk to the IDE controller and run Resize-VHD"
      ],
      "a": "C",
      "e": "A VHDX on a SCSI controller can be expanded online with Resize-VHD; you then extend the partition inside the guest to use the new space.",
      "w": {
        "A": "Convert-VHD changes format or type and needs the disk offline; it does not add capacity on its own.",
        "B": "Optimize-VHD compacts the file but does not increase the virtual disk size.",
        "D": "Disks on the IDE controller cannot be resized while the VM runs."
      }
    },
    {
      "q": "You must ensure that a domain controller VM never receives a checkpoint that includes its memory state. If VSS fails, no checkpoint should be created. Which setting should you configure?",
      "o": [
        "Set-VM -CheckpointType Standard",
        "Set-VM -CheckpointType Production",
        "Set-VM -CheckpointType Disabled",
        "Set-VM -CheckpointType ProductionOnly"
      ],
      "a": "D",
      "e": "ProductionOnly creates VSS-based checkpoints and fails instead of falling back to a standard checkpoint, which would capture memory.",
      "w": {
        "A": "Standard checkpoints capture memory state, which is exactly what must be avoided.",
        "B": "Production falls back to a standard checkpoint when VSS cannot run.",
        "C": "Disabled prevents all checkpoints, but the requirement still allows VSS-based ones."
      }
    },
    {
      "q": "A file server VM needs a 6 TB data disk on a Windows Server 2025 Hyper-V host. Which statement about the virtual hard disk is true?",
      "o": [
        "A VHD file can hold it if it is fixed size",
        "It must be a VHDX file, which supports up to 64 TB",
        "Optimize-VHD can later raise its maximum size",
        "It must be a differencing disk to exceed 2 TB"
      ],
      "a": "B",
      "e": "The VHD format stops at about 2 TB, while VHDX supports virtual disks of up to 64 TB, so a 6 TB disk must be VHDX.",
      "w": {
        "A": "Fixed or dynamic, the VHD format is limited to 2,040 GB.",
        "C": "Optimize-VHD reclaims unused space; Resize-VHD is the cmdlet that changes the maximum size.",
        "D": "Differencing is a disk type, not a way around the format limit; the VHDX format is what matters."
      }
    },
    {
      "q": "You need a virtual switch on a Hyper-V host that lets lab VMs communicate with each other and with the host management OS, but never with the physical network. Which switch type should you create?",
      "o": [
        "Internal",
        "External with AllowManagementOS disabled",
        "Private",
        "External with Switch Embedded Teaming"
      ],
      "a": "A",
      "e": "An internal switch connects VMs to each other and to the host without any physical network adapter.",
      "w": {
        "B": "Any external switch is bound to a physical NIC, so VMs would reach the physical network.",
        "C": "A private switch excludes the host, which must be reachable here.",
        "D": "SET builds an external switch on physical NICs, which reaches the physical network."
      }
    },
    {
      "q": "You are deploying a Windows Server 2025 Hyper-V host with two identical 25 GbE adapters. You need the virtual switch to survive the loss of either adapter and to support RDMA for storage traffic. What should you do?",
      "o": [
        "Create an LBFO team in LACP mode and bind the switch to it",
        "Create the switch with New-VMSwitch -EnableEmbeddedTeaming $true using both adapters",
        "Create two external switches, one per adapter",
        "Enable guest NIC teaming in every VM"
      ],
      "a": "B",
      "e": "Switch Embedded Teaming integrates teaming into the virtual switch and supports RDMA, which is the recommended design for Hyper-V hosts.",
      "w": {
        "A": "An LBFO team cannot be bound to a Hyper-V virtual switch in current Windows Server releases, and LBFO does not support RDMA.",
        "C": "Two separate switches give no automatic failover for a VM attached to one of them.",
        "D": "Guest teaming protects only VMs that are configured for it and does nothing for host RDMA traffic."
      }
    },
    {
      "q": "A firewall appliance VM must team its two virtual adapters inside the guest by using New-NetLbfoTeam. The team creation succeeds but failover does not work. What should you configure on the host?",
      "o": [
        "Set-VMNetworkAdapter -MacAddressSpoofing On",
        "Set-VMNetworkAdapter -RouterGuard On",
        "Set-VMNetworkAdapterVlan -Trunk",
        "Set-VMNetworkAdapter -AllowTeaming On"
      ],
      "a": "D",
      "e": "Guest NIC teaming requires the host to allow teaming on the VM network adapters with the AllowTeaming setting.",
      "w": {
        "A": "MAC spoofing allows arbitrary source MAC addresses, which is broader than needed and does not enable the team.",
        "B": "Router guard blocks router advertisements and does not affect teaming.",
        "C": "Trunk mode controls VLAN tagging and is unrelated to guest team failover."
      }
    },
    {
      "q": "Contoso replicates VMs from a domain-joined Hyper-V cluster in the main office to a workgroup Hyper-V host in a branch. Which two configurations are required? (Choose two.)",
      "o": [
        "Configure the Hyper-V Replica Broker role on the source cluster",
        "Use Kerberos authentication over HTTP",
        "Configure the branch host to accept certificate-based authentication",
        "Set the replication frequency to 30 seconds"
      ],
      "a": "AC",
      "e": "A cluster participates in Hyper-V Replica through the Replica Broker role, and a workgroup host can authenticate only with certificates over HTTPS.",
      "w": {
        "B": "Kerberos requires both servers to be in the same or trusted domains, which a workgroup host is not.",
        "D": "Any supported frequency works; 30 seconds is not a requirement."
      }
    },
    {
      "q": "The primary site of a Hyper-V Replica pair is being shut down for planned power maintenance. You need to move the workload to the replica server with no data loss. What should you perform?",
      "o": [
        "A test failover",
        "A planned failover",
        "An unplanned failover",
        "Remove replication and start the replica VM"
      ],
      "a": "B",
      "e": "A planned failover shuts down the primary VM, sends the remaining changes, starts the replica and can reverse replication, so no data is lost.",
      "w": {
        "A": "A test failover creates a disconnected test copy and leaves production on the primary.",
        "C": "Unplanned failover is for when the primary is unavailable and may lose recent changes.",
        "D": "Removing replication discards the synchronisation of the last changes."
      }
    },
    {
      "q": "An Azure VM runs SQL Server with its data files on one Premium SSD data disk and its transaction logs on another. You need to set host caching to Microsoft recommendations. Which two settings should you configure? (Choose two.)",
      "o": [
        "ReadWrite on the data file disk",
        "ReadOnly on the data file disk",
        "ReadOnly on the log disk",
        "None on the log disk"
      ],
      "a": "BD",
      "e": "Read-heavy SQL Server data files benefit from ReadOnly caching, and write-heavy log files should use None.",
      "w": {
        "A": "ReadWrite is only for applications that manage cached writes themselves and is not the recommendation for SQL Server data files.",
        "C": "ReadOnly gives no benefit to a write-heavy log disk."
      }
    },
    {
      "q": "You need to resize an Azure VM to a size that does not appear in the output of Get-AzVMSize -VMName for that VM. The VM is not in an availability set. What must you do?",
      "o": [
        "Stop (deallocate) the VM, resize it, then start it",
        "Resize it while running; Azure moves it automatically",
        "Redeploy the VM to a new resource group",
        "Detach all data disks before resizing"
      ],
      "a": "A",
      "e": "Sizes missing from that list are not available on the current hardware cluster, so the VM must be deallocated before it can be allocated with the new size.",
      "w": {
        "B": "A running VM can be resized only to sizes available on its current cluster.",
        "C": "Changing resource group does not change the hardware cluster.",
        "D": "Data disks do not need to be detached for a resize."
      }
    },
    {
      "q": "You are designing a two-VM web tier in an Azure region that supports availability zones. The design must survive the loss of an entire datacenter. What should you use?",
      "o": [
        "An availability set with three fault domains",
        "A proximity placement group",
        "Two VMs in different availability zones",
        "Two VMs in one availability set with 20 update domains"
      ],
      "a": "C",
      "e": "Availability zones are physically separate datacenters within a region, so placing the VMs in different zones protects against a datacenter outage.",
      "w": {
        "A": "Fault domains in an availability set are racks within one datacenter.",
        "B": "Proximity placement groups place VMs close together, which reduces resilience.",
        "D": "Update domains protect against planned maintenance, not datacenter loss."
      }
    },
    {
      "q": "You must allow administrators to RDP to Azure VMs only when needed, for a limited time and from the corporate IP range, and keep port 3389 closed the rest of the time. What is required?",
      "o": [
        "Azure Bastion Developer SKU",
        "An Azure Firewall Premium policy",
        "A Network Watcher connection monitor",
        "Microsoft Defender for Servers Plan 2 with JIT enabled on the VMs"
      ],
      "a": "D",
      "e": "Just-in-time access, part of Defender for Servers Plan 2, adds deny rules to the NSG and opens the port only for approved requests with a source IP and time limit.",
      "w": {
        "A": "Bastion removes the need for public RDP but does not open ports on a timed, request basis.",
        "B": "Azure Firewall alone does not provide timed, approved access requests.",
        "C": "Connection monitor measures connectivity and changes no rules."
      }
    },
    {
      "q": "You are deploying Azure Bastion Standard into a virtual network. Which two requirements apply to the subnet? (Choose two.)",
      "o": [
        "It must be named AzureBastionSubnet",
        "It must have a route table that sends traffic to a firewall",
        "It must be /26 or larger",
        "It must also contain the jump-box VM"
      ],
      "a": "AC",
      "e": "Bastion deploys only into a dedicated subnet named AzureBastionSubnet with a prefix of /26 or larger.",
      "w": {
        "B": "User-defined routes are not supported on the Bastion subnet.",
        "D": "The subnet must not contain any other resources."
      }
    }
  ]
};
