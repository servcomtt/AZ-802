'use strict';
// AZ-802 Chapter 7: Monitor and troubleshoot Windows Server environments (skill area 7.0, objectives 7.1-7.3).
// Original content written for this course; facts checked against Microsoft Learn (links per topic).
module.exports = {
  "topics": [
    {
      "title": "Performance Monitor, data collector sets and System Insights",
      "paragraphs": [
        "<strong>Performance Monitor</strong> (perfmon.msc) shows Windows performance counters in real time and replays recorded logs. A counter is written as <code>\\Object(Instance)\\Counter</code>, for example <code>\\Processor(_Total)\\% Processor Time</code>.",
        "Two companion tools help narrow a problem:",
        "<ul class=\"topic-bullets\"><li><strong>Resource Monitor</strong> shows CPU, memory, disk and network use per process right now.</li><li><strong>Reliability Monitor</strong> shows a day-by-day history of application failures, Windows failures and installs.</li></ul>",
        "<h4>Work from a baseline</h4>",
        "A counter value means little on its own. Record a <strong>baseline</strong> while the server works normally, then compare when users complain. Look at the four core resources together: processor, memory, disk and network. A busy disk can be the symptom of a memory shortage (paging), so read counters in context rather than one at a time.",
        "<h4>Data collector sets</h4>",
        "A <strong>data collector set (DCS)</strong> bundles collectors and runs them on a schedule or on demand. Create one under <em>Data Collector Sets &gt; User Defined</em>, either from a template (for example System Performance or System Diagnostics) or manually. Manual sets can contain:",
        "<ul><li><strong>Performance counter</strong> collectors, saved as .blg files (by default under <code>C:\\PerfLogs</code>).</li><li><strong>Event trace data</strong> from ETW providers.</li><li><strong>System configuration information</strong> (registry keys).</li><li>A <strong>Performance Counter Alert</strong> that fires when a counter goes above or below a limit. Alert actions can write an entry to the Microsoft-Windows-Diagnosis-PLA/Operational log, start another data collector set, or run a scheduled task.</li></ul>",
        "The <code>logman</code> command creates, starts and stops the same objects from a script, also against remote servers, which makes it handy for repeatable captures.",
        "<h4>System Insights</h4>",
        "<strong>System Insights</strong> is a predictive analytics feature that runs <strong>locally</strong> on Windows Server 2019 and later, with no cloud dependency. It ships with four capabilities: <strong>CPU capacity forecasting</strong>, <strong>networking capacity forecasting</strong>, <strong>total storage consumption forecasting</strong> and <strong>volume consumption forecasting</strong>. Each capability runs on a schedule (daily by default) and returns a status:",
        "<table><tr><th>Status</th><th>Meaning for forecasting capabilities</th></tr><tr><td>OK</td><td>No capacity problem predicted.</td></tr><tr><td>Warning</td><td>Usage is forecast to exceed capacity within 30 days.</td></tr><tr><td>Critical</td><td>Usage is forecast to exceed capacity within 7 days.</td></tr><tr><td>Error / None</td><td>The capability failed, or there is not enough data yet.</td></tr></table>",
        "Results are also written to the event log, so any tool that watches events can react, and you can attach a remediation script (an action) to a status. Manage it with the <code>*-InsightsCapability*</code> cmdlets or the System Insights tool in Windows Admin Center.",
        "<figure class=\"topic-example\"><div class=\"topic-example-label\">Example</div><p>Contoso's FS1 slows down every afternoon. An administrator creates a DCS that samples processor, memory, disk and network counters every 15 seconds and adds a counter alert that starts a detailed trace when <code>% Processor Time</code> stays high. Meanwhile, System Insights on FS1 reports volume consumption forecasting for D: as Warning, so the team adds capacity before the volume fills within the month.</p></figure>"
      ],
      "keypoint": "Perfmon shows counters, a data collector set records them (plus traces, config and alerts), and System Insights forecasts capacity locally: Warning within 30 days, Critical within 7.",
      "code": "logman create counter FS1-Baseline -c \"\\Processor(_Total)\\% Processor Time\" \"\\Memory\\Available MBytes\" -si 00:00:15 -o C:\\PerfLogs\\FS1-Baseline\nlogman start FS1-Baseline\nlogman create alert FS1-CpuAlert -th \"\\Processor(_Total)\\% Processor Time>90\"\nGet-InsightsCapabilityResult -Name 'Volume consumption forecasting'",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Creates a counter collector that samples CPU and available memory every 15 seconds into a log under C:\\PerfLogs."
        },
        {
          "line": 2,
          "text": "Starts the collection; run logman stop with the same name to end it."
        },
        {
          "line": 3,
          "text": "Creates a performance counter alert that triggers when total CPU use goes above 90%."
        },
        {
          "line": 4,
          "text": "Shows the latest System Insights result (status and forecast) for volume consumption."
        }
      ],
      "learnLinks": [
        {
          "title": "Troubleshoot issues by using Performance Monitor",
          "url": "https://learn.microsoft.com/troubleshoot/windows-server/support-tools/troubleshoot-issues-performance-monitor"
        },
        {
          "title": "logman create alert",
          "url": "https://learn.microsoft.com/windows-server/administration/windows-commands/logman-create-alert"
        },
        {
          "title": "Understanding System Insights capabilities",
          "url": "https://learn.microsoft.com/windows-server/manage/system-insights/understanding-capabilities"
        }
      ]
    },
    {
      "title": "Managing event logs and event forwarding",
      "paragraphs": [
        "Event Viewer groups logs into two sets:",
        "<ul class=\"topic-bullets\"><li><strong>Windows Logs</strong>: Application, Security, Setup, System and Forwarded Events.</li><li><strong>Applications and Services Logs</strong>: per-role and per-feature channels such as DFS Replication, Directory Service or Microsoft-Windows-WindowsUpdateClient/Operational.</li></ul>",
        "Each event has a level (Critical, Error, Warning, Information, Verbose; the Security log uses Audit Success and Audit Failure), a source and an event ID.",
        "<h4>Everyday log management</h4>",
        "<ul><li><strong>Custom views</strong> save a filter (time range, level, event IDs, source, user, computer) across several logs at once, so you can reopen \"all errors from System and Application in the last 24 hours\" with one click.</li><li><strong>Log properties</strong> set the maximum size and what happens when it is full: overwrite as needed, archive the log when full, or do not overwrite. Size the Security log generously on domain controllers.</li><li><strong>Attach a task to an event</strong> to run a program when a specific event is logged.</li><li>Use <code>Get-WinEvent</code> with <code>-FilterHashtable</code> for fast, scriptable queries, and <code>wevtutil</code> to export or clear logs.</li><li>Windows Admin Center's <strong>Events</strong> tool and Server Manager let you review events from several servers without signing in to each one.</li></ul>",
        "<h4>Event subscriptions (Windows Event Forwarding)</h4>",
        "A <strong>collector</strong> server gathers events from <strong>source</strong> computers over WinRM. Forwarded events land in the <strong>Forwarded Events</strong> log by default.",
        "<table><tr><th>Mode</th><th>How it works</th><th>Best for</th></tr><tr><td>Collector initiated</td><td>The collector pulls from a list of sources you name in the subscription.</td><td>A small, fixed set of servers.</td></tr><tr><td>Source initiated</td><td>Sources are told by Group Policy (Configure target Subscription Manager) where to push events.</td><td>Many servers, or servers that change; new members get the setting automatically.</td></tr></table>",
        "Setup in short: run <code>winrm qc</code> on sources (WinRM listener), run <code>wecutil qc</code> on the collector (Windows Event Collector service), create the subscription, and for source-initiated mode configure the Subscription Manager policy. To forward the <strong>Security</strong> log, add the <strong>NETWORK SERVICE</strong> account to the <strong>Event Log Readers</strong> group on the sources. Check health with <code>wecutil gr &lt;subscription&gt;</code>, which lists each source and its state.",
        "<figure class=\"topic-example\"><div class=\"topic-example-label\">Example</div><p>Fabrikam wants failed logons from all 30 domain controllers in one place. A GPO linked to the Domain Controllers OU sets the Subscription Manager URL, starts WinRM and adds NETWORK SERVICE to Event Log Readers. A source-initiated subscription on the collector selects event 4625 from the Security log. When a new DC is promoted, it picks up the GPO and starts forwarding without any change on the collector.</p></figure>"
      ],
      "keypoint": "Custom views filter across logs; subscriptions centralize them. Source-initiated subscriptions scale through Group Policy, and forwarding the Security log needs NETWORK SERVICE in Event Log Readers.",
      "code": "Get-WinEvent -FilterHashtable @{ LogName = 'System','Application'; Level = 1,2; StartTime = (Get-Date).AddDays(-1) }\nwinrm qc -q\nwecutil qc /q\nwecutil gr DC-FailedLogons",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Returns Critical (1) and Error (2) events from the System and Application logs for the last 24 hours."
        },
        {
          "line": 2,
          "text": "On a source computer: configures the WinRM service and listener without prompts."
        },
        {
          "line": 3,
          "text": "On the collector: configures and starts the Windows Event Collector service."
        },
        {
          "line": 4,
          "text": "Shows the runtime status of the subscription, including each source that is or is not forwarding."
        }
      ],
      "learnLinks": [
        {
          "title": "Setting up a source-initiated subscription",
          "url": "https://learn.microsoft.com/windows/win32/wec/setting-up-a-source-initiated-subscription"
        },
        {
          "title": "Manage and monitor Windows Server event logs (training)",
          "url": "https://learn.microsoft.com/training/modules/manage-monitor-event-logs/"
        }
      ]
    },
    {
      "title": "Windows Admin Center, Azure Monitor data collection rules, alerts and VM Insights",
      "paragraphs": [
        "<h4>Monitoring in Windows Admin Center</h4>",
        "Windows Admin Center (WAC) gives a browser view of each server:",
        "<ul class=\"topic-bullets\"><li>The <strong>Overview</strong> page charts CPU, memory and network live.</li><li>Tools such as <strong>Performance Monitor</strong> (saved workspaces of counters), <strong>Events</strong>, <strong>Processes</strong>, <strong>Packetmon</strong> and <strong>System Insights</strong> cover day-to-day monitoring.</li></ul>",
        "WAC has no alert engine of its own: its <strong>Azure Monitor</strong> tool connects the server to Azure and links you to the Azure portal. Any alert rules and email notifications (including the default alerts WAC can offer to set up) are created and evaluated in Azure Monitor, not by WAC.",
        "The WAC Azure Monitor article still describes the older Log Analytics agent (MMA). That agent was <strong>retired on 31 August 2024</strong>. Today, connect on-premises servers with <strong>Azure Arc</strong> and collect data with the <strong>Azure Monitor Agent (AMA)</strong> and <strong>data collection rules</strong>.",
        "<h4>Data collection rules (DCRs)</h4>",
        "A <strong>DCR</strong> tells the Azure Monitor Agent <em>what</em> to collect and <em>where</em> to send it. You <strong>associate</strong> a DCR with machines (Azure VMs or Arc-enabled servers); one machine can have several DCRs and one DCR can serve many machines.",
        "<figure class=\"topic-fig\"><img src=\"quiz_images/learn/dcr-vm.png\" alt=\"Diagram of the Azure Monitor Agent on a virtual machine sending collected data, filtered and transformed by a data collection rule, to a Log Analytics workspace and Azure Monitor Metrics.\" loading=\"lazy\" style=\"display:block;max-width:100%;max-height:560px;width:auto;height:auto;margin:0 auto;border-radius:4px;background:#fff\"><figcaption>The Azure Monitor Agent collects what the associated DCR specifies, and the DCR's transformation and destinations decide where it lands.<br>Image source: <a href=\"https://learn.microsoft.com/azure/azure-monitor/data-collection/data-collection-rule-overview\" target=\"_blank\" rel=\"noopener noreferrer\">Data collection rules in Azure Monitor</a> (Microsoft Learn)</figcaption></figure>",
        "<ul><li><strong>Windows event logs</strong> data source: choose logs and levels, or write XPath queries such as <code>System!*[System[(Level=1 or Level=2 or Level=3)]]</code> to keep only Critical, Error and Warning. Events go to the <code>Event</code> table.</li><li><strong>Performance counters</strong> data source: choose counters and a sample rate. Send them to a Log Analytics workspace (<code>Perf</code> table) and/or to Azure Monitor Metrics.</li><li><strong>Destinations</strong>: usually a Log Analytics workspace.</li></ul>",
        "A good starting point is Critical, Error and Warning events from the System and Application logs, plus a small set of processor, memory, disk and network counters. Collecting everything costs money and hides the signal.",
        "<h4>Alerts</h4>",
        "<table><tr><th>Alert type</th><th>Based on</th><th>Example</th></tr><tr><td>Metric alert</td><td>A platform or guest metric, with a static or dynamic threshold</td><td>Average CPU over 90% for 15 minutes</td></tr><tr><td>Log search alert</td><td>A KQL query over the workspace on a schedule</td><td>More than 5 event ID 4625 in 10 minutes</td></tr><tr><td>Activity log / Resource Health alert</td><td>Control-plane events or resource health</td><td>An Arc-enabled server becomes Disconnected</td></tr></table>",
        "Every alert rule points to an <strong>action group</strong>, which defines who is notified (email, SMS, push, voice) and what runs (webhook, Logic App, Azure Function, runbook).",
        "<h4>VM Insights</h4>",
        "<strong>VM Insights</strong> gives ready-made performance charts for Azure VMs and Arc-enabled servers.",
        "<ul class=\"topic-bullets\"><li>Enabling it deploys AMA and a VM Insights DCR that sends a standard set of performance data to the <code>InsightsMetrics</code> table.</li><li>The optional <strong>processes and dependencies</strong> (Map) feature and its Dependency agent are <strong>deprecated and retire on 30 June 2028</strong>. Microsoft says not to enable Map for new deployments. VM Insights performance monitoring itself is not affected.</li><li>At scale, assign the built-in Azure Policy initiatives (for example <em>Enable Azure Monitor for Hybrid VMs with AMA</em>), so new machines are onboarded automatically.</li></ul>",
        "<figure class=\"topic-example\"><div class=\"topic-example-label\">Example</div><p>Contoso connects 120 branch servers with Azure Arc. A Policy initiative installs AMA and associates a DCR that collects System and Application errors and warnings plus core counters into one workspace. A log search alert on the <code>Heartbeat</code> table and a metric alert on CPU both use an action group that emails the operations team.</p></figure>"
      ],
      "keypoint": "AMA plus a DCR decides what is collected and where it goes; alerts (metric, log search, activity/Resource Health) notify through action groups; VM Insights adds standard performance views and an optional dependency map.",
      "learnLinks": [
        {
          "title": "Collect data from virtual machines with Azure Monitor",
          "url": "https://learn.microsoft.com/azure/azure-monitor/vm/monitor-virtual-machine-data-collection"
        },
        {
          "title": "Monitor and set alerts for Azure Arc-enabled servers",
          "url": "https://learn.microsoft.com/azure/azure-arc/servers/cloud-native/monitor-alerts"
        },
        {
          "title": "Enable VM insights by using Azure Policy",
          "url": "https://learn.microsoft.com/azure/azure-monitor/vm/vminsights-enable-policy"
        }
      ]
    },
    {
      "title": "Troubleshooting connectivity, name resolution and the Time service",
      "paragraphs": [
        "<h4>Connectivity: work up the stack</h4>",
        "<ol><li><strong>IP configuration</strong>: <code>ipconfig /all</code> or <code>Get-NetIPConfiguration</code>. Look for an APIPA 169.254.x.x address (DHCP failed), a wrong mask or gateway, or wrong DNS servers.</li><li><strong>Reachability</strong>: <code>Test-NetConnection</code> pings and, with <code>-Port</code>, tests a TCP port; <code>-TraceRoute</code> or <code>pathping</code> shows where packets stop. Check the routing table with <code>route print</code> or <code>Get-NetRoute</code>.</li><li><strong>Firewalls</strong>: Windows Defender Firewall rules on both ends, and network security groups for Azure VMs.</li><li><strong>Packet level</strong>: <strong>Packet Monitor</strong> (<code>pktmon</code>) is built into Windows Server 2019 and later. Add filters, start a capture, reproduce the problem, then read the counters and convert the log with <code>pktmon etl2txt</code> or <code>etl2pcap</code>. It also reports where in the stack a packet was dropped. WAC has a Packetmon tool for the same job.</li><li><strong>Azure networks</strong>: <strong>Azure Network Watcher</strong> diagnoses virtual network problems, such as which NSG rule blocks a flow.</li></ol>",
        "<h4>Name resolution</h4>",
        "<ul><li><code>Resolve-DnsName</code> (or <code>nslookup</code>) queries DNS directly and shows which server answered. Query SRV records such as <code>_ldap._tcp.dc._msdcs.&lt;domain&gt;</code> when clients cannot find a domain controller.</li><li>Stale answers come from the client cache: clear it with <code>Clear-DnsClientCache</code> or <code>ipconfig /flushdns</code>. Re-register a server's records with <code>ipconfig /registerdns</code>.</li><li>Check the hosts file, the DNS suffix search list and the forwarders or conditional forwarders on the DNS server. On a DC, <code>dcdiag /test:dns</code> checks DNS health for AD.</li></ul>",
        "<h4>The Windows Time service (W32Time)</h4>",
        "In a domain, time follows the hierarchy:",
        "<ul class=\"topic-bullets\"><li>Members sync with a domain controller.</li><li>DCs sync with their domain's <strong>PDC emulator</strong>.</li><li>PDC emulators follow the domain hierarchy up to the <strong>forest root PDC emulator</strong>. Only that server should take time from an external or hardware source. If the forest root PDC is still set to use the domain hierarchy, W32Time logs event ID 12.</li></ul>",
        "Time matters because <strong>Kerberos tolerates a default skew of only 5 minutes</strong>. Larger differences break logons and AD replication (for example error 1398, ERROR_TIME_SKEW).",
        "<ul><li><code>w32tm /query /status</code> and <code>/query /source</code>: where does this machine get its time, and when did it last sync?</li><li><code>w32tm /monitor</code> compares the DCs in a domain; <code>w32tm /stripchart /computer:&lt;source&gt;</code> measures the offset to one source.</li><li><code>w32tm /resync</code> forces an immediate sync.</li><li>On the forest root PDC: <code>w32tm /config /manualpeerlist:&lt;peers&gt; /syncfromflags:manual /reliable:yes /update</code>.</li><li>Microsoft recommends limiting how far a computer will jump: the <strong>MaxPosPhaseCorrection</strong> and <strong>MaxNegPhaseCorrection</strong> settings (48 hours suggested for DCs) stop a badly wrong clock from spreading.</li><li>For virtualized DCs, decide whether the Hyper-V time provider (VMICTimeProvider) or the domain hierarchy is the source.</li></ul>",
        "<figure class=\"topic-example\"><div class=\"topic-example-label\">Example</div><p>After a host failure, a Contoso DC VM restarts with a clock 9 minutes fast. Users authenticated by that DC get Kerberos errors. <code>w32tm /monitor</code> shows the offset; the admin confirms the VM's time source, runs <code>w32tm /resync</code>, and the errors stop.</p></figure>"
      ],
      "keypoint": "Troubleshoot bottom up: IP config, reach, port, firewall, packets. For names, query DNS directly and flush the cache. For time, follow the hierarchy to the forest root PDC; Kerberos allows 5 minutes of skew.",
      "code": "Test-NetConnection -ComputerName dc1.contoso.com -Port 389\nResolve-DnsName -Name _ldap._tcp.dc._msdcs.contoso.com -Type SRV\npktmon filter add -i 10.0.0.10 -p 445\npktmon start -c\nw32tm /query /status",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Tests name resolution, ping and the LDAP TCP port 389 to a domain controller in one command."
        },
        {
          "line": 2,
          "text": "Looks up the SRV records that clients use to locate domain controllers."
        },
        {
          "line": 3,
          "text": "Adds a Packet Monitor filter for traffic to or from 10.0.0.10 on port 445."
        },
        {
          "line": 4,
          "text": "Starts packet capture and counters; reproduce the issue, then run pktmon stop."
        },
        {
          "line": 5,
          "text": "Shows the current time source, stratum and last successful sync."
        }
      ],
      "learnLinks": [
        {
          "title": "Troubleshoot on-premises and hybrid networking (training)",
          "url": "https://learn.microsoft.com/training/modules/troubleshoot-premises-hybrid-networking/"
        },
        {
          "title": "Packet Monitor (Pktmon)",
          "url": "https://learn.microsoft.com/windows-server/networking/technologies/pktmon/pktmon"
        },
        {
          "title": "Configure the Windows Time service against a large time offset",
          "url": "https://learn.microsoft.com/troubleshoot/windows-server/active-directory/configure-w32ime-against-huge-time-offset"
        }
      ]
    },
    {
      "title": "Troubleshooting Windows Update, performance and storage",
      "paragraphs": [
        "<h4>Windows Update</h4>",
        "The Windows Update client writes <strong>ETW traces</strong>, not a readable text log. Run <code>Get-WindowsUpdateLog</code> to merge them into a static WindowsUpdate.log (on the desktop by default); run it again to see newer entries. Other sources:",
        "<ul><li><code>%windir%\\Logs\\CBS\\CBS.log</code>: the servicing stack's view of installing the update.</li><li>Event log <strong>Microsoft-Windows-WindowsUpdateClient/Operational</strong>.</li><li><code>C:\\Windows\\SoftwareDistribution\\ReportingEvents.log</code> and the DISM log.</li></ul>",
        "<table><tr><th>Error</th><th>Typical cause</th><th>First fix</th></tr><tr><td>0x80070070</td><td>Not enough disk space for the download</td><td>Free space on the system drive</td></tr><tr><td>0x80070005</td><td>Access denied to WinSxS, SoftwareDistribution or servicing registry keys</td><td>Repair permissions; check antivirus or policy locks</td></tr><tr><td>0x80072F8F</td><td>TLS or certificate validation failed</td><td>Check the clock (<code>w32tm /resync</code>), root certificates and TLS 1.2; check the proxy with <code>netsh winhttp show proxy</code></td></tr></table>",
        "For machines managed by <strong>Azure Update Manager</strong>:",
        "<ul class=\"topic-bullets\"><li>Periodic assessment checks for updates every 24 hours when enabled.</li><li>Arc-enabled servers need their subscription registered to the <strong>Microsoft.Compute</strong> resource provider for assessment data.</li><li>The Windows OS update extension must be in the Succeeded state. If not, remove it and trigger an on-demand assessment to reinstall it.</li><li>Its logs are under <code>C:\\ProgramData\\GuestConfig\\extension_logs\\Microsoft.SoftwareUpdateManagement.WindowsOsUpdateExtension</code> (WindowsUpdateExtension.log).</li><li>A scheduled run that does not have enough time left in the maintenance window skips installation and reports that the window was exceeded; lengthen the window.</li></ul>",
        "<h4>Performance issues</h4>",
        "Compare against the baseline and identify the resource that is saturated before you change anything. Useful starting counters:",
        "<ul class=\"topic-bullets\"><li>Processor: <code>% Processor Time</code>, <code>Processor Queue Length</code></li><li>Memory: <code>Available MBytes</code>, <code>Pages/sec</code></li><li>Disk: <code>Avg. Disk sec/Read</code> and <code>/Write</code>, <code>Current Disk Queue Length</code></li><li>Network: <code>Bytes Total/sec</code>, <code>Output Queue Length</code></li></ul>",
        "Resource Monitor then names the process responsible. For a problem that appears only at certain times, schedule a DCS (or <code>logman</code> remotely) and collect for a full business day.",
        "<h4>Storage issues</h4>",
        "Check health from the bottom up: <code>Get-PhysicalDisk</code> (HealthStatus, OperationalStatus), then <code>Get-VirtualDisk</code> with <strong>DetachedReason</strong>, then the volume.",
        "<ul><li><strong>Detached, By Policy</strong>: an admin took it offline or it requires manual attach. Bring it online (<code>Connect-VirtualDisk</code>) and, for non-clustered spaces, set <code>IsManualAttach</code> to false.</li><li><strong>Degraded / Incomplete</strong> (Warning): a copy of the data is missing. Reconnect or replace the drive; Storage Spaces Direct repairs automatically, while standalone spaces need <code>Repair-VirtualDisk</code>. Follow progress with <code>Get-StorageJob</code>.</li><li><strong>Suboptimal</strong>: data is unevenly spread; run <code>Optimize-StoragePool</code>.</li><li><strong>Detached, Majority Disks Unhealthy</strong>: too many drives are missing or failed. Bring everything back online first; if more copies failed than exist, restore from backup.</li></ul>",
        "<figure class=\"topic-example\"><div class=\"topic-example-label\">Example</div><p>A Fabrikam server shows Volume2 as Warning with <code>{Degraded, Incomplete}</code>. Get-PhysicalDisk reports one drive as Lost Communication. After the drive is reseated, <code>Repair-VirtualDisk</code> starts a job, <code>Get-StorageJob</code> tracks it to 100%, and Volume2 returns to Healthy.</p></figure>"
      ],
      "keypoint": "Get-WindowsUpdateLog turns ETW traces into WindowsUpdate.log; CBS.log covers installation. Fix performance by finding the saturated resource first. For Storage Spaces, read HealthStatus, OperationalStatus and DetachedReason, repair, and watch Get-StorageJob.",
      "code": "Get-WindowsUpdateLog\nGet-VirtualDisk | Select-Object FriendlyName, HealthStatus, OperationalStatus, DetachedReason\nRepair-VirtualDisk -FriendlyName 'Volume2'\nGet-StorageJob",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Merges the Windows Update ETW traces into a readable WindowsUpdate.log file."
        },
        {
          "line": 2,
          "text": "Lists every storage space with its health, operational state and the reason it is detached, if any."
        },
        {
          "line": 3,
          "text": "Starts rebuilding redundancy for the degraded virtual disk onto healthy drives in the pool."
        },
        {
          "line": 4,
          "text": "Shows long-running storage jobs, such as the repair, with their progress."
        }
      ],
      "learnLinks": [
        {
          "title": "Windows Update log files",
          "url": "https://learn.microsoft.com/windows/deployment/update/windows-update-logs"
        },
        {
          "title": "Troubleshoot known issues with Azure Update Manager",
          "url": "https://learn.microsoft.com/azure/update-manager/troubleshoot"
        },
        {
          "title": "Storage Spaces and Storage Spaces Direct health and operational states",
          "url": "https://learn.microsoft.com/windows-server/storage/storage-spaces/storage-spaces-states"
        }
      ]
    },
    {
      "title": "Troubleshooting VM and Azure Arc extensions and disk encryption",
      "paragraphs": [
        "<h4>Extensions on Azure VMs</h4>",
        "Extensions on an Azure VM are installed by the <strong>Azure VM Guest Agent</strong>. When an extension fails, check that the agent is Ready and read the extension's provisioning state in the portal (<em>Extensions + applications</em>) or with <code>Get-AzVM -Status</code>. Boot diagnostics (screenshot and serial log), the serial console and Run Command help when you cannot sign in. A common fix is to remove the failed extension and deploy it again.",
        "<h4>Extensions on Azure Arc-enabled servers</h4>",
        "On Arc-enabled servers the <strong>Azure Connected Machine agent</strong> runs the extension service. Work through it in order:",
        "<ol><li><code>azcmagent show</code>: is the agent Connected, and are its services (Hybrid Instance Metadata Service, guest configuration and extension services) running? Azure Arc Proxy can be ignored if unused.</li><li><code>azcmagent check</code>: can the server reach the required Azure Arc endpoints (it reports DNS, proxy and private endpoint use)?</li><li>Retry: an extension that is not <strong>Succeeded</strong> should be removed (<code>Remove-AzConnectedMachineExtension</code>) and installed again.</li><li>Read the logs, or collect them all with <code>azcmagent logs --full</code>.</li></ol>",
        "<table><tr><th>Log</th><th>Location (Windows)</th></tr><tr><td>Agent heartbeat and identity (HIMDS)</td><td><code>%ProgramData%\\AzureConnectedMachineAgent\\Log\\himds.log</code></td></tr><tr><td>azcmagent command history</td><td><code>%ProgramData%\\AzureConnectedMachineAgent\\Log\\azcmagent.log</code></td></tr><tr><td>Extension manager (download, install, verify)</td><td><code>%ProgramData%\\GuestConfig\\ext_mgr_logs\\gc_ext.log</code></td></tr><tr><td>Individual extension logs</td><td><code>%ProgramData%\\GuestConfig\\extension_logs\\</code></td></tr><tr><td>Extension settings and status files</td><td><code>C:\\Packages\\Plugins</code></td></tr></table>",
        "A server that stays disconnected for a long time risks its managed identity certificate. The certificate is valid for 90 days and the agent renews it when 45 days or fewer remain, so reconnect long-disconnected servers before it expires, and create a <strong>Resource Health alert</strong> to hear about disconnections early.",
        "<h4>Disk encryption issues</h4>",
        "<ul><li><strong>BitLocker on Windows Server</strong>: <code>manage-bde -status</code> shows protection status, encryption percentage and protectors. Unexpected recovery prompts usually follow firmware, boot order or TPM changes; suspend protection (<code>Suspend-BitLocker</code> or <code>manage-bde -protectors -disable</code>) before planned firmware updates. Recovery keys must have been backed up to AD DS or Microsoft Entra ID beforehand (see chapter 5).</li><li><strong>Azure Disk Encryption (ADE)</strong> uses BitLocker inside the VM with keys in Azure Key Vault. Failures usually trace to prerequisites: a supported VM size and OS, network access to Key Vault and Microsoft Entra endpoints, Group Policy that allows the BitLocker settings ADE needs, and a key vault enabled for disk encryption.</li><li><strong>ADE is scheduled for retirement on 15 September 2028.</strong> After that date ADE-encrypted disks will fail to unlock after a reboot. Use <strong>encryption at host</strong> for new VMs and migrate existing ones; there is no in-place conversion, so migration means new disks and a new VM. Verify with the VM's <code>securityProfile.encryptionAtHost</code> property and check that the VM size supports it.</li></ul>",
        "<figure class=\"topic-example\"><div class=\"topic-example-label\">Example</div><p>The Azure Monitor Agent extension on Contoso's Arc-enabled server SRV12 shows Failed. <code>azcmagent show</code> reports all services running, but <code>azcmagent check</code> shows one endpoint failing through the proxy. After the proxy allow list is fixed, the admin removes the extension, deploys it again, and gc_ext.log shows a clean install.</p></figure>"
      ],
      "keypoint": "Arc extension triage: azcmagent show, azcmagent check, remove and reinstall, read gc_ext.log and extension_logs. ADE retires on 15 September 2028; move to encryption at host by rebuilding, not converting.",
      "code": "azcmagent show\nazcmagent check\nazcmagent logs --full --output C:\\Temp\\arc-logs.zip\nRemove-AzConnectedMachineExtension -Name 'AzureMonitorWindowsAgent' -ResourceGroupName 'rg-arc' -MachineName 'SRV12'\nmanage-bde -status C:",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Shows the agent connection status and whether its dependent services are running."
        },
        {
          "line": 2,
          "text": "Tests connectivity to the required Azure Arc endpoints, including proxy and private link use."
        },
        {
          "line": 3,
          "text": "Collects all agent and extension logs into one ZIP file for analysis or support."
        },
        {
          "line": 4,
          "text": "Removes the failed extension from the Arc-enabled server so it can be deployed again."
        },
        {
          "line": 5,
          "text": "Shows BitLocker status, encryption percentage and key protectors for drive C:."
        }
      ],
      "learnLinks": [
        {
          "title": "Troubleshoot Azure Arc-enabled servers VM extension issues",
          "url": "https://learn.microsoft.com/azure/azure-arc/servers/troubleshoot-vm-extensions"
        },
        {
          "title": "azcmagent check",
          "url": "https://learn.microsoft.com/azure/azure-arc/servers/azcmagent-check"
        },
        {
          "title": "Azure Disk Encryption troubleshooting guide",
          "url": "https://learn.microsoft.com/azure/virtual-machines/windows/disk-encryption-troubleshooting"
        }
      ]
    },
    {
      "title": "Recovering AD DS: Recycle Bin, DSRM and SYSVOL",
      "paragraphs": [
        "<h4>Active Directory Recycle Bin</h4>",
        "The Recycle Bin keeps a deleted object with <strong>all</strong> its attributes (including group memberships) for the <strong>deleted object lifetime</strong>, which defaults to the tombstone lifetime: 180 days in forests created on Windows Server 2003 SP1 or later. Key facts:",
        "<ul><li>It needs a forest functional level of Windows Server 2008 R2 or higher.</li><li>Enabling it is <strong>irreversible</strong>: <code>Enable-ADOptionalFeature 'Recycle Bin Feature' -Scope ForestOrConfigurationSet -Target &lt;forest&gt;</code>, or one click in Active Directory Administrative Center (ADAC).</li><li>Objects deleted <strong>before</strong> it was enabled cannot be restored from it.</li><li>Restore in ADAC from the <strong>Deleted Objects</strong> container, or with <code>Get-ADObject -IncludeDeletedObjects ... | Restore-ADObject</code>. Restore a deleted OU before the objects that were inside it.</li></ul>",
        "Without the Recycle Bin, a tombstone can be reanimated (for example with Ldp.exe), but most attributes are lost, so an authoritative restore from backup is usually the better choice.",
        "<h4>Directory Services Restore Mode (DSRM) and authoritative restore</h4>",
        "DSRM starts a domain controller with AD DS offline so you can restore or repair the database (ntds.dit). Sign in with the <strong>DSRM administrator</strong> account (reset its password with <code>ntdsutil \"set dsrm password\"</code>). To boot into DSRM, run <code>bcdedit /set safeboot dsrepair</code> and restart; afterwards run <code>bcdedit /deletevalue safeboot</code>.",
        "<ul><li>A system state restore is <strong>nonauthoritative</strong> by default: the DC comes back with old data and replication brings it up to date, so deleted objects stay deleted.</li><li>To bring back deleted objects, after the restore and before restarting normally, run <code>ntdsutil \"authoritative restore\" \"restore object &lt;DN&gt;\"</code> (or <code>restore subtree</code>). Ntdsutil raises the version numbers of the restored objects (by 100,000 by default; use <code>verinc</code> for a higher value) so they win replication.</li><li>Ntdsutil writes text and <strong>LDF</strong> files for back-links. After a normal restart and replication, import the LDF with <code>ldifde</code> to restore <strong>group memberships</strong>.</li><li>For maintenance that only needs the database offline (such as offline defragmentation), you can stop the <strong>Active Directory Domain Services</strong> service instead of rebooting into DSRM (restartable AD DS).</li></ul>",
        "<h4>Recovering SYSVOL (DFS Replication)</h4>",
        "SYSVOL replicates with DFSR. You control it through attributes of the <em>SYSVOL Subscription</em> object of each DC (in ADSI Edit, under CN=DFSR-LocalSettings of the DC's computer object):",
        "<table><tr><th>Type</th><th>When</th><th>What you do</th></tr><tr><td>Nonauthoritative (D2)</td><td>One DC has a bad or out-of-date SYSVOL</td><td>On that DC set msDFSR-Enabled=FALSE, replicate AD, run <code>dfsrdiag pollad</code> (event 4114), then set it back to TRUE and poll again; it pulls a fresh copy (events 4614 and 4604).</td></tr><tr><td>Authoritative (D4)</td><td>SYSVOL is damaged everywhere and one DC has the good copy</td><td>Stop DFSR on all DCs. On the good DC (preferably the PDC emulator) set msDFSR-Enabled=FALSE and msDFSR-options=1; on the others set msDFSR-Enabled=FALSE. Replicate AD, start DFSR on the good DC, set it to TRUE and poll (event 4602). Then start DFSR on the others, set TRUE and poll.</td></tr></table>",
        "When you restore a DC's system state from backup, <code>wbadmin start systemstaterecovery -authsysvol</code> marks the restored SYSVOL as authoritative.",
        "<figure class=\"topic-example\"><div class=\"topic-example-label\">Example</div><p>An administrator at Fabrikam deletes the Sales OU with 40 users. The Recycle Bin has been on for two years, so a helpdesk lead opens ADAC, restores the Sales OU from Deleted Objects, then restores its child objects. Users sign in again with the same passwords and group memberships, and nobody touches a backup.</p></figure>"
      ],
      "keypoint": "Recycle Bin: full attributes, irreversible, Windows Server 2008 R2 forest level, nothing deleted before enabling. Otherwise use DSRM with a system state restore plus ntdsutil authoritative restore and an LDF import. SYSVOL: D2 for one DC, D4 when all copies are bad.",
      "code": "Enable-ADOptionalFeature -Identity 'Recycle Bin Feature' -Scope ForestOrConfigurationSet -Target 'contoso.com'\nGet-ADObject -Filter 'Name -like \"Sales*\"' -IncludeDeletedObjects | Restore-ADObject\nbcdedit /set safeboot dsrepair\nntdsutil \"authoritative restore\" \"restore subtree OU=Sales,DC=contoso,DC=com\" q q",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Turns on the AD Recycle Bin for the forest; this cannot be undone."
        },
        {
          "line": 2,
          "text": "Finds deleted objects whose name starts with Sales (the OU first) and restores them with all attributes."
        },
        {
          "line": 3,
          "text": "Sets the DC to start in Directory Services Restore Mode at the next restart."
        },
        {
          "line": 4,
          "text": "In DSRM after a system state restore: marks the whole Sales OU subtree as authoritative so it replicates out."
        }
      ],
      "learnLinks": [
        {
          "title": "Active Directory Recycle Bin",
          "url": "https://learn.microsoft.com/windows-server/identity/ad-ds/get-started/adac/active-directory-recycle-bin"
        },
        {
          "title": "Restore deleted accounts and groups in Active Directory",
          "url": "https://learn.microsoft.com/troubleshoot/windows-server/active-directory/retore-deleted-accounts-and-groups-in-ad"
        },
        {
          "title": "Force authoritative and nonauthoritative synchronization for DFSR-replicated SYSVOL",
          "url": "https://learn.microsoft.com/troubleshoot/windows-server/group-policy/force-authoritative-non-authoritative-synchronization"
        }
      ]
    },
    {
      "title": "Troubleshooting AD replication, Kerberos and secure channels",
      "paragraphs": [
        "<h4>AD DS health and replication</h4>",
        "Start with the big picture, then drill down:",
        "<ul><li><code>repadmin /replsummary</code>: largest replication delta and failure count per DC.</li><li><code>repadmin /showrepl &lt;DC&gt;</code>: inbound partners, last success and the error for each partition.</li><li><code>repadmin /syncall /AdeP</code>: push replication across sites to test a fix.</li><li><code>repadmin /showobjmeta</code>: per-attribute version history of one object (who changed what, where).</li><li><code>dcdiag</code> (for example <code>/test:replications</code>, <code>/test:dns</code>, <code>/test:CheckSecurityError</code>): overall DC health. <code>Get-ADReplicationFailure</code> gives the same data in PowerShell.</li></ul>",
        "<table><tr><th>Symptom</th><th>Usual cause</th></tr><tr><td>Error 1722 (RPC server unavailable)</td><td>Name resolution, network path or firewall between the DCs</td></tr><tr><td>Error 5 (access denied) or 1398 (time skew)</td><td>Clock difference above the Kerberos limit, or a broken DC secure channel</td></tr><tr><td>Error 8606 with event 1988</td><td><strong>Lingering objects</strong>: objects deleted elsewhere that survived on a DC that was offline longer than the tombstone lifetime</td></tr></table>",
        "For lingering objects, keep <strong>strict replication consistency</strong> enabled (it is what blocks them), identify a good reference DC, and remove them with <code>repadmin /removelingeringobjects</code> or the Lingering Object Liquidator tool. Never just raise the tombstone lifetime or disable strict mode to make the error go away.",
        "<h4>Kerberos and authentication</h4>",
        "<ul><li><code>klist</code> lists the tickets of the current logon session; <code>klist purge</code> clears them so the next attempt requests fresh tickets.</li><li><strong>Service principal names (SPNs)</strong> map a service to the account that runs it. <code>setspn -L &lt;account&gt;</code> lists an account's SPNs; <code>setspn -Q &lt;SPN&gt;</code> finds which account holds an SPN; <code>setspn -X</code> searches for duplicates; <code>setspn -S</code> adds an SPN after checking for duplicates, and <code>setspn -D</code> removes one.</li><li>A missing SPN gives KDC_ERR_S_PRINCIPAL_UNKNOWN; a duplicate gives KDC_ERR_PRINCIPAL_NOT_UNIQUE or KRB_AP_ERR_MODIFIED, because the ticket may be encrypted for the wrong account.</li><li>Check time first: the default maximum skew is 5 minutes.</li></ul>",
        "<h4>Secure channel and computer account trust</h4>",
        "Every domain member keeps a machine account password that it shares with the domain. If the two drift apart:",
        "<ul class=\"topic-bullets\"><li>Users see <em>\"The trust relationship between this workstation and the primary domain failed\"</em>.</li><li>NETLOGON logs event 3210.</li><li><code>nltest /sc_query:&lt;domain&gt;</code> returns access denied.</li></ul>",
        "Common causes: the VM was reverted to an old checkpoint, the computer was reimaged with the same name, a DC was restored from an old backup, or the computer account was reset or deleted.",
        "Fix it without rejoining: sign in with a local administrator and run <code>Test-ComputerSecureChannel -Repair -Credential (Get-Credential)</code>, or <code>Reset-ComputerMachinePassword</code>, or <code>netdom resetpwd /server:&lt;DC&gt; /userd:&lt;domain\\user&gt; /passwordd:*</code>. If the computer account was deleted, restore it from the Recycle Bin or rejoin the domain.",
        "<figure class=\"topic-example\"><div class=\"topic-example-label\">Example</div><p>Contoso's web app on WEB01 runs under svc-web. After a second server was built, users get Kerberos failures. <code>setspn -Q HTTP/portal.contoso.com</code> shows the SPN on both svc-web and the new server's computer account. Removing it from the computer account with <code>setspn -D</code> and running <code>klist purge</code> on a test client restores Kerberos logons.</p></figure>"
      ],
      "keypoint": "repadmin and dcdiag find replication faults; 8606 plus event 1988 means lingering objects. Kerberos needs unique SPNs and under 5 minutes of skew. A broken trust relationship is a machine password mismatch: repair it with Test-ComputerSecureChannel -Repair or Reset-ComputerMachinePassword.",
      "code": "repadmin /replsummary\nrepadmin /showrepl DC2\nsetspn -Q HTTP/portal.contoso.com\nnltest /sc_query:contoso.com\nTest-ComputerSecureChannel -Repair -Credential (Get-Credential)",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Summarizes replication health for every DC: largest delta and number of failures."
        },
        {
          "line": 2,
          "text": "Shows inbound replication partners of DC2 with the last result for each naming context."
        },
        {
          "line": 3,
          "text": "Finds which accounts hold the HTTP SPN; more than one result means a duplicate."
        },
        {
          "line": 4,
          "text": "Shows the state of this computer’s secure channel to a DC in contoso.com."
        },
        {
          "line": 5,
          "text": "Resets the machine account password with a domain account so the secure channel works again."
        }
      ],
      "learnLinks": [
        {
          "title": "Active Directory replication error 8606",
          "url": "https://learn.microsoft.com/troubleshoot/windows-server/active-directory/replication-error-8606"
        },
        {
          "title": "Kerberos KDC_ERR_S_PRINCIPAL_UNKNOWN or KDC_ERR_PRINCIPAL_NOT_UNIQUE",
          "url": "https://learn.microsoft.com/troubleshoot/windows-server/windows-security/kerberos-error-kdc-err-s-principal-unknown-or-not-unique"
        },
        {
          "title": "Broken trust relationship due to secure channel issues",
          "url": "https://learn.microsoft.com/troubleshoot/windows-server/windows-security/broken-trust-relationship-domain-joined-device-its-domain-secure-channel-issues"
        }
      ]
    }
  ],
  "knowledgeChecks": [
    [
      {
        "q": "A Performance Counter Alert in a data collector set fires. Which action can it take directly?",
        "opts": [
          [
            "A",
            "Restart the server"
          ],
          [
            "B",
            "Start another data collector set"
          ],
          [
            "C",
            "Open a support ticket with Microsoft"
          ],
          [
            "D",
            "Send an Azure Monitor alert"
          ]
        ],
        "ans": "B",
        "explain": "Alert actions are: log an entry in the Diagnosis-PLA log, start a data collector set, or run a scheduled task."
      },
      {
        "q": "System Insights reports volume consumption forecasting as Critical. What does that mean?",
        "opts": [
          [
            "A",
            "The volume is already full"
          ],
          [
            "B",
            "The capability failed to run"
          ],
          [
            "C",
            "Usage is forecast to exceed capacity within 30 days"
          ],
          [
            "D",
            "Usage is forecast to exceed capacity within 7 days"
          ]
        ],
        "ans": "D",
        "explain": "Warning means within 30 days; Critical means within 7 days."
      }
    ],
    [
      {
        "q": "You forward the Security log from member servers to a collector. Events from the Security log never arrive, but System events do. What is most likely missing?",
        "opts": [
          [
            "A",
            "NETWORK SERVICE in the Event Log Readers group on the sources"
          ],
          [
            "B",
            "The Windows Event Collector service on the sources"
          ],
          [
            "C",
            "A custom view on the collector"
          ],
          [
            "D",
            "TCP 445 open on the collector"
          ]
        ],
        "ans": "A",
        "explain": "The forwarding service runs as NETWORK SERVICE and needs Event Log Readers membership to read the Security log."
      },
      {
        "q": "Which subscription type should you use so that newly deployed servers start forwarding events without changes on the collector?",
        "opts": [
          [
            "A",
            "Collector initiated"
          ],
          [
            "B",
            "Pull mode with a list of computers"
          ],
          [
            "C",
            "Source initiated, configured by Group Policy"
          ],
          [
            "D",
            "A data collector set with event trace data"
          ]
        ],
        "ans": "C",
        "explain": "Source-initiated subscriptions get the Subscription Manager address from Group Policy, so new sources join automatically."
      }
    ],
    [
      {
        "q": "What defines which Windows event logs and performance counters the Azure Monitor Agent sends to a Log Analytics workspace?",
        "opts": [
          [
            "A",
            "An action group"
          ],
          [
            "B",
            "A diagnostic setting on the workspace"
          ],
          [
            "C",
            "A data collection rule associated with the machine"
          ],
          [
            "D",
            "The Microsoft Monitoring Agent configuration in the workspace"
          ]
        ],
        "ans": "C",
        "explain": "DCRs hold data sources (events, counters) and destinations, and are associated with machines."
      },
      {
        "q": "An alert rule must email the operations team and call a webhook. Where do you configure the recipients and the webhook?",
        "opts": [
          [
            "A",
            "In an action group"
          ],
          [
            "B",
            "In the data collection rule"
          ],
          [
            "C",
            "In VM Insights settings"
          ],
          [
            "D",
            "In Windows Admin Center Events"
          ]
        ],
        "ans": "A",
        "explain": "Action groups define notifications and automated actions; alert rules reference them."
      }
    ],
    [
      {
        "q": "What is the default maximum clock difference that Kerberos tolerates in an AD DS domain?",
        "opts": [
          [
            "A",
            "30 seconds"
          ],
          [
            "B",
            "1 minute"
          ],
          [
            "C",
            "15 minutes"
          ],
          [
            "D",
            "5 minutes"
          ]
        ],
        "ans": "D",
        "explain": "The Kerberos policy default is a 5-minute tolerance."
      },
      {
        "q": "Which computer should be configured to take time from an external NTP source in a forest?",
        "opts": [
          [
            "A",
            "Every domain controller"
          ],
          [
            "B",
            "The PDC emulator of the forest root domain"
          ],
          [
            "C",
            "The schema master"
          ],
          [
            "D",
            "Each member server"
          ]
        ],
        "ans": "B",
        "explain": "The forest root PDC emulator is the top of the domain time hierarchy; all others follow it."
      }
    ],
    [
      {
        "q": "Windows Update fails on a server and you need a readable WindowsUpdate.log. What should you run?",
        "opts": [
          [
            "A",
            "Get-WindowsUpdateLog"
          ],
          [
            "B",
            "wevtutil epl System"
          ],
          [
            "C",
            "sfc /scannow"
          ],
          [
            "D",
            "Get-HotFix"
          ]
        ],
        "ans": "A",
        "explain": "Get-WindowsUpdateLog merges the ETW traces into a static WindowsUpdate.log."
      },
      {
        "q": "Get-VirtualDisk shows OperationalStatus Detached with DetachedReason By Policy on a standalone server. What should you do?",
        "opts": [
          [
            "A",
            "Run Repair-VirtualDisk"
          ],
          [
            "B",
            "Replace all physical disks"
          ],
          [
            "C",
            "Run Optimize-StoragePool"
          ],
          [
            "D",
            "Run Connect-VirtualDisk and set IsManualAttach to false"
          ]
        ],
        "ans": "D",
        "explain": "By Policy means it was taken offline or needs manual attach; bring it online and turn off manual attach."
      }
    ],
    [
      {
        "q": "Which command tests whether an Arc-enabled server can reach the required Azure Arc endpoints?",
        "opts": [
          [
            "A",
            "azcmagent show"
          ],
          [
            "B",
            "azcmagent check"
          ],
          [
            "C",
            "azcmagent logs"
          ],
          [
            "D",
            "Test-ComputerSecureChannel"
          ]
        ],
        "ans": "B",
        "explain": "azcmagent check runs network connectivity tests against the required endpoints."
      },
      {
        "q": "What must you do to move an Azure VM from Azure Disk Encryption to encryption at host?",
        "opts": [
          [
            "A",
            "Turn on encryption at host on the running VM; ADE converts automatically"
          ],
          [
            "B",
            "Nothing; ADE is renamed encryption at host"
          ],
          [
            "C",
            "Create new disks and a new VM with encryption at host, then retire the ADE VM"
          ],
          [
            "D",
            "Move the keys to a new key vault"
          ]
        ],
        "ans": "C",
        "explain": "In-place conversion is not supported; migration creates new disks and a new VM."
      }
    ],
    [
      {
        "q": "Which statement about the AD Recycle Bin is correct?",
        "opts": [
          [
            "A",
            "It can be disabled after testing"
          ],
          [
            "B",
            "It restores objects deleted before it was enabled"
          ],
          [
            "C",
            "It requires the Windows Server 2016 forest functional level"
          ],
          [
            "D",
            "It restores deleted objects with all of their attributes"
          ]
        ],
        "ans": "D",
        "explain": "Recycle Bin keeps all attributes. It is irreversible, needs the 2008 R2 level, and cannot restore objects deleted before it was enabled."
      },
      {
        "q": "After an authoritative restore of a deleted group with ntdsutil, how do you restore the back-links that hold its memberships?",
        "opts": [
          [
            "A",
            "Import the generated LDF file with ldifde after the DC restarts normally"
          ],
          [
            "B",
            "Run repadmin /syncall"
          ],
          [
            "C",
            "Run Restore-ADObject"
          ],
          [
            "D",
            "Restart the DFSR service"
          ]
        ],
        "ans": "A",
        "explain": "Ntdsutil writes an LDF file for the back-links; importing it restores group memberships."
      }
    ],
    [
      {
        "q": "Replication fails with error 8606 and event 1988. What is the cause?",
        "opts": [
          [
            "A",
            "A duplicate SPN"
          ],
          [
            "B",
            "Time skew above 5 minutes"
          ],
          [
            "C",
            "Lingering objects on a source DC"
          ],
          [
            "D",
            "A missing DNS SRV record"
          ]
        ],
        "ans": "C",
        "explain": "Error 8606 and event 1988 point to lingering objects blocked by strict replication consistency."
      },
      {
        "q": "A user sees \"The trust relationship between this workstation and the primary domain failed\" after a VM checkpoint was applied. What is the quickest fix?",
        "opts": [
          [
            "A",
            "Run setspn -X"
          ],
          [
            "B",
            "Sign in locally and run Test-ComputerSecureChannel -Repair"
          ],
          [
            "C",
            "Run klist purge"
          ],
          [
            "D",
            "Increase the Kerberos skew to 10 minutes"
          ]
        ],
        "ans": "B",
        "explain": "Reverting the checkpoint restored an old machine password; repairing the secure channel resets it."
      }
    ]
  ],
  "numbers": [
    {
      "concept": "Kerberos maximum clock skew",
      "value": "5 minutes",
      "meaning": "Default Kerberos tolerance between the client or KDC and the target.",
      "exam": "Logons or replication fail with time errors: check w32tm before anything else.",
      "source": "https://learn.microsoft.com/troubleshoot/windows-server/active-directory/configure-w32ime-against-huge-time-offset"
    },
    {
      "concept": "Recommended phase correction limit on DCs",
      "value": "48 hours",
      "meaning": "MaxPosPhaseCorrection and MaxNegPhaseCorrection values Microsoft suggests to stop a wildly wrong clock from being adopted.",
      "exam": "Prevent one bad clock from rolling time across the forest.",
      "source": "https://learn.microsoft.com/troubleshoot/windows-server/active-directory/configure-w32ime-against-huge-time-offset"
    },
    {
      "concept": "System Insights Warning",
      "value": "Within 30 days",
      "meaning": "A forecasting capability returns Warning when usage is predicted to exceed capacity within 30 days.",
      "exam": "Critical means within 7 days.",
      "source": "https://learn.microsoft.com/windows-server/manage/system-insights/understanding-capabilities"
    },
    {
      "concept": "System Insights Critical",
      "value": "Within 7 days",
      "meaning": "A forecasting capability returns Critical when usage is predicted to exceed capacity within 7 days.",
      "exam": "Act now: add capacity or clean up.",
      "source": "https://learn.microsoft.com/windows-server/manage/system-insights/understanding-capabilities"
    },
    {
      "concept": "Deleted object lifetime (Recycle Bin)",
      "value": "180 days by default",
      "meaning": "msDS-deletedObjectLifetime defaults to the tombstone lifetime, 180 days in forests created on Windows Server 2003 SP1 or later.",
      "exam": "After this, the object can no longer be restored from the Recycle Bin.",
      "caveat": "Older forests can have a 60-day tombstone lifetime.",
      "source": "https://learn.microsoft.com/windows-server/identity/ad-ds/get-started/adac/active-directory-recycle-bin"
    },
    {
      "concept": "Authoritative restore version increase",
      "value": "100,000 (default increment)",
      "meaning": "Ntdsutil raises the version number of restored attributes so they win replication.",
      "exam": "Restored objects replicate out instead of being overwritten.",
      "caveat": "You can override the increment with the verinc option.",
      "source": "https://learn.microsoft.com/troubleshoot/windows-server/active-directory/retore-deleted-accounts-and-groups-in-ad"
    },
    {
      "concept": "Azure Update Manager periodic assessment",
      "value": "Every 24 hours",
      "meaning": "With periodic assessment enabled, Update Manager checks each machine for missing updates every 24 hours.",
      "exam": "Need it now: Check for updates (on-demand assessment).",
      "source": "https://learn.microsoft.com/azure/update-manager/assessment-options"
    },
    {
      "concept": "Azure Disk Encryption retirement",
      "value": "15 September 2028",
      "meaning": "After this date ADE-encrypted disks fail to unlock after a VM reboot.",
      "exam": "Migrate to encryption at host; no in-place conversion.",
      "source": "https://learn.microsoft.com/azure/virtual-machines/windows/disk-encryption-troubleshooting"
    },
    {
      "concept": "Arc managed identity certificate",
      "value": "90 days valid, renewed at 45 days left",
      "meaning": "The agent renews its certificate when 45 or fewer days of validity remain.",
      "exam": "A server disconnected too long loses its identity; reconnect it before expiry.",
      "source": "https://learn.microsoft.com/azure/azure-arc/servers/resolve-azure-advisor-recommendations"
    },
    {
      "concept": "Time skew replication error",
      "value": "1398 (ERROR_TIME_SKEW)",
      "meaning": "Replicate now fails with a time and/or date difference error when DC clocks drift too far.",
      "exam": "Fix time on the DCs, then retry replication.",
      "source": "https://learn.microsoft.com/troubleshoot/windows-server/active-directory/replications-fail-with-error-5"
    }
  ],
  "numbersConfused": [
    {
      "a": "5 minutes — Kerberos maximum skew",
      "b": "48 hours — suggested phase correction limit",
      "tip": "Five minutes is how far apart clocks may be for Kerberos to work; 48 hours is how far W32Time will let a DC jump before refusing a bad time sample."
    }
  ],
  "learnLabs": [
    {
      "title": "Learning path: Monitor and troubleshoot Windows Server environments",
      "url": "https://learn.microsoft.com/training/paths/monitor-troubleshoot-windows-server-environments/"
    },
    {
      "title": "Monitor Windows Server performance",
      "url": "https://learn.microsoft.com/training/modules/monitor-windows-server-performance/"
    },
    {
      "title": "Troubleshoot Active Directory",
      "url": "https://learn.microsoft.com/training/modules/troubleshoot-active-directory/"
    }
  ],
  "scenarios": [
    [
      "A file server is slow only between 2 and 4 pm, and nobody is watching at that time. How do you capture evidence?",
      "Create a data collector set (or use logman) with processor, memory, disk and network counters on a schedule covering the afternoon, compare the .blg with the baseline, and use Resource Monitor during the next occurrence to find the process."
    ],
    [
      "Security wants every failed logon from all domain controllers in one log, including DCs promoted next year. What do you configure?",
      "A source-initiated event subscription on a collector, with a GPO on the Domain Controllers OU that sets the Subscription Manager, enables WinRM and adds NETWORK SERVICE to Event Log Readers."
    ],
    [
      "Users at one site cannot sign in, and the event log mentions Kerberos and time. What do you check and in what order?",
      "Run w32tm /query /status and w32tm /monitor to find the offset and the source, follow the hierarchy to the PDC emulator, correct the source and run w32tm /resync. Check that the forest root PDC uses a reliable external source."
    ],
    [
      "A help desk technician deleted a security group last week. The Recycle Bin was never enabled. How do you get the group back with its members?",
      "Restart a DC in DSRM, restore system state from a backup taken before the deletion, mark the group authoritative with ntdsutil, restart normally, let it replicate, then import the LDF file ntdsutil produced to restore memberships. Enable the Recycle Bin afterwards."
    ],
    [
      "The Azure Monitor Agent extension on an Arc-enabled server is stuck in Failed. What is your troubleshooting sequence?",
      "Run azcmagent show (agent connected, services running), azcmagent check (endpoints and proxy), then remove and reinstall the extension. If it still fails, read gc_ext.log and the extension logs under GuestConfig, or collect azcmagent logs --full."
    ]
  ],
  "labs": [
    {
      "type": "click-match",
      "id": "ch7-lab-tools",
      "title": "🎯 Match the symptom to the first tool",
      "instructions": "Click a symptom, then click the tool you would use first.",
      "categories": [
        "w32tm",
        "repadmin",
        "setspn",
        "azcmagent",
        "Get-WindowsUpdateLog"
      ],
      "items": [
        {
          "text": "Kerberos fails and clocks may differ",
          "category": "w32tm"
        },
        {
          "text": "A DC has not received changes from its partners",
          "category": "repadmin"
        },
        {
          "text": "KRB_AP_ERR_MODIFIED for a web service account",
          "category": "setspn"
        },
        {
          "text": "An Arc-enabled server shows Disconnected",
          "category": "azcmagent"
        },
        {
          "text": "Cumulative update fails with 0x80070070",
          "category": "Get-WindowsUpdateLog"
        },
        {
          "text": "Error 8606 between two DCs",
          "category": "repadmin"
        },
        {
          "text": "Extension install fails behind a proxy",
          "category": "azcmagent"
        }
      ]
    },
    {
      "type": "click-order",
      "id": "ch7-lab-sysvol-d4",
      "title": "🧠 Order an authoritative SYSVOL restore",
      "instructions": "Put the steps of an authoritative (D4) DFSR SYSVOL synchronization in order.",
      "items": [
        "Stop the DFSR service on all domain controllers",
        "On the good DC set msDFSR-Enabled=FALSE and msDFSR-options=1",
        "On all other DCs set msDFSR-Enabled=FALSE",
        "Force AD replication and confirm it completed",
        "Start DFSR on the good DC and look for event 4114",
        "On the good DC set msDFSR-Enabled=TRUE and run dfsrdiag pollad (event 4602)",
        "Start DFSR on the other DCs, set msDFSR-Enabled=TRUE and run dfsrdiag pollad"
      ],
      "answer": [
        "Stop the DFSR service on all domain controllers",
        "On the good DC set msDFSR-Enabled=FALSE and msDFSR-options=1",
        "On all other DCs set msDFSR-Enabled=FALSE",
        "Force AD replication and confirm it completed",
        "Start DFSR on the good DC and look for event 4114",
        "On the good DC set msDFSR-Enabled=TRUE and run dfsrdiag pollad (event 4602)",
        "Start DFSR on the other DCs, set msDFSR-Enabled=TRUE and run dfsrdiag pollad"
      ]
    },
    {
      "type": "fill-blank",
      "id": "ch7-lab-monitor-terms",
      "title": "✏️ Monitoring and troubleshooting fill-in",
      "instructions": "Type the missing term.",
      "questions": [
        {
          "prompt": "Forwarded events are stored in the _____ log on the collector by default.",
          "answer": "Forwarded Events"
        },
        {
          "prompt": "In Azure Monitor, a _____ defines what the Azure Monitor Agent collects and where it sends the data.",
          "answer": "data collection rule"
        },
        {
          "prompt": "The command _____ /resync forces the Windows Time service to sync now.",
          "answer": "w32tm"
        },
        {
          "prompt": "To boot a DC into DSRM, run bcdedit /set safeboot _____.",
          "answer": "dsrepair"
        },
        {
          "prompt": "The PowerShell cmdlet _____ repairs a broken secure channel when used with -Repair.",
          "answer": "Test-ComputerSecureChannel"
        }
      ]
    }
  ],
  "flashcards": [
    {
      "term": "Data collector set",
      "def": "A named group of performance counter, event trace, configuration and alert collectors that runs on demand or on a schedule.",
      "notes": "Logs go to C:\\PerfLogs by default; scriptable with logman.",
      "learnModule": {
        "title": "Monitor Windows Server performance",
        "url": "https://learn.microsoft.com/training/modules/monitor-windows-server-performance/"
      }
    },
    {
      "term": "Performance Counter Alert",
      "def": "A DCS collector that fires when a counter goes over or under a limit.",
      "notes": "Actions: log to Diagnosis-PLA/Operational, start a DCS, run a scheduled task."
    },
    {
      "term": "System Insights",
      "def": "Local predictive analytics in Windows Server 2019 and later that forecasts CPU, network, total storage and volume usage.",
      "notes": "Warning: within 30 days. Critical: within 7 days."
    },
    {
      "term": "Source-initiated subscription",
      "def": "Event forwarding where sources learn the collector address from Group Policy and push events to it.",
      "notes": "Scales to many servers; Security log needs NETWORK SERVICE in Event Log Readers.",
      "learnModule": {
        "title": "Manage and monitor Windows Server event logs",
        "url": "https://learn.microsoft.com/training/modules/manage-monitor-event-logs/"
      }
    },
    {
      "term": "Data collection rule (DCR)",
      "def": "Azure Monitor object that defines data sources (events, counters) and destinations for the Azure Monitor Agent.",
      "notes": "Associated with machines; many-to-many."
    },
    {
      "term": "Action group",
      "def": "Reusable list of notifications and actions (email, SMS, webhook, runbook) that alert rules call."
    },
    {
      "term": "VM Insights",
      "def": "Azure Monitor experience with standard performance charts for Azure VMs and Arc-enabled servers, plus an optional dependency map.",
      "notes": "Performance data goes to the InsightsMetrics table."
    },
    {
      "term": "Packet Monitor (pktmon)",
      "def": "In-box packet capture and drop-detection tool in Windows Server 2019 and later.",
      "notes": "filter add, start -c, counters, stop, etl2txt or etl2pcap."
    },
    {
      "term": "azcmagent check",
      "def": "Arc agent command that tests connectivity to the required Azure Arc endpoints.",
      "notes": "Pair with azcmagent show (status) and azcmagent logs (collection)."
    },
    {
      "term": "Authoritative restore",
      "def": "Restore from backup in DSRM followed by ntdsutil marking objects so they overwrite newer copies through replication.",
      "notes": "Import the LDF file afterwards to restore group memberships."
    },
    {
      "term": "Lingering object",
      "def": "An object deleted on other DCs that still exists on a DC that was offline longer than the tombstone lifetime.",
      "notes": "Error 8606 or event 1988; remove with repadmin /removelingeringobjects or Lingering Object Liquidator.",
      "learnModule": {
        "title": "Troubleshoot Active Directory",
        "url": "https://learn.microsoft.com/training/modules/troubleshoot-active-directory/"
      }
    },
    {
      "term": "Secure channel",
      "def": "The authenticated channel between a domain member and a DC, based on the machine account password.",
      "notes": "Repair with Test-ComputerSecureChannel -Repair or Reset-ComputerMachinePassword."
    }
  ],
  "quiz": [
    {
      "q": "Where does Performance Monitor save data collector set logs by default?",
      "opts": [
        "C:\\PerfLogs",
        "C:\\Windows\\Logs\\CBS",
        "C:\\ProgramData\\GuestConfig",
        "C:\\Windows\\SoftwareDistribution"
      ],
      "ans": 0,
      "topicIdx": 0,
      "exp": "Data collector set output goes under C:\\PerfLogs unless you choose another location."
    },
    {
      "q": "Which command configures the Windows Event Collector service on a collector computer?",
      "opts": [
        "winrm qc",
        "wecutil qc",
        "wevtutil cl",
        "logman start"
      ],
      "ans": 1,
      "topicIdx": 1,
      "exp": "wecutil qc configures the collector; winrm qc configures WinRM on the sources."
    },
    {
      "q": "Which agent should you use today to send Windows Server event logs to a Log Analytics workspace?",
      "opts": [
        "Microsoft Monitoring Agent",
        "Log Analytics agent",
        "Azure Monitor Agent with a data collection rule",
        "System Center Operations Manager agent only"
      ],
      "ans": 2,
      "topicIdx": 2,
      "exp": "The Log Analytics agent (MMA) retired in August 2024; the Azure Monitor Agent with DCRs replaces it."
    },
    {
      "q": "A member server cannot locate a domain controller. Which query checks the right DNS records?",
      "opts": [
        "Resolve-DnsName contoso.com -Type MX",
        "nslookup www.contoso.com",
        "ipconfig /displaydns",
        "Resolve-DnsName _ldap._tcp.dc._msdcs.contoso.com -Type SRV"
      ],
      "ans": 3,
      "topicIdx": 3,
      "exp": "Clients find DCs through SRV records under _msdcs."
    },
    {
      "q": "Windows Update fails with 0x80072F8F on a server that was offline for months. What should you check first?",
      "opts": [
        "The system clock, root certificates and TLS settings",
        "Free disk space",
        "The Storage Spaces pool health",
        "The DSRM password"
      ],
      "ans": 0,
      "topicIdx": 4,
      "exp": "0x80072F8F is an SSL/TLS validation error; a wrong clock or outdated root certificates commonly cause it."
    },
    {
      "q": "Where does the Azure Connected Machine agent log extension download and installation activity on Windows?",
      "opts": [
        "%ProgramData%\\AzureConnectedMachineAgent\\Log\\himds.log",
        "%ProgramData%\\GuestConfig\\ext_mgr_logs\\gc_ext.log",
        "C:\\Windows\\Logs\\CBS\\CBS.log",
        "C:\\PerfLogs\\extensions.blg"
      ],
      "ans": 1,
      "topicIdx": 5,
      "exp": "The extension manager log gc_ext.log records install, upgrade and package verification activity."
    },
    {
      "q": "Which forest functional level is the minimum for the AD Recycle Bin?",
      "opts": [
        "Windows Server 2003",
        "Windows Server 2008",
        "Windows Server 2008 R2",
        "Windows Server 2016"
      ],
      "ans": 2,
      "topicIdx": 6,
      "exp": "The Recycle Bin requires the Windows Server 2008 R2 forest functional level or higher."
    },
    {
      "q": "Which setspn option adds an SPN only after checking that it is not already registered?",
      "opts": [
        "-A",
        "-L",
        "-D",
        "-S"
      ],
      "ans": 3,
      "topicIdx": 7,
      "exp": "setspn -S checks for duplicates before adding; -L lists, -D deletes."
    },
    {
      "q": "Which type of Azure alert should notify you when an Arc-enabled server becomes Disconnected?",
      "opts": [
        "A data collector set alert",
        "A Resource Health alert",
        "A System Insights action",
        "A DFSR event subscription"
      ],
      "ans": 1,
      "topicIdx": 2,
      "exp": "Resource Health alerts report availability changes of the Arc-enabled server resource."
    }
  ],
  "practice": [
    {
      "q": "Contoso has an on-premises server named APP1 that runs Windows Server 2025 and is not connected to Azure. When total CPU use stays above 90%, a PowerShell script must collect process details automatically. You need a solution that uses only built-in Windows Server tools. What should you configure?",
      "o": [
        "An event subscription that forwards System events to a collector",
        "A data collector set with a Performance Counter Alert whose action runs a scheduled task that starts the script",
        "System Insights CPU capacity forecasting with its default schedule",
        "Reliability Monitor with a custom view"
      ],
      "a": "B",
      "e": "A Performance Counter Alert watches the counter threshold and can run a scheduled task, which can start any script.",
      "w": {
        "A": "Forwarding System events does not watch a performance counter threshold.",
        "C": "CPU capacity forecasting predicts future capacity once a day; it does not react to a live spike.",
        "D": "Reliability Monitor shows a history of failures and installs; it cannot run actions on a counter value."
      }
    },
    {
      "q": "Fabrikam has 40 domain controllers and adds new ones regularly. Security analysts need failed logon events from the Security log of every domain controller collected on a server named COL1. You need to minimize configuration work when new domain controllers are added. What should you do?",
      "o": [
        "Create a collector-initiated subscription on COL1 and list every domain controller",
        "Create a data collector set with event trace data on each domain controller",
        "Create a source-initiated subscription on COL1 and use a GPO for the Domain Controllers OU that sets the Subscription Manager and adds NETWORK SERVICE to Event Log Readers",
        "Create a custom view on COL1 that targets each domain controller"
      ],
      "a": "C",
      "e": "Source-initiated subscriptions learn the collector from Group Policy, so every new DC in the OU forwards automatically, and the Event Log Readers membership lets it read the Security log.",
      "w": {
        "A": "A collector-initiated subscription needs each new DC added by hand.",
        "B": "Event traces stay on each DC and are not centralized.",
        "D": "A custom view filters logs that are already present; it does not collect them from other servers."
      }
    },
    {
      "q": "Contoso has 60 on-premises servers connected through Azure Arc. You need to send only Critical and Error events from the System log of these servers to a Log Analytics workspace by using the currently supported agent. What should you create?",
      "o": [
        "A data collection rule with a Windows event logs data source filtered by an XPath query, associated with the Arc-enabled servers",
        "A Log Analytics workspace agent configuration for the Microsoft Monitoring Agent",
        "A diagnostic setting on each Arc-enabled server resource",
        "An event subscription with Azure as the collector"
      ],
      "a": "A",
      "e": "The Azure Monitor Agent reads its instructions from data collection rules; an XPath filter such as Level=1 or Level=2 keeps only Critical and Error events.",
      "w": {
        "B": "The Microsoft Monitoring Agent was retired in August 2024 and should not be deployed.",
        "C": "Diagnostic settings export Azure platform logs, not guest event logs from inside the server.",
        "D": "Windows Event Forwarding needs a Windows collector computer; Azure is not a WEF collector."
      }
    },
    {
      "q": "Fabrikam wants to know weeks in advance when volume E: on file server FS2 will run out of space. FS2 runs Windows Server 2022 and has no connection to Azure. You need a built-in solution with the least effort. What should you use?",
      "o": [
        "Storage QoS policies",
        "An Azure Monitor metric alert on free space",
        "An FSRM hard quota on E:",
        "System Insights volume consumption forecasting"
      ],
      "a": "D",
      "e": "System Insights runs locally on Windows Server 2019 and later and forecasts volume consumption, returning Warning or Critical well before the volume fills.",
      "w": {
        "A": "Storage QoS controls IOPS for virtual disks; it does not forecast capacity.",
        "B": "Azure Monitor needs the server to be connected to Azure, which FS2 is not.",
        "C": "An FSRM quota blocks writes at a limit; it does not predict when space will run out."
      }
    },
    {
      "q": "After a host outage, users authenticated by domain controller DC3 get Kerberos errors. w32tm /monitor shows DC3 is 9 minutes ahead of the PDC emulator. What should you do first?",
      "o": [
        "Confirm DC3 syncs from the domain hierarchy and run w32tm /resync on DC3",
        "Reset the computer account passwords of the affected clients",
        "Run setspn -X to look for duplicate SPNs",
        "Raise the maximum tolerance for computer clock synchronization to 15 minutes"
      ],
      "a": "A",
      "e": "The offset is larger than the 5-minute Kerberos tolerance; fixing the time source and resyncing removes the cause.",
      "w": {
        "B": "Machine passwords are not the problem; the clock offset is.",
        "C": "Duplicate SPNs cause different errors and would not appear suddenly after a host outage.",
        "D": "Raising the tolerance weakens replay protection and leaves the wrong clock in place."
      }
    },
    {
      "q": "The forest root PDC emulator of Contoso logs W32Time event ID 12 and gets its time from the local clock. You need the forest to follow an accurate external time source. What should you run on the forest root PDC emulator?",
      "o": [
        "w32tm /config /syncfromflags:domhier /update on every domain controller",
        "w32tm /config /manualpeerlist:\"time.contoso.net,0x8\" /syncfromflags:manual /reliable:yes /update",
        "net stop w32time on the PDC emulator so that other DCs pick a new source",
        "w32tm /unregister on all member servers"
      ],
      "a": "B",
      "e": "The forest root PDC emulator is the only computer that should use a manual peer list and be marked reliable; everything else follows the domain hierarchy.",
      "w": {
        "A": "Domain hierarchy is already the default for other DCs, and on the root PDC it is exactly the cause of event 12.",
        "C": "Stopping the service on the PDC removes the top of the hierarchy and makes things worse.",
        "D": "Unregistering the service on members breaks their time sync and does not fix the root source."
      }
    },
    {
      "q": "Updates fail on a Contoso server running Windows Server 2025. A support engineer asks for the WindowsUpdate.log file. What should you do?",
      "o": [
        "Copy C:\\Windows\\WindowsUpdate.log from the server",
        "Export the System log with wevtutil",
        "Run Get-WindowsUpdateLog and send the generated file",
        "Run DISM /Online /Get-Packages and send the output"
      ],
      "a": "C",
      "e": "The update client writes ETW traces, and Get-WindowsUpdateLog merges them into a readable static WindowsUpdate.log.",
      "w": {
        "A": "Current Windows versions no longer write that text file directly.",
        "B": "The System log does not contain the detailed update agent trace.",
        "D": "DISM package output lists installed packages, not the update agent log."
      }
    },
    {
      "q": "The Azure Monitor Agent extension on Arc-enabled server SRV12 shows Failed. azcmagent show reports that the agent is connected and all dependent services are running. What should you do next?",
      "o": [
        "Disconnect the server from Azure Arc and onboard it again",
        "Uninstall and reinstall the Azure Connected Machine agent",
        "Register the Microsoft.Insights resource provider again",
        "Remove the extension and install it again"
      ],
      "a": "D",
      "e": "Microsoft recommends removing an extension that is not in the Succeeded state and reinstalling it once the agent and its services are healthy.",
      "w": {
        "A": "Reonboarding creates churn and is not needed while the agent is connected.",
        "B": "The agent is healthy, so reinstalling it does not address the extension failure.",
        "C": "A missing resource provider would block deployment entirely rather than fail one extension on one server."
      }
    },
    {
      "q": "An Arc-enabled server named BR-FS1 shows Disconnected in the Azure portal. The services on the server are running. You suspect the branch proxy blocks some Azure endpoints. Which command should you run on BR-FS1 to confirm?",
      "o": [
        "azcmagent check",
        "azcmagent logs",
        "azcmagent version",
        "Test-ComputerSecureChannel"
      ],
      "a": "A",
      "e": "azcmagent check tests each required Azure Arc endpoint and reports whether a proxy or private endpoint was used.",
      "w": {
        "B": "azcmagent logs only zips log files; it does not run connectivity tests.",
        "C": "azcmagent version shows the agent version and nothing about connectivity.",
        "D": "Test-ComputerSecureChannel checks the AD domain trust, not Azure connectivity."
      }
    },
    {
      "q": "Fabrikam has 25 Azure VMs that use Azure Disk Encryption. You must make sure the VMs keep booting after Azure Disk Encryption is retired. What should you do?",
      "o": [
        "Enable encryption at host on each running VM so that ADE converts in place",
        "Create new disks and VMs with encryption at host from the existing data, validate them, and then delete the ADE-encrypted VMs",
        "Do nothing, because ADE-encrypted VMs continue to unlock after retirement",
        "Move the ADE keys to Azure Key Vault Managed HSM"
      ],
      "a": "B",
      "e": "In-place conversion is not supported, so the documented migration creates new disks and VMs that use encryption at host.",
      "w": {
        "A": "There is no in-place conversion from ADE to encryption at host.",
        "C": "After retirement, ADE-encrypted disks fail to unlock after a reboot.",
        "D": "Moving keys keeps ADE in use and does not avoid the retirement."
      }
    },
    {
      "q": "Yesterday an administrator at Contoso deleted the Marketing OU, which contained 35 user accounts. The AD Recycle Bin was enabled two years ago. You need to restore the OU and users with their group memberships, with the least administrative effort. What should you do?",
      "o": [
        "Restart a DC in DSRM and perform an authoritative restore of the OU from backup",
        "Reanimate the tombstones with Ldp.exe",
        "Restore the OU from the Deleted Objects container in ADAC, then restore the user objects",
        "Create the OU and users again and reset their passwords"
      ],
      "a": "C",
      "e": "With the Recycle Bin enabled, deleted objects keep all attributes; restoring the parent OU first and then its children is quick and needs no backup.",
      "w": {
        "A": "An authoritative restore works but takes far more effort and DC downtime.",
        "B": "Tombstone reanimation loses most attributes, including group memberships.",
        "D": "Recreating accounts gives them new SIDs, so permissions and memberships are lost."
      }
    },
    {
      "q": "The AD Recycle Bin is not enabled at Fabrikam. A security group was deleted two days ago. You have a system state backup of DC1 from last night and the night before. You need to restore the group and its memberships. What should you do?",
      "o": [
        "Enable the Recycle Bin and restore the group from Deleted Objects",
        "Run Restore-ADObject against the tombstone of the group",
        "Perform a nonauthoritative system state restore on DC1 and restart it",
        "Start DC1 in DSRM, restore the backup from before the deletion, mark the group authoritative with ntdsutil, restart, and import the LDF file that ntdsutil created"
      ],
      "a": "D",
      "e": "Only an authoritative restore brings back an object deleted before the Recycle Bin existed, and the LDF import restores memberships stored as back-links.",
      "w": {
        "A": "Objects deleted before the Recycle Bin is enabled cannot be restored from it.",
        "B": "Without the Recycle Bin, Restore-ADObject on a tombstone loses the stripped attributes, including membership.",
        "C": "A nonauthoritative restore is overwritten by replication, so the deletion comes back."
      }
    },
    {
      "q": "SYSVOL is corrupted on all Contoso domain controllers and Group Policy fails. DC1, the PDC emulator, has a good copy restored from backup. You need DC1 to be the source for all other DCs. What should you do?",
      "o": [
        "Stop DFSR on all DCs, set msDFSR-Enabled=FALSE and msDFSR-options=1 on DC1 and msDFSR-Enabled=FALSE on the others, then bring DC1 back first and the others after it",
        "Perform a nonauthoritative SYSVOL sync on DC1 only",
        "Copy the SYSVOL folder from DC1 to the other DCs with robocopy",
        "Restart the DFSR service on every domain controller"
      ],
      "a": "A",
      "e": "This is the authoritative (D4) procedure: DC1 is marked authoritative and the others are disabled, so they rebuild SYSVOL from DC1 when re-enabled.",
      "w": {
        "B": "A nonauthoritative sync on DC1 would replace its good copy with the damaged data from partners.",
        "C": "Copying files around DFSR creates conflicts and is not a supported recovery.",
        "D": "Restarting DFSR does not change which copy is authoritative."
      }
    },
    {
      "q": "A Fabrikam administrator applied an old checkpoint to the VM SRV20. Domain users now get \"The trust relationship between this workstation and the primary domain failed\" on SRV20. You need to fix the problem without removing SRV20 from the domain. What should you do?",
      "o": [
        "Delete the SRV20 computer account and create it again",
        "Sign in with a local administrator account and run Test-ComputerSecureChannel -Repair -Credential (Get-Credential)",
        "Run setspn -S HOST/SRV20 SRV20",
        "Run klist purge on SRV20"
      ],
      "a": "B",
      "e": "The checkpoint restored an old machine password; repairing the secure channel resets it on the computer and in AD DS.",
      "w": {
        "A": "Deleting the account breaks the membership further and forces a rejoin.",
        "C": "HOST SPNs are not the cause of a machine password mismatch.",
        "D": "Purging tickets does not fix the machine account password."
      }
    },
    {
      "q": "Replication from DC2 to DC4 fails with error 8606, and DC4 logs event 1988. DC2 was offline for eight months before it was reconnected. Which two actions should you take? (Choose two.)",
      "o": [
        "Remove the lingering objects by using repadmin /removelingeringobjects or Lingering Object Liquidator against a good reference DC",
        "Disable strict replication consistency on DC4",
        "Keep strict replication consistency enabled on all domain controllers",
        "Increase the tombstone lifetime to 365 days"
      ],
      "a": "AC",
      "e": "Error 8606 and event 1988 mean DC2 holds lingering objects. Remove them with the documented tools, and keep strict mode on so that destination DCs keep refusing such objects.",
      "w": {
        "B": "Turning off strict mode lets the lingering objects replicate back into the forest.",
        "D": "A longer tombstone lifetime now does not remove objects that are already lingering."
      }
    },
    {
      "q": "Users get Kerberos errors such as KRB_AP_ERR_MODIFIED when they open an intranet site that runs under the account svc-web. You suspect the HTTP SPN is registered on two accounts. Which two actions should you take? (Choose two.)",
      "o": [
        "Run w32tm /resync on the web server",
        "Run setspn -Q (or setspn -X) to find every account that holds the SPN",
        "Run Test-ComputerSecureChannel -Repair on the web server",
        "Remove the SPN from the wrong account with setspn -D"
      ],
      "a": "BD",
      "e": "Finding the duplicate and then deleting it from the account that should not have it leaves one owner, so tickets are encrypted for the right key.",
      "w": {
        "A": "Time sync fixes skew errors, not a duplicate SPN.",
        "C": "The secure channel of the web server does not decide which account owns an SPN."
      }
    },
    {
      "q": "Contoso wants performance charts for Azure VMs and Arc-enabled servers in one place, and wants the Windows Security event log of the same servers in the Log Analytics workspace. Which two actions should you take? (Choose two.)",
      "o": [
        "Enable VM insights so that the Azure Monitor Agent and a VM insights data collection rule are deployed",
        "Install the Log Analytics agent (MMA) on each server",
        "Enable boot diagnostics on each VM",
        "Create a data collection rule that collects Windows Security events and associate it with the servers"
      ],
      "a": "AD",
      "e": "VM insights collects the standard performance data through the Azure Monitor Agent. The VM insights DCR does not collect event logs, so a second DCR that collects Windows Security events is associated with the same servers.",
      "w": {
        "B": "The MMA is retired; VM insights now uses the Azure Monitor Agent.",
        "C": "Boot diagnostics captures screenshots and serial logs at startup, not ongoing performance or connections."
      }
    },
    {
      "q": "You manage 200 Arc-enabled servers. The operations team wants an email whenever any of these servers becomes Disconnected. Which two components should you configure? (Choose two.)",
      "o": [
        "A data collector set alert on each server",
        "An action group that sends email to the operations team",
        "A Resource Health alert rule scoped to the Arc-enabled servers",
        "System Insights on each server"
      ],
      "a": "BC",
      "e": "A Resource Health alert notices when an Arc-enabled server resource becomes unavailable, and its action group delivers the email.",
      "w": {
        "A": "A local DCS alert cannot report that the server lost its connection to Azure.",
        "D": "System Insights forecasts capacity locally; it does not report Arc connectivity."
      }
    }
  ]
};
