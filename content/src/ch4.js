'use strict';
// AZ-802 Chapter 4 — Networking, DNS and DHCP (skill area 4.0: objectives 4.1, 4.2).
// Original content written for this course; facts checked against Microsoft Learn (December 2026).
module.exports = {
  "topics": [
    {
      "title": "DNS Integrated with AD DS: Zone Types and Replication",
      "paragraphs": [
        "Active Directory depends on DNS: clients find domain controllers through <strong>SRV records</strong> that the Netlogon service registers. Running DNS on domain controllers and storing zones in AD DS is the normal design.",
        "<h4>Zone types</h4>",
        "<table><tr><th>Zone</th><th>What it holds</th><th>Notes</th></tr><tr><td>Primary</td><td>Writable copy of the zone</td><td>File-based (one writable server) or AD-integrated (every DC with DNS is writable)</td></tr><tr><td>Secondary</td><td>Read-only copy loaded by zone transfer</td><td>Cannot be AD-integrated; needs zone transfers allowed on the primary</td></tr><tr><td>Stub</td><td>Only the SOA, NS and glue A records of another zone</td><td>Keeps track of the authoritative servers of a delegated or partner zone automatically</td></tr><tr><td>Reverse lookup</td><td>PTR records (<code>in-addr.arpa</code>)</td><td>Maps IP addresses to names</td></tr></table>",
        "<h4>Active Directory-integrated zones</h4>",
        "<ul><li>Zone data is stored in AD DS and replicated by <strong>AD replication</strong>, not by zone transfers. Every DNS server on a DC that holds the zone is a <strong>primary</strong> (multi-master).</li><li>Only AD-integrated zones support <strong>secure dynamic updates</strong>, which is the default for them: only authenticated computers can register or change their own records. File-based zones default to no dynamic updates.</li><li><strong>Replication scope</strong> (<code>-ReplicationScope</code>): <strong>Forest</strong> (all DNS servers on DCs in the forest, ForestDnsZones partition), <strong>Domain</strong> (all DNS servers on DCs in the domain, DomainDnsZones partition, the default for new zones), <strong>Legacy</strong> (all DCs in the domain, domain partition) or <strong>Custom</strong> (an application directory partition you create).</li><li>Use Forest scope for zones such as <code>_msdcs.contoso.com</code> that every DC in the forest needs.</li></ul>",
        "<figure class=\"topic-example\"><div class=\"topic-example-label\">Example</div><p>Contoso has one forest with domains contoso.com and emea.contoso.com. Branch DCs in the EMEA domain must resolve names in contoso.com without a secondary zone. The admin changes the contoso.com zone replication scope from Domain to <strong>Forest</strong>, so every DNS server on a DC in the forest receives the zone through AD replication.</p></figure>"
      ],
      "keypoint": "AD-integrated zones are multi-master, replicate with AD, and support secure dynamic updates. Scopes: Forest, Domain (default), Legacy, Custom. Secondary zones cannot be AD-integrated; stub zones hold only SOA, NS and glue records.",
      "learnLinks": [
        {
          "title": "Active Directory-integrated DNS zones",
          "url": "https://learn.microsoft.com/windows-server/identity/ad-ds/plan/active-directory-integrated-dns-zones"
        },
        {
          "title": "DNS dynamic update",
          "url": "https://learn.microsoft.com/windows-server/networking/dns/dynamic-update"
        }
      ],
      "code": "Add-DnsServerPrimaryZone -Name 'corp.contoso.com' -ReplicationScope 'Domain' -DynamicUpdate Secure\nSet-DnsServerPrimaryZone -Name 'contoso.com' -ReplicationScope 'Forest'\nAdd-DnsServerStubZone -Name 'fabrikam.com' -MasterServers 172.16.5.10 -ReplicationScope 'Forest'\nAdd-DnsServerPrimaryZone -NetworkId '10.20.0.0/16' -ReplicationScope 'Domain'",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Creates an AD-integrated zone replicated to DNS servers on DCs in the domain, accepting secure updates only."
        },
        {
          "line": 2,
          "text": "Widens replication to all DNS servers on DCs in the forest."
        },
        {
          "line": 3,
          "text": "A stub zone that keeps a current list of the fabrikam.com name servers."
        },
        {
          "line": 4,
          "text": "Creates the matching reverse lookup zone (20.10.in-addr.arpa)."
        }
      ]
    },
    {
      "title": "Resource Records, Aging and Scavenging",
      "paragraphs": [
        "<h4>Common record types</h4>",
        "<table><tr><th>Record</th><th>Purpose</th></tr><tr><td>A / AAAA</td><td>Name to IPv4 / IPv6 address</td></tr><tr><td>CNAME</td><td>Alias to another name</td></tr><tr><td>PTR</td><td>Address to name (reverse zone)</td></tr><tr><td>MX</td><td>Mail server for the domain, with preference</td></tr><tr><td>SRV</td><td>Service location (for example <code>_ldap._tcp.dc._msdcs</code>) with priority, weight and port</td></tr><tr><td>NS</td><td>Name servers that are authoritative for the zone; also used for delegation</td></tr><tr><td>SOA</td><td>Primary server, responsible person, serial number and refresh, retry, expire and minimum TTL timers</td></tr><tr><td>TXT</td><td>Free text such as SPF or domain-ownership verification</td></tr></table>",
        "<h4>Aging and scavenging</h4>",
        "<ul><li>Dynamically registered records carry a <strong>timestamp</strong>. Static records created by an administrator have a zero timestamp and are never scavenged.</li><li><strong>No-refresh interval</strong> (default 7 days): the server ignores timestamp-only refreshes, reducing replication. Updates that change data are always accepted.</li><li><strong>Refresh interval</strong> (default 7 days): refreshes are accepted. A record not refreshed by the end of both intervals (14 days by default) is <strong>stale</strong>.</li><li><strong>Scavenging period</strong> (default 7 days, minimum 1 hour): how often the server deletes stale records. Worst case with defaults: a stale record survives about 21 days.</li><li>You must enable aging on the <strong>zone</strong> <em>and</em> automatic scavenging on at least one <strong>server</strong>. Restrict scavenging to one server with <code>-ScavengeServers</code>. When you first enable aging, the zone gets one refresh interval of protection.</li></ul>",
        "<figure class=\"topic-fig\"><img src=\"quiz_images/learn/dns-aging-scavenging.png\" alt=\"Timeline of a DNS record from registration through the no-refresh interval and refresh interval to the stale state and scavenging.\" loading=\"lazy\" style=\"display:block;max-width:100%;max-height:560px;width:auto;height:auto;margin:0 auto;border-radius:4px;background:#fff\"><figcaption>A record's life: no-refresh interval, then refresh interval; if it isn't refreshed by the end, it becomes stale and the next scavenging run removes it.<br>Image source: <a href=\"https://learn.microsoft.com/windows-server/networking/dns/aging-scavenging\" target=\"_blank\" rel=\"noopener noreferrer\">DNS aging and scavenging</a> (Microsoft Learn)</figcaption></figure>",
        "<blockquote>Keep the no-refresh plus refresh total longer than the DHCP lease and longer than 24 hours, or records for statically addressed servers (which re-register daily) can disappear.</blockquote>",
        "<figure class=\"topic-example\"><div class=\"topic-example-label\">Example</div><p>A help desk reports that two laptop names resolve to the same IP address. The DHCP lease is 8 days but stale DNS records live for up to 21 days. The admin enables aging on the zone, turns on scavenging on one DNS server with a 1-day scavenging period, and considers letting DHCP register records on behalf of clients.</p></figure>"
      ],
      "keypoint": "Defaults: no-refresh 7 days + refresh 7 days = stale after 14 days; scavenging period 7 days. Enable aging on the zone AND scavenging on a server. Static records (zero timestamp) are never scavenged.",
      "learnLinks": [
        {
          "title": "DNS aging and scavenging",
          "url": "https://learn.microsoft.com/windows-server/networking/dns/aging-scavenging"
        },
        {
          "title": "Configure DNS aging and scavenging",
          "url": "https://learn.microsoft.com/windows-server/networking/dns/configure-aging-scavenging"
        }
      ],
      "code": "Set-DnsServerZoneAging -Name 'contoso.com' -Aging $true -NoRefreshInterval 7.00:00:00 -RefreshInterval 7.00:00:00\nSet-DnsServerScavenging -ScavengingState $true -ScavengingInterval 1.00:00:00\nAdd-DnsServerResourceRecordA -ZoneName 'contoso.com' -Name 'app01' -IPv4Address 10.20.1.15\nAdd-DnsServerResourceRecordCName -ZoneName 'contoso.com' -Name 'portal' -HostNameAlias 'app01.contoso.com'\nStart-DnsServerScavenging -Verbose",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Enables aging on the zone with the default 7-day intervals."
        },
        {
          "line": 2,
          "text": "Turns on automatic scavenging on this server, running daily."
        },
        {
          "line": 3,
          "text": "Without -AgeRecord the record is static (zero timestamp) and is never scavenged."
        },
        {
          "line": 5,
          "text": "Runs a scavenging pass now and lists what it deletes."
        }
      ]
    },
    {
      "title": "Forwarders, Conditional Forwarders, Root Hints and Stub Zones",
      "paragraphs": [
        "When a DNS server is not authoritative for a name and has no cached answer, it resolves it recursively. You control where it sends those queries.",
        "<ul><li><strong>Forwarders</strong> (server level): send every query the server cannot answer to the listed servers, for example the ISP or a central DNS server. Configure with <code>Set-DnsServerForwarder</code>.</li><li><strong>Conditional forwarders</strong>: send queries for one namespace (for example <code>fabrikam.com</code>) to specific servers. They can be <strong>stored in AD DS</strong> with a replication scope, so every DC gets them. They take precedence over server-level forwarders.</li><li><strong>Root hints</strong>: used for iterative resolution from the internet root servers when forwarders are not set or do not answer (unless recursion fallback is disabled).</li><li><strong>Stub zones</strong>: like a conditional forwarder that updates itself, because it keeps the current NS records of the target zone.</li><li><strong>Delegation</strong>: NS records in the parent zone that hand a child namespace (for example <code>emea.contoso.com</code>) to other servers.</li></ul>",
        "<figure class=\"topic-fig\"><img src=\"quiz_images/learn/dns-forwarding-flow.svg\" alt=\"Flowchart of how a DNS server resolves a query: local zones and cache, then conditional forwarders, delegations, server-level forwarders, and finally root hints.\" loading=\"lazy\" style=\"display:block;max-width:100%;max-height:560px;width:auto;height:auto;margin:0 auto;border-radius:4px;background:#fff\"><figcaption>The order a Windows DNS server tries when it can't answer from its own zones or cache.<br>Image source: <a href=\"https://learn.microsoft.com/windows-server/networking/dns/forwarding\" target=\"_blank\" rel=\"noopener noreferrer\">DNS forwarding in Windows Server</a> (Microsoft Learn)</figcaption></figure>",
        "<table><tr><th>Need</th><th>Best choice</th></tr><tr><td>Resolve a partner domain whose DNS server IPs rarely change</td><td>Conditional forwarder</td></tr><tr><td>Resolve a partner domain whose DNS servers change often</td><td>Stub zone</td></tr><tr><td>Send all internet queries through a filtering DNS service</td><td>Server-level forwarders</td></tr><tr><td>Hand a child domain to its own DNS servers</td><td>Delegation</td></tr></table>",
        "<p>Timeouts matter: <code>ForwarderTimeout</code> controls conditional forwarders and <code>ForwardingTimeout</code> server-level forwarders, both inside the overall <code>RecursionTimeout</code>. When Windows DNS servers forward to Azure DNS, Microsoft recommends a forwarding timeout of <strong>more than 4 seconds</strong>.</p>",
        "<figure class=\"topic-example\"><div class=\"topic-example-label\">Example</div><p>After an acquisition, Contoso users must reach <code>intranet.fabrikam.com</code>. The admin creates an AD-integrated conditional forwarder for fabrikam.com that points to Fabrikam's two DNS servers with replication scope Forest, so every Contoso DC can resolve the name without per-server configuration.</p></figure>"
      ],
      "keypoint": "Forwarders = everything not resolved locally; conditional forwarders = one namespace, can be AD-stored with a replication scope; stub zones track NS records automatically; root hints are the fallback.",
      "learnLinks": [
        {
          "title": "DNS forwarding in Windows Server",
          "url": "https://learn.microsoft.com/windows-server/networking/dns/forwarding"
        },
        {
          "title": "Configure DNS forwarding in Windows Server",
          "url": "https://learn.microsoft.com/windows-server/networking/dns/configure-dns-forwarding"
        }
      ],
      "code": "Set-DnsServerForwarder -IPAddress 10.0.0.53,10.0.1.53\nAdd-DnsServerConditionalForwarderZone -Name 'fabrikam.com' -MasterServers 172.16.5.10,172.16.5.11 -ReplicationScope 'Forest'\nAdd-DnsServerConditionalForwarderZone -Name 'azure.contoso.com' -MasterServers 10.10.0.4 -ForwarderTimeout 5 -ReplicationScope 'Domain'",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Server-level forwarders for any name this server cannot resolve itself."
        },
        {
          "line": 2,
          "text": "Conditional forwarder stored in AD and replicated to every DNS server on a DC in the forest."
        },
        {
          "line": 3,
          "text": "Forwards an Azure private zone to a DNS Private Resolver inbound endpoint, with a 5-second timeout."
        }
      ]
    },
    {
      "title": "Hybrid Name Resolution with Azure DNS",
      "paragraphs": [
        "<h4>Name resolution inside Azure</h4>",
        "<ul><li>By default a virtual network uses <strong>Azure-provided DNS</strong> at the virtual IP <strong>168.63.129.16</strong>, reachable only from inside Azure.</li><li><strong>Azure Private DNS zones</strong> hold your own private names (for example <code>azure.contoso.com</code> or <code>privatelink.database.windows.net</code>). A zone resolves only from virtual networks <strong>linked</strong> to it. With <strong>autoregistration</strong> on the link, Azure creates and removes A records for VMs automatically (one autoregistration zone per virtual network).</li><li>If you set <strong>custom DNS servers</strong> on the virtual network (for example DCs in Azure), the VMs stop using Azure DNS directly, so those servers must forward Azure names to 168.63.129.16 (typically through a conditional forwarder for the private zone).</li></ul>",
        "<h4>Azure DNS Private Resolver</h4>",
        "<table><tr><th>Component</th><th>Direction</th><th>Use</th></tr><tr><td>Inbound endpoint</td><td>On-premises to Azure</td><td>A private IP in your virtual network. On-premises DNS servers use it as the target of conditional forwarders for Azure private zones.</td></tr><tr><td>Outbound endpoint + forwarding ruleset</td><td>Azure to on-premises</td><td>Rules such as <code>corp.contoso.com.</code> to 10.1.0.10, 10.1.0.11; link the ruleset to the virtual networks whose VMs need on-premises names.</td></tr></table>",
        "<figure class=\"topic-fig\"><img src=\"quiz_images/learn/dns-private-resolver.png\" alt=\"Diagram of Azure DNS Private Resolver with an inbound endpoint and an outbound endpoint in a virtual network, a forwarding ruleset, and DNS queries flowing between on-premises DNS and Azure private DNS zones.\" loading=\"lazy\" style=\"display:block;max-width:100%;max-height:560px;width:auto;height:auto;margin:0 auto;border-radius:4px;background:#fff\"><figcaption>DNS Private Resolver: on-premises DNS forwards to the inbound endpoint; Azure queries for on-premises names leave through the outbound endpoint by ruleset rules.<br>Image source: <a href=\"https://learn.microsoft.com/azure/dns/dns-private-resolver-overview\" target=\"_blank\" rel=\"noopener noreferrer\">What is Azure DNS Private Resolver?</a> (Microsoft Learn)</figcaption></figure>",
        "<ul><li>Each endpoint needs its own <strong>dedicated subnet</strong>, between <strong>/28 and /24</strong>, delegated to <code>Microsoft.Network/dnsResolvers</code>.</li><li>A ruleset holds up to 1,000 rules; each rule can have up to 6 target DNS servers.</li><li>The resolver is a managed service: no DNS VMs to patch, and it scales automatically.</li></ul>",
        "<figure class=\"topic-example\"><div class=\"topic-example-label\">Example</div><p>On-premises users must reach an Azure SQL private endpoint, and Azure VMs must resolve <code>corp.contoso.com</code>. The admin deploys a DNS Private Resolver in the hub virtual network, links <code>privatelink.database.windows.net</code> to the hub, adds an on-premises conditional forwarder for <code>database.windows.net</code> to the inbound endpoint IP, and creates a ruleset rule for <code>corp.contoso.com.</code> pointing to the on-premises DCs, linked to every spoke.</p></figure>"
      ],
      "keypoint": "Azure DNS = 168.63.129.16. Private DNS zones resolve only from linked VNets. Private Resolver: inbound endpoint for on-premises to Azure, outbound endpoint + ruleset for Azure to on-premises; dedicated /28 to /24 subnets.",
      "learnLinks": [
        {
          "title": "What is Azure DNS Private Resolver?",
          "url": "https://learn.microsoft.com/azure/dns/dns-private-resolver-overview"
        },
        {
          "title": "Azure Private DNS zone overview",
          "url": "https://learn.microsoft.com/azure/dns/private-dns-privatednszone"
        },
        {
          "title": "Resolve Azure and on-premises domains",
          "url": "https://learn.microsoft.com/azure/dns/private-resolver-hybrid-dns"
        }
      ]
    },
    {
      "title": "DNS Policies and DNSSEC",
      "paragraphs": [
        "<h4>DNS policies</h4>",
        "<p>DNS policies (Windows Server 2016 and later) change how a DNS server answers based on who asks, when and how. Building blocks:</p>",
        "<ul><li><strong>Client subnets</strong> (<code>Add-DnsServerClientSubnet</code>): named groups of source IP ranges.</li><li><strong>Zone scopes</strong> (<code>Add-DnsServerZoneScope</code>): extra copies of a zone that hold different records for the same names. Every zone has a default scope.</li><li><strong>Recursion scopes</strong>: control whether recursion is allowed and which forwarders are used.</li><li><strong>Policies</strong>: <code>Add-DnsServerQueryResolutionPolicy</code>, recursion policies and <code>Add-DnsServerZoneTransferPolicy</code>. Criteria include client subnet, server interface, FQDN, query type, transport and <strong>time of day</strong>. Actions are <strong>ALLOW</strong>, <strong>DENY</strong> or <strong>IGNORE</strong>.</li></ul>",
        "Uses:",
        "<ul class=\"topic-bullets\"><li>Geo-location traffic management</li><li>Split-brain DNS (internal and external answers from one server)</li><li>Time-of-day redirection</li><li>Blocking malicious domains or subnets</li><li>Limiting recursion to internal clients</li></ul>",
        "<ul class=\"topic-bullets\"><li><strong>Policies are stored locally and are not replicated by AD</strong>. Copy them to other servers with <code>Get-DnsServerQueryResolutionPolicy | Add-DnsServerQueryResolutionPolicy -ComputerName</code>.</li><li>Dynamic updates and scavenging work only in the default zone scope.</li></ul>",
        "<h4>DNSSEC</h4>",
        "<ul><li>Signing a zone adds <strong>RRSIG</strong> signatures, <strong>DNSKEY</strong> public keys and <strong>NSEC/NSEC3</strong> records (authenticated denial of existence). A parent zone holds a <strong>DS</strong> record for the child.</li><li>Keys: the <strong>Key Signing Key (KSK)</strong> signs the DNSKEY set; the <strong>Zone Signing Key (ZSK)</strong> signs the other records. A zone needs at least one of each. Windows supports automatic key rollover.</li><li>Sign with the wizard or <code>Invoke-DnsServerZoneSign -SignWithDefault</code> on the primary server that acts as the <strong>Key Master</strong>.</li><li>Resolving DNS servers need a <strong>trust anchor</strong> (DNSKEY or DS) for the zone. On DCs, trust anchors can be stored in AD and replicated forest-wide.</li><li>Clients are told to require validation for a namespace through the <strong>Name Resolution Policy Table (NRPT)</strong>, usually by Group Policy. Test with <code>Resolve-DnsName -DnssecOk</code>, not <code>nslookup</code>.</li></ul>",
        "<figure class=\"topic-fig\"><img src=\"quiz_images/learn/dnssec-zone-signing.png\" alt=\"Diagram of the contoso.com zone records before and after DNSSEC signing: each record set gains an RRSIG record, and DNSKEY, NSEC3 and NSEC3PARAM records are added.\" loading=\"lazy\" style=\"display:block;max-width:100%;max-height:560px;width:auto;height:auto;margin:0 auto;border-radius:4px;background:#fff\"><figcaption>Signing a zone adds an RRSIG for each record set, plus DNSKEY and NSEC/NSEC3 records.<br>Image source: <a href=\"https://learn.microsoft.com/windows-server/networking/dns/dnssec-overview\" target=\"_blank\" rel=\"noopener noreferrer\">Overview of DNSSEC</a> (Microsoft Learn)</figcaption></figure>",
        "<figure class=\"topic-example\"><div class=\"topic-example-label\">Example</div><p>Contoso wants internal users to get 10.0.0.39 for <code>www.career.contoso.com</code> while internet users get the public address, from the same DNS server. The admin creates an <strong>internal</strong> zone scope, adds the private record to it, and adds a query resolution policy that selects that scope for queries arriving on the server's internal interface.</p></figure>"
      ],
      "keypoint": "DNS policy = client subnet + zone scope + policy (ALLOW, DENY, IGNORE); not AD-replicated. DNSSEC: KSK signs keys, ZSK signs records, trust anchors on resolvers, NRPT tells clients to require validation.",
      "learnLinks": [
        {
          "title": "DNS policies overview",
          "url": "https://learn.microsoft.com/windows-server/networking/dns/deploy/dns-policies-overview"
        },
        {
          "title": "Use DNS policy for split-brain DNS deployment",
          "url": "https://learn.microsoft.com/windows-server/networking/dns/deploy/split-brain-dns-deployment"
        },
        {
          "title": "What is DNSSEC?",
          "url": "https://learn.microsoft.com/windows-server/networking/dns/dnssec-overview"
        }
      ],
      "code": "Add-DnsServerClientSubnet -Name 'EuropeSubnet' -IPv4Subnet 172.21.0.0/16\nAdd-DnsServerZoneScope -ZoneName 'contoso.com' -Name 'EuropeScope'\nAdd-DnsServerResourceRecord -ZoneName 'contoso.com' -A -Name 'www' -IPv4Address 141.1.0.10 -ZoneScope 'EuropeScope'\nAdd-DnsServerQueryResolutionPolicy -Name 'EuropePolicy' -Action ALLOW -ClientSubnet 'eq,EuropeSubnet' -ZoneScope 'EuropeScope,1' -ZoneName 'contoso.com'\nInvoke-DnsServerZoneSign -ZoneName 'secure.contoso.com' -SignWithDefault -Force",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Defines which source addresses count as European clients."
        },
        {
          "line": 2,
          "text": "Creates a second copy (scope) of the zone for European answers."
        },
        {
          "line": 3,
          "text": "Adds the European address of www to that scope only."
        },
        {
          "line": 4,
          "text": "Answers European clients from the European scope; everyone else uses the default scope."
        },
        {
          "line": 5,
          "text": "Signs a zone with DNSSEC using one KSK and one ZSK with default settings."
        }
      ]
    },
    {
      "title": "DHCP Server Role: Authorization, Scopes, Options and Reservations",
      "paragraphs": [
        "<h4>Install and authorize</h4>",
        "<ul><li>Install with <code>Install-WindowsFeature DHCP -IncludeManagementTools</code>, then create the local DHCP Administrators and DHCP Users groups (<code>netsh dhcp add securitygroups</code>) and restart the service.</li><li>In a domain, <strong>authorize</strong> the server in AD DS (<code>Add-DhcpServerInDC</code>, Enterprise Admins rights by default). An unauthorized domain-joined DHCP server does not lease addresses; this blocks rogue servers.</li></ul>",
        "<h4>Scopes and options</h4>",
        "<ul><li>A <strong>scope</strong> is a range of addresses for one subnet, with a subnet mask, <strong>exclusion ranges</strong> for static devices, and a <strong>lease duration</strong> (8 days by default; consider shorter leases for busy guest or Wi-Fi subnets).</li><li><strong>Options</strong> can be set at server, scope, policy or reservation level; the most specific level wins. Common options: <strong>003 Router</strong>, <strong>006 DNS Servers</strong>, <strong>015 DNS Domain Name</strong>.</li><li>A <strong>superscope</strong> groups scopes that serve the same physical segment (multinets). <strong>DHCP policies</strong> assign different settings based on criteria such as vendor class or MAC address prefix.</li></ul>",
        "<h4>Reservations</h4>",
        "<p>A <strong>reservation</strong> always gives the same address to one client, identified by its MAC address (client ID). Use it for printers or devices that need a fixed address but should still receive options centrally. In a failover relationship, add the reservation on one server and replicate the scope.</p>",
        "<h4>Relay agents</h4>",
        "<p>DHCP discovery uses broadcasts, which routers do not forward. On remote subnets configure a <strong>DHCP relay agent</strong> (IP helper on the router, or the Routing and Remote Access relay) that forwards requests as unicast to the DHCP server.</p>",
        "<figure class=\"topic-example\"><div class=\"topic-example-label\">Example</div><p>A new DHCP server on a member server is configured with a scope but clients receive no addresses, and the DHCP console shows a red down arrow. The server was never authorized. A member of Enterprise Admins runs <code>Add-DhcpServerInDC</code>, and the server starts leasing.</p></figure>"
      ],
      "keypoint": "Authorize domain-joined DHCP servers in AD or they will not lease. Scope = range + mask + exclusions + lease (8 days default). Options 003 Router, 006 DNS, 015 domain name. Reservations bind an IP to a MAC address. Remote subnets need a relay agent.",
      "learnLinks": [
        {
          "title": "Quickstart: Install and configure DHCP Server",
          "url": "https://learn.microsoft.com/windows-server/networking/technologies/dhcp/quickstart-install-configure-dhcp-server"
        },
        {
          "title": "Deploy DHCP using Windows PowerShell",
          "url": "https://learn.microsoft.com/windows-server/networking/technologies/dhcp/dhcp-deploy-wps"
        }
      ],
      "code": "Install-WindowsFeature DHCP -IncludeManagementTools\nAdd-DhcpServerInDC -DnsName dhcp1.corp.contoso.com -IPAddress 10.0.0.3\nAdd-DhcpServerv4Scope -Name 'HQ-Clients' -StartRange 10.0.10.1 -EndRange 10.0.10.254 -SubnetMask 255.255.255.0 -LeaseDuration 8.00:00:00\nAdd-DhcpServerv4ExclusionRange -ScopeId 10.0.10.0 -StartRange 10.0.10.1 -EndRange 10.0.10.20\nSet-DhcpServerv4OptionValue -ScopeId 10.0.10.0 -Router 10.0.10.1 -DnsServer 10.0.0.10,10.0.0.11 -DnsDomain corp.contoso.com\nAdd-DhcpServerv4Reservation -ScopeId 10.0.10.0 -IPAddress 10.0.10.50 -ClientId '00-15-5D-01-22-33' -Name 'PRN-Floor2'",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 2,
          "text": "Authorizes the server in AD DS; until then it will not lease addresses in the domain."
        },
        {
          "line": 3,
          "text": "Creates the scope with an 8-day lease."
        },
        {
          "line": 4,
          "text": "Keeps .1 to .20 for statically configured devices."
        },
        {
          "line": 5,
          "text": "Scope options 003, 006 and 015."
        },
        {
          "line": 6,
          "text": "Reserves .50 for the printer with this MAC address."
        }
      ]
    },
    {
      "title": "DHCP High Availability and Troubleshooting IP Addressing in Hybrid Networks",
      "paragraphs": [
        "<h4>DHCP failover</h4>",
        "<ul><li>Two DHCP servers share a <strong>failover relationship</strong> for one or more IPv4 scopes (DHCPv6 scopes cannot use failover). Each server keeps its own copy of the lease database, kept in sync.</li><li><strong>Load balance</strong> (default): both servers answer, <strong>50:50</strong> by default (any ratio from 0 to 100), using a hash of the client MAC address. Best when both servers are in the same site.</li><li><strong>Hot standby</strong>: one active server; the standby keeps a <strong>reserve of 5%</strong> of free addresses by default for new clients if the active server is unreachable. Best for a branch server backed by a central one.</li><li><strong>MCLT</strong> (maximum client lead time): how far a server can extend a lease beyond what its partner knows. A partner that is down issues temporary leases for the MCLT and takes over the whole pool only after the MCLT expires in partner-down state. <strong>Auto state switchover interval</strong> moves a server from communication-interrupted to partner-down automatically.</li><li>Only <strong>two servers</strong> per relationship; a server can have up to <strong>31</strong> relationships. Scope changes are <strong>not</strong> replicated automatically: run <code>Invoke-DhcpServerv4FailoverReplication</code> from the server with the correct settings.</li><li>Older alternatives: <strong>split scope</strong> (80/20 across two servers, no shared lease database) and DHCP on a failover cluster.</li></ul>",
        "<figure class=\"topic-fig\"><img src=\"quiz_images/learn/dhcp-hot-standby.png\" alt=\"Diagram of DHCP failover in hot standby mode: DHCP1 is active and serves all clients, DHCP2 is standby.\" loading=\"lazy\" style=\"display:block;max-width:100%;max-height:560px;width:auto;height:auto;margin:0 auto;border-radius:4px;background:#fff\"><figcaption>Hot standby mode: the active server serves all clients and the standby takes over if it fails.<br>Image source: <a href=\"https://learn.microsoft.com/windows-server/networking/technologies/dhcp/dhcp-failover\" target=\"_blank\" rel=\"noopener noreferrer\">DHCP failover</a> (Microsoft Learn)</figcaption></figure>",
        "<figure class=\"topic-fig\"><img src=\"quiz_images/learn/dhcp-load-balance.png\" alt=\"Diagram of DHCP failover in load balance mode: DHCP1 serves 70 percent of clients and DHCP2 serves 30 percent.\" loading=\"lazy\" style=\"display:block;max-width:100%;max-height:560px;width:auto;height:auto;margin:0 auto;border-radius:4px;background:#fff\"><figcaption>Load balance mode: both servers answer clients, split by a percentage (here 70/30).<br>Image source: <a href=\"https://learn.microsoft.com/windows-server/networking/technologies/dhcp/dhcp-failover\" target=\"_blank\" rel=\"noopener noreferrer\">DHCP failover</a> (Microsoft Learn)</figcaption></figure>",
        "<h4>Troubleshooting IP addressing in hybrid environments</h4>",
        "<ul><li><strong>169.254.x.x (APIPA)</strong> on a Windows client means no DHCP server answered: check the server is authorized and running, the scope is active and not full, and the relay agent on the router points to the right server.</li><li>Duplicate addresses: an address inside the scope was also set statically (add an exclusion), or a rogue DHCP server is answering. Use <strong>DHCP guard</strong> on Hyper-V adapters to block rogue servers in VMs.</li><li><strong>Azure</strong> assigns VM addresses itself through its own DHCP service; you <strong>cannot</strong> serve Azure VMs from your own DHCP server, and broadcasts do not work in a virtual network. Set static private IPs on the Azure NIC, not inside Windows, or the VM can lose connectivity.</li><li>A Windows DHCP server running in Azure can serve <strong>on-premises</strong> clients only through an on-premises <strong>relay agent</strong>.</li><li>Overlapping address spaces between on-premises and Azure virtual networks break routing over VPN or ExpressRoute; plan non-overlapping ranges.</li><li>Useful tools: <code>ipconfig /all</code>, <code>ipconfig /release</code> and <code>/renew</code>, <code>Get-DhcpServerv4ScopeStatistics</code>, <code>Get-DhcpServerv4Lease</code>, <code>Test-NetConnection</code>, <code>Resolve-DnsName</code>, and Azure Network Watcher effective routes and IP flow verify.</li></ul>",
        "<figure class=\"topic-example\"><div class=\"topic-example-label\">Example</div><p>A branch office has a local DHCP server and the head office has a larger one. The admin creates a <strong>hot standby</strong> relationship with the branch server active and the head office server as standby with a 5% reserve, so branch clients keep getting addresses over the WAN if the local server fails.</p></figure>"
      ],
      "keypoint": "DHCP failover: two servers, IPv4 only; load balance 50:50 (default) or hot standby with 5% reserve; MCLT governs temporary leases; replicate scope changes manually. 169.254.x.x = no DHCP answer. Azure VMs get IPs only from Azure; set static IPs on the NIC.",
      "learnLinks": [
        {
          "title": "DHCP failover overview",
          "url": "https://learn.microsoft.com/windows-server/networking/technologies/dhcp/dhcp-failover"
        },
        {
          "title": "Manage DHCP failover relationships",
          "url": "https://learn.microsoft.com/windows-server/networking/technologies/dhcp/manage-dhcp-failover-relationships"
        },
        {
          "title": "Deploy a DHCP server in Azure on a virtual machine (relay scenario)",
          "url": "https://learn.microsoft.com/azure/virtual-network/how-to-dhcp-azure"
        }
      ],
      "code": "Add-DhcpServerv4Failover -ComputerName dhcp-br1.corp.contoso.com -Name 'BR1-HQ' -PartnerServer dhcp-hq1.corp.contoso.com -ScopeId 10.50.0.0 -ServerRole Active -ReservePercent 5 -MaxClientLeadTime 1:00:00 -AutoStateTransition $true -StateSwitchInterval 1:00:00 -SharedSecret 'S3cret!'\nInvoke-DhcpServerv4FailoverReplication -ComputerName dhcp-br1.corp.contoso.com -ScopeId 10.50.0.0\nGet-DhcpServerv4ScopeStatistics -ComputerName dhcp-br1.corp.contoso.com",
      "codeLang": "powershell",
      "codeExplain": [
        {
          "line": 1,
          "text": "Hot standby relationship (ServerRole/ReservePercent) with the branch server active and a 5% reserve on the standby."
        },
        {
          "line": 2,
          "text": "Pushes scope changes (options, reservations) to the partner; failover does not do this automatically."
        },
        {
          "line": 3,
          "text": "Shows free and in-use addresses; a full scope is a common cause of APIPA addresses."
        }
      ]
    }
  ],
  "knowledgeChecks": [
    [
      {
        "q": "Which zone type cannot be stored in Active Directory?",
        "opts": [
          [
            "A",
            "Primary"
          ],
          [
            "B",
            "Stub"
          ],
          [
            "C",
            "Secondary"
          ],
          [
            "D",
            "Reverse lookup"
          ]
        ],
        "ans": "C",
        "explain": "Secondary zones are read-only copies loaded by zone transfer; primary, stub and reverse lookup zones can be AD-integrated."
      },
      {
        "q": "Which replication scope is the default for a new AD-integrated zone created in DNS Manager or PowerShell on a DC?",
        "opts": [
          [
            "A",
            "All DNS servers on DCs in the domain"
          ],
          [
            "B",
            "All DNS servers on DCs in the forest"
          ],
          [
            "C",
            "All DCs in the domain (Legacy)"
          ],
          [
            "D",
            "A custom application partition"
          ]
        ],
        "ans": "A",
        "explain": "The Domain scope (DomainDnsZones) is the default for new AD-integrated zones."
      }
    ],
    [
      {
        "q": "With default aging settings, after how many days without a refresh does a record become stale?",
        "opts": [
          [
            "A",
            "7"
          ],
          [
            "B",
            "14"
          ],
          [
            "C",
            "21"
          ],
          [
            "D",
            "28"
          ]
        ],
        "ans": "B",
        "explain": "No-refresh 7 days plus refresh 7 days = 14 days; with a 7-day scavenging period it can survive up to about 21 days."
      },
      {
        "q": "Which record type lets clients locate domain controllers?",
        "opts": [
          [
            "A",
            "MX"
          ],
          [
            "B",
            "PTR"
          ],
          [
            "C",
            "CNAME"
          ],
          [
            "D",
            "SRV"
          ]
        ],
        "ans": "D",
        "explain": "Netlogon registers SRV records such as _ldap._tcp.dc._msdcs that clients query to find DCs."
      }
    ],
    [
      {
        "q": "Which option keeps working automatically when a partner domain adds or replaces its DNS servers?",
        "opts": [
          [
            "A",
            "Conditional forwarder"
          ],
          [
            "B",
            "Server-level forwarder"
          ],
          [
            "C",
            "Stub zone"
          ],
          [
            "D",
            "Root hints"
          ]
        ],
        "ans": "C",
        "explain": "A stub zone refreshes the NS records of the target zone, so it follows changes to the authoritative servers."
      },
      {
        "q": "Where can a conditional forwarder be stored so that all DCs in the forest receive it?",
        "opts": [
          [
            "A",
            "In AD DS with replication scope Forest"
          ],
          [
            "B",
            "In the root hints file"
          ],
          [
            "C",
            "In the HOSTS file of each DC"
          ],
          [
            "D",
            "In a Group Policy preference"
          ]
        ],
        "ans": "A",
        "explain": "Conditional forwarders can be AD-integrated with a Forest, Domain, Legacy or Custom replication scope."
      }
    ],
    [
      {
        "q": "What is the IP address of Azure-provided DNS inside a virtual network?",
        "opts": [
          [
            "A",
            "169.254.169.254"
          ],
          [
            "B",
            "10.0.0.1"
          ],
          [
            "C",
            "168.63.129.16"
          ],
          [
            "D",
            "8.8.8.8"
          ]
        ],
        "ans": "C",
        "explain": "Azure-provided DNS (and Private DNS zone resolution) is reached at the virtual IP 168.63.129.16."
      },
      {
        "q": "Which Azure DNS Private Resolver component do on-premises DNS servers forward queries to?",
        "opts": [
          [
            "A",
            "Outbound endpoint"
          ],
          [
            "B",
            "Inbound endpoint"
          ],
          [
            "C",
            "Forwarding ruleset"
          ],
          [
            "D",
            "Virtual network link"
          ]
        ],
        "ans": "B",
        "explain": "The inbound endpoint has a private IP that on-premises conditional forwarders target; outbound endpoints send queries from Azure out."
      }
    ],
    [
      {
        "q": "Which statement about DNS policies is correct?",
        "opts": [
          [
            "A",
            "They replicate with AD-integrated zones"
          ],
          [
            "B",
            "They are stored on each DNS server and must be copied"
          ],
          [
            "C",
            "They require DNSSEC"
          ],
          [
            "D",
            "They work only on secondary zones"
          ]
        ],
        "ans": "B",
        "explain": "DNS policies are stored locally on each server and are not replicated by Active Directory."
      },
      {
        "q": "Which DNSSEC key signs the DNSKEY record set of a zone?",
        "opts": [
          [
            "A",
            "Zone Signing Key"
          ],
          [
            "B",
            "Trust anchor"
          ],
          [
            "C",
            "NSEC3 key"
          ],
          [
            "D",
            "Key Signing Key"
          ]
        ],
        "ans": "D",
        "explain": "The KSK signs the DNSKEY set; the ZSK signs the other records in the zone."
      }
    ],
    [
      {
        "q": "Which cmdlet authorizes a DHCP server in Active Directory?",
        "opts": [
          [
            "A",
            "Add-DhcpServerInDC"
          ],
          [
            "B",
            "Set-DhcpServerv4Binding"
          ],
          [
            "C",
            "Add-DhcpServerSecurityGroup"
          ],
          [
            "D",
            "Register-DhcpServer"
          ]
        ],
        "ans": "A",
        "explain": "Add-DhcpServerInDC adds the server to the list of authorized DHCP servers in AD DS."
      },
      {
        "q": "Which DHCP option provides the default gateway?",
        "opts": [
          [
            "A",
            "006"
          ],
          [
            "B",
            "015"
          ],
          [
            "C",
            "003"
          ],
          [
            "D",
            "044"
          ]
        ],
        "ans": "C",
        "explain": "Option 003 is Router; 006 is DNS Servers and 015 is DNS Domain Name."
      }
    ],
    [
      {
        "q": "What is the default reserve percentage for the standby server in a hot standby DHCP failover relationship?",
        "opts": [
          [
            "A",
            "5%"
          ],
          [
            "B",
            "10%"
          ],
          [
            "C",
            "20%"
          ],
          [
            "D",
            "50%"
          ]
        ],
        "ans": "A",
        "explain": "Hot standby reserves 5% of free addresses for the standby server by default."
      },
      {
        "q": "A Windows client shows the address 169.254.33.7. What does this indicate?",
        "opts": [
          [
            "A",
            "The address was reserved"
          ],
          [
            "B",
            "The client has a static IP"
          ],
          [
            "C",
            "The lease is in the MCLT period"
          ],
          [
            "D",
            "No DHCP server answered the client"
          ]
        ],
        "ans": "D",
        "explain": "Automatic Private IP Addressing (169.254.0.0/16) is used when no DHCP server responds."
      }
    ]
  ],
  "numbers": [
    {
      "concept": "DNS aging defaults",
      "value": "7 + 7 days",
      "meaning": "Default no-refresh and refresh intervals; a record not refreshed for 14 days becomes stale.",
      "exam": "Records can survive about 21 days with the default 7-day scavenging period.",
      "source": "https://learn.microsoft.com/windows-server/networking/dns/aging-scavenging"
    },
    {
      "concept": "Scavenging period",
      "value": "7 days (minimum 1 hour)",
      "meaning": "How often a DNS server with automatic scavenging deletes stale records.",
      "exam": "Lower it to 1 to 3 days if stale records cause duplicate names.",
      "source": "https://learn.microsoft.com/windows-server/networking/dns/aging-scavenging"
    },
    {
      "concept": "Azure-provided DNS address",
      "value": "168.63.129.16",
      "meaning": "Virtual IP that answers DNS (and private zone) queries inside Azure virtual networks.",
      "exam": "Custom DNS servers in Azure must forward Azure names here; it is not reachable from on-premises.",
      "source": "https://learn.microsoft.com/azure/dns/private-dns-privatednszone"
    },
    {
      "concept": "DNS Private Resolver endpoint subnet",
      "value": "/28 to /24",
      "meaning": "Each inbound or outbound endpoint needs its own dedicated subnet delegated to Microsoft.Network/dnsResolvers.",
      "exam": "Endpoints cannot share a subnet or use one that holds other resources.",
      "source": "https://learn.microsoft.com/azure/dns/dns-private-resolver-overview"
    },
    {
      "concept": "Forwarding rules per ruleset",
      "value": "1,000",
      "meaning": "Maximum DNS forwarding rules in one Private Resolver ruleset; up to 6 targets per rule.",
      "exam": "One ruleset can be linked to many virtual networks (up to 500).",
      "source": "https://learn.microsoft.com/azure/dns/dns-private-resolver-overview"
    },
    {
      "concept": "Forwarding timeout to Azure DNS",
      "value": "More than 4 seconds",
      "meaning": "Recommended forwarding timeout when Windows DNS servers forward to Azure DNS.",
      "exam": "Short timeouts can make private zone names resolve to public IPs.",
      "source": "https://learn.microsoft.com/azure/virtual-network/virtual-networks-name-resolution-for-vms-and-role-instances"
    },
    {
      "concept": "DHCP load balance ratio",
      "value": "50:50",
      "meaning": "Default split of client requests between two failover partners in load balance mode.",
      "exam": "Any ratio from 0 to 100 is allowed.",
      "source": "https://learn.microsoft.com/windows-server/networking/technologies/dhcp/dhcp-failover"
    },
    {
      "concept": "Hot standby reserve",
      "value": "5%",
      "meaning": "Default share of free addresses held for the standby server.",
      "exam": "After the MCLT in partner-down state the standby can use the whole pool.",
      "source": "https://learn.microsoft.com/windows-server/networking/technologies/dhcp/dhcp-failover"
    },
    {
      "concept": "DHCP failover relationships per server",
      "value": "31",
      "meaning": "Maximum failover relationships on one DHCP server; each relationship has exactly two servers.",
      "exam": "Reuse relationships for many scopes instead of creating one per scope.",
      "source": "https://learn.microsoft.com/windows-server/networking/technologies/dhcp/manage-dhcp-failover-relationships"
    },
    {
      "concept": "Default DHCP lease",
      "value": "8 days",
      "meaning": "Default lease duration for a new Windows DHCP scope.",
      "exam": "Keep DNS no-refresh plus refresh at least as long as the lease to limit stale records.",
      "source": "https://learn.microsoft.com/powershell/module/dhcpserver/add-dhcpserverv4scope"
    }
  ],
  "numbersConfused": [
    {
      "a": "168.63.129.16",
      "b": "169.254.x.x",
      "tip": "168.63.129.16 is Azure's DNS and platform virtual IP; 169.254.x.x is the APIPA range a Windows client uses when no DHCP server answers."
    },
    {
      "a": "Hot standby 5%",
      "b": "Split scope 80/20",
      "tip": "5% is the reserve of a hot standby failover partner that shares the lease database; 80/20 is the legacy split-scope design where each server owns part of the range with no shared leases."
    }
  ],
  "learnLabs": [
    {
      "title": "Implement Windows Server DNS (module)",
      "url": "https://learn.microsoft.com/training/modules/implement-windows-server-dns/"
    },
    {
      "title": "Deploy and manage DHCP (module)",
      "url": "https://learn.microsoft.com/training/modules/deploy-manage-dynamic-host-configuration-protocol/"
    }
  ],
  "scenarios": [
    [
      "Contoso's on-premises users must resolve names in an Azure private DNS zone, and Azure VMs must resolve corp.contoso.com, without deploying DNS VMs in Azure. What do you deploy?",
      "An Azure DNS Private Resolver in the hub virtual network linked to the private zone. On-premises DNS servers get conditional forwarders to the inbound endpoint IP; an outbound endpoint with a forwarding ruleset sends corp.contoso.com queries to the on-premises DCs, and the ruleset is linked to the spoke virtual networks."
    ],
    [
      "A web farm must answer European users with a Dublin address and everyone else with a Seattle address, using the existing Windows DNS servers. What do you configure?",
      "DNS policies: a client subnet for Europe, a zone scope with the Dublin record, and a query resolution policy that maps the subnet to that scope. Copy the policy to every DNS server hosting the zone because policies are not replicated by AD."
    ],
    [
      "The DNS zone for corp.contoso.com contains hundreds of records for computers that were retired months ago. What should you do?",
      "Enable aging on the zone (no-refresh and refresh intervals), enable automatic scavenging on one DNS server, and optionally limit scavenging to that server. Records become stale after both intervals and are removed at the next scavenging pass."
    ],
    [
      "A branch office DHCP server must keep serving clients if it fails, using the head office DHCP server over the WAN, but the head office server should only answer when needed. What do you configure?",
      "A DHCP failover relationship in hot standby mode for the branch scopes, branch server active, head office server standby with a reserve (5% by default) and automatic state transition enabled."
    ],
    [
      "Users on a new VLAN get 169.254.x.x addresses although the DHCP server has an active scope for that subnet. What is the most likely cause?",
      "DHCP broadcasts are not reaching the server: configure a DHCP relay agent (IP helper) on the router interface for the new VLAN pointing to the DHCP server."
    ]
  ],
  "labs": [
    {
      "type": "click-match",
      "id": "ch4-lab-name-resolution",
      "title": "🎯 Match the Requirement to the Name Resolution Feature",
      "instructions": "Click a requirement, then click the feature that meets it.",
      "categories": [
        "Conditional forwarder",
        "Stub zone",
        "DNS Private Resolver",
        "DNS policy"
      ],
      "items": [
        {
          "text": "Send queries for one partner domain to two fixed IP addresses",
          "category": "Conditional forwarder"
        },
        {
          "text": "Store the forwarding setting in AD with Forest replication scope",
          "category": "Conditional forwarder"
        },
        {
          "text": "Automatically track a partner zone's changing name servers",
          "category": "Stub zone"
        },
        {
          "text": "Hold only SOA, NS and glue records of another zone",
          "category": "Stub zone"
        },
        {
          "text": "Let on-premises DNS servers resolve an Azure private zone",
          "category": "DNS Private Resolver"
        },
        {
          "text": "Forward corp.contoso.com from Azure VNets with a ruleset",
          "category": "DNS Private Resolver"
        },
        {
          "text": "Return different answers to internal and external clients from one server",
          "category": "DNS policy"
        },
        {
          "text": "Ignore all queries from a malicious subnet",
          "category": "DNS policy"
        }
      ]
    },
    {
      "type": "click-order",
      "id": "ch4-lab-dhcp-deploy",
      "title": "🧠 Order the Steps to Deploy a Highly Available DHCP Service",
      "instructions": "Put the steps in the order you would perform them.",
      "items": [
        "Install the DHCP Server role on both servers",
        "Authorize both servers in Active Directory",
        "Create the scope, exclusions and options on the first server",
        "Configure a failover relationship with the partner server",
        "Replicate later scope changes with Invoke-DhcpServerv4FailoverReplication"
      ],
      "answer": [
        "Install the DHCP Server role on both servers",
        "Authorize both servers in Active Directory",
        "Create the scope, exclusions and options on the first server",
        "Configure a failover relationship with the partner server",
        "Replicate later scope changes with Invoke-DhcpServerv4FailoverReplication"
      ]
    },
    {
      "type": "fill-blank",
      "id": "ch4-lab-dns-dhcp-values",
      "title": "✏️ DNS and DHCP Values Fill-In",
      "instructions": "Type the missing word or value.",
      "questions": [
        {
          "prompt": "Azure-provided DNS is reached at the virtual IP _____.",
          "answer": "168.63.129.16"
        },
        {
          "prompt": "With default aging settings a record becomes stale after _____ days.",
          "answer": "14"
        },
        {
          "prompt": "The DHCP option that supplies the default gateway is option _____.",
          "answer": "003"
        },
        {
          "prompt": "The table that tells Windows clients to require DNSSEC validation is the NR_____.",
          "answer": "PT"
        }
      ]
    }
  ],
  "flashcards": [
    {
      "term": "Active Directory-integrated zone",
      "def": "DNS zone stored in AD DS and replicated by AD replication, writable on every DNS server on a DC that holds it.",
      "notes": "Supports secure dynamic updates; replication scope Forest, Domain, Legacy or Custom."
    },
    {
      "term": "Secure dynamic update",
      "def": "Dynamic update mode in which only authenticated computers can create or change their records (Kerberos-signed).",
      "notes": "Only available for AD-integrated zones; their default setting."
    },
    {
      "term": "Stub zone",
      "def": "Zone that holds only the SOA, NS and glue A records of another zone, so it knows that zone's authoritative servers.",
      "notes": "Follows changes to the partner's name servers automatically."
    },
    {
      "term": "Conditional forwarder",
      "def": "Rule that sends queries for one DNS namespace to specific DNS servers.",
      "notes": "Can be stored in AD with a replication scope; created with Add-DnsServerConditionalForwarderZone."
    },
    {
      "term": "Aging and scavenging",
      "def": "Process that timestamps dynamic records and deletes those not refreshed within the no-refresh plus refresh intervals.",
      "notes": "Defaults 7 + 7 days; enable on the zone and on at least one server.",
      "learnModule": {
        "title": "Implement Windows Server DNS",
        "url": "https://learn.microsoft.com/training/modules/implement-windows-server-dns/"
      }
    },
    {
      "term": "Azure DNS Private Resolver",
      "def": "Managed Azure service with inbound and outbound endpoints for hybrid DNS between Azure virtual networks and on-premises networks.",
      "notes": "Dedicated /28 to /24 subnets; forwarding rulesets for outbound rules."
    },
    {
      "term": "Azure Private DNS zone",
      "def": "Private DNS zone resolvable only from virtual networks linked to it, with optional VM autoregistration.",
      "notes": "Resolved through 168.63.129.16; custom DNS servers must forward to it."
    },
    {
      "term": "Zone scope",
      "def": "Separate copy of a DNS zone that holds its own records, selected by a DNS policy.",
      "notes": "Used for split-brain and geo-location answers; dynamic updates only in the default scope."
    },
    {
      "term": "Key Signing Key",
      "def": "DNSSEC key that signs the DNSKEY records of a zone; its hash is published as a DS record in the parent.",
      "notes": "The Zone Signing Key signs all other records."
    },
    {
      "term": "Name Resolution Policy Table",
      "def": "Client-side rule table, usually deployed by Group Policy, that can require DNSSEC validation for a namespace.",
      "notes": "View with Get-DnsClientNrptPolicy."
    },
    {
      "term": "DHCP authorization",
      "def": "Listing a DHCP server in AD DS so that a domain-joined server is allowed to lease addresses.",
      "notes": "Add-DhcpServerInDC; unauthorized servers stop leasing.",
      "learnModule": {
        "title": "Deploy and manage DHCP",
        "url": "https://learn.microsoft.com/training/modules/deploy-manage-dynamic-host-configuration-protocol/"
      }
    },
    {
      "term": "DHCP failover",
      "def": "Relationship in which two DHCP servers share IPv4 scopes and lease data in load balance or hot standby mode.",
      "notes": "50:50 default load balance; 5% default hot standby reserve; scope changes need manual replication."
    },
    {
      "term": "MCLT",
      "def": "Maximum client lead time: the longest a failover partner can extend a lease beyond what its partner knows.",
      "notes": "Temporary leases last the MCLT; partner-down takeover waits for it."
    }
  ],
  "quiz": [
    {
      "q": "Which benefit is available only with AD-integrated DNS zones?",
      "opts": [
        "Reverse lookup",
        "Secure dynamic updates",
        "Zone transfers",
        "Root hints"
      ],
      "ans": 1,
      "topicIdx": 0,
      "exp": "Secure dynamic updates require the zone to be stored in AD DS."
    },
    {
      "q": "A record was last refreshed 10 days ago in a zone with default aging. What is its state?",
      "opts": [
        "Stale and will be deleted at the next scavenging pass",
        "Deleted already",
        "In the refresh interval",
        "In the no-refresh interval"
      ],
      "ans": 2,
      "topicIdx": 1,
      "exp": "Days 0 to 7 are the no-refresh interval and days 7 to 14 the refresh interval, so at day 10 the record can still be refreshed."
    },
    {
      "q": "You need every DC in the forest to forward queries for partner.com to 192.0.2.10 with no per-server setup. What should you create?",
      "opts": [
        "A server-level forwarder on one DC",
        "A conditional forwarder stored in AD with Forest scope",
        "A secondary zone on each DC",
        "A root hint for partner.com"
      ],
      "ans": 1,
      "topicIdx": 2,
      "exp": "An AD-integrated conditional forwarder replicates to all DNS servers on DCs in the chosen scope."
    },
    {
      "q": "Domain controllers in an Azure virtual network are set as its custom DNS servers. VMs can no longer resolve names in a linked Azure private DNS zone. What should you configure on the DCs?",
      "opts": [
        "Root hints",
        "A conditional forwarder for the zone to 168.63.129.16",
        "A stub zone for the zone pointing to 10.0.0.1",
        "DNSSEC signing"
      ],
      "ans": 1,
      "topicIdx": 3,
      "exp": "With custom DNS set, private zones are reached only if the custom servers forward to Azure DNS at 168.63.129.16."
    },
    {
      "q": "Which item is NOT used to build a geo-location DNS policy?",
      "opts": [
        "Client subnet",
        "Zone scope",
        "Query resolution policy",
        "DS record"
      ],
      "ans": 3,
      "topicIdx": 4,
      "exp": "DS records belong to DNSSEC; policies use client subnets, zone scopes and query resolution policies."
    },
    {
      "q": "Which tool should you use to check whether a DNS response includes DNSSEC signatures?",
      "opts": [
        "Resolve-DnsName -DnssecOk",
        "nslookup",
        "ipconfig /displaydns",
        "ping -a"
      ],
      "ans": 0,
      "topicIdx": 4,
      "exp": "nslookup is not DNSSEC-aware; Resolve-DnsName with -DnssecOk sets the DO bit and shows RRSIG data."
    },
    {
      "q": "Which configuration gives a network printer the same address every time while still receiving DHCP options?",
      "opts": [
        "An exclusion range",
        "A superscope",
        "A static IP inside the printer",
        "A DHCP reservation"
      ],
      "ans": 3,
      "topicIdx": 5,
      "exp": "A reservation binds an address to the printer's MAC address and still delivers scope options."
    },
    {
      "q": "Two DHCP servers in the same datacenter should share client load equally. Which failover mode should you use?",
      "opts": [
        "Load balance",
        "Hot standby",
        "Split scope",
        "Superscope"
      ],
      "ans": 0,
      "topicIdx": 6,
      "exp": "Load balance mode (default 50:50) suits partners in the same site."
    }
  ],
  "practice": [
    {
      "q": "Contoso has a single-domain forest with six domain controllers that run DNS. You create a new zone named apps.contoso.com and must ensure only domain-joined computers can register records in it and that all six DCs can accept updates. What should you configure?",
      "o": [
        "A file-based primary zone with nonsecure and secure updates",
        "An AD-integrated primary zone with secure dynamic updates",
        "A primary zone on one DC and secondary zones on the others",
        "A stub zone on every DC"
      ],
      "a": "B",
      "e": "An AD-integrated zone is writable on every DNS server on a DC that stores it, and secure dynamic updates allow only authenticated computers to register.",
      "w": {
        "A": "File-based zones have a single writable copy and cannot use secure-only updates.",
        "C": "Secondary zones are read-only, so only one DC could accept updates.",
        "D": "A stub zone holds only NS and SOA data and cannot accept host registrations."
      }
    },
    {
      "q": "Your forest contains contoso.com and two child domains. DNS servers on DCs in the child domains must host the contoso.com zone without zone transfers. What should you do?",
      "o": [
        "Change the replication scope of contoso.com to all DNS servers in the forest",
        "Create secondary zones for contoso.com in each child domain",
        "Create a conditional forwarder for contoso.com on each child DC",
        "Change the replication scope to all domain controllers in the domain"
      ],
      "a": "A",
      "e": "The Forest scope stores the zone in ForestDnsZones, which replicates to every DNS server on a DC in the forest.",
      "w": {
        "B": "Secondary zones depend on zone transfers, which the requirement excludes.",
        "C": "A conditional forwarder resolves names but does not host the zone.",
        "D": "Legacy scope keeps the zone in the domain partition of contoso.com only."
      }
    },
    {
      "q": "You enable aging with default intervals on the corp.contoso.com zone, but stale records are never removed. What is the most likely missing configuration?",
      "o": [
        "Secure dynamic updates on the zone",
        "A shorter refresh interval",
        "Automatic scavenging enabled on at least one DNS server",
        "A Forest replication scope"
      ],
      "a": "C",
      "e": "Aging marks records with timestamps, but deletion only happens when automatic scavenging is enabled on a DNS server that is allowed to scavenge the zone.",
      "w": {
        "A": "Secure updates control who can register, not record removal.",
        "B": "Shorter intervals make records stale sooner but nothing deletes them without scavenging.",
        "D": "The replication scope has no effect on scavenging."
      }
    },
    {
      "q": "A file server has a static IP address and registers its own DNS record every 24 hours. After you change the zone aging to a 6-hour no-refresh and 6-hour refresh interval, the server name intermittently fails to resolve. What should you do?",
      "o": [
        "Disable dynamic updates on the zone",
        "Lower the scavenging period to 1 hour",
        "Convert the zone to a file-based zone",
        "Increase the no-refresh plus refresh intervals to well over 24 hours"
      ],
      "a": "D",
      "e": "A 12-hour total is shorter than the 24-hour re-registration cycle, so the record goes stale and is scavenged before it refreshes; the intervals must exceed that cycle.",
      "w": {
        "A": "Disabling dynamic updates stops all clients from registering.",
        "B": "Scavenging more often removes the record sooner, making the problem worse.",
        "C": "File-based zones would lose AD replication and secure updates without fixing the timing."
      }
    },
    {
      "q": "Contoso is merging with Fabrikam. Fabrikam frequently replaces its DNS servers. Contoso DNS servers must keep resolving fabrikam.com without administrators updating IP addresses. What should you create on the Contoso DNS servers?",
      "o": [
        "A conditional forwarder for fabrikam.com",
        "A stub zone for fabrikam.com",
        "A server-level forwarder to Fabrikam",
        "A delegation for fabrikam.com"
      ],
      "a": "B",
      "e": "A stub zone retrieves and refreshes the NS and glue records of fabrikam.com, so it follows Fabrikam's server changes automatically.",
      "w": {
        "A": "Conditional forwarders use fixed IP addresses that must be updated by hand.",
        "C": "A server-level forwarder sends every unresolved query, including internet names, to Fabrikam.",
        "D": "Delegation only applies to child namespaces of a zone you host."
      }
    },
    {
      "q": "You want all DNS servers on domain controllers in the forest to forward queries for partner.local to 192.0.2.53 and 192.0.2.54. Which two settings should you use with Add-DnsServerConditionalForwarderZone? (Choose two.)",
      "o": [
        "-MasterServers 192.0.2.53,192.0.2.54",
        "-ZoneFile partner.local.dns",
        "-ReplicationScope Forest",
        "-DynamicUpdate Secure"
      ],
      "a": "AC",
      "e": "MasterServers lists the target DNS servers, and ReplicationScope Forest stores the conditional forwarder in AD so every DNS server on a DC in the forest receives it.",
      "w": {
        "B": "Conditional forwarders have no zone file parameter.",
        "D": "Dynamic update settings do not apply to conditional forwarders."
      }
    },
    {
      "q": "Azure VMs use the default Azure-provided DNS. A private DNS zone named azure.contoso.com exists, but VMs in the virtual network cannot resolve names in it. What should you do?",
      "o": [
        "Add a conditional forwarder on each VM",
        "Enable DNSSEC on the zone",
        "Set the virtual network DNS servers to 168.63.129.16",
        "Create a virtual network link between the zone and the virtual network"
      ],
      "a": "D",
      "e": "A private DNS zone resolves only from virtual networks linked to it, so the virtual network needs a link.",
      "w": {
        "A": "VMs cannot host conditional forwarders, and Azure DNS already handles their queries.",
        "B": "Azure documents DNSSEC signing for public DNS zones, and signing would not make an unlinked private zone resolvable anyway.",
        "C": "Azure-provided DNS is already in use by default; the missing piece is the link."
      }
    },
    {
      "q": "On-premises DNS servers must resolve records in an Azure private DNS zone. You deploy an Azure DNS Private Resolver in a virtual network linked to the zone. Which two actions should you perform? (Choose two.)",
      "o": [
        "Create an inbound endpoint in a dedicated subnet",
        "Create a forwarding ruleset linked to the on-premises network",
        "Point on-premises conditional forwarders for the zone to the inbound endpoint IP",
        "Point on-premises conditional forwarders to 168.63.129.16"
      ],
      "a": "AC",
      "e": "The inbound endpoint provides a reachable private IP for queries entering Azure, and on-premises DNS servers forward the zone to that IP.",
      "w": {
        "B": "Rulesets apply to queries leaving Azure through an outbound endpoint and link only to virtual networks.",
        "D": "168.63.129.16 is reachable only from inside Azure, not from on-premises."
      }
    },
    {
      "q": "Azure VMs must resolve names in the on-premises domain corp.contoso.com. You want a managed solution with no DNS VMs in Azure. What should you configure?",
      "o": [
        "An Azure private DNS zone named corp.contoso.com",
        "A custom DNS server setting of 168.63.129.16",
        "An inbound endpoint and conditional forwarders on the DCs",
        "A DNS Private Resolver outbound endpoint with a forwarding ruleset for corp.contoso.com linked to the VM virtual networks"
      ],
      "a": "D",
      "e": "An outbound endpoint with a ruleset forwards corp.contoso.com queries from linked virtual networks to the on-premises DNS servers.",
      "w": {
        "A": "A private zone with the same name would hide on-premises records instead of forwarding to them.",
        "B": "168.63.129.16 is already the default and has no knowledge of on-premises names.",
        "C": "An inbound endpoint handles queries coming into Azure, which is the opposite direction."
      }
    },
    {
      "q": "A DNS server must give internal clients the private address of www.career.contoso.com and give internet clients its public address. Which two items must you create? (Choose two.)",
      "o": [
        "A DNSSEC trust anchor",
        "A zone scope for the internal records",
        "A secondary zone for internal clients",
        "A query resolution policy that selects the internal scope for internal clients"
      ],
      "a": "BD",
      "e": "Split-brain DNS uses a separate zone scope for internal records and a query resolution policy that matches internal clients to that scope; external clients keep the default scope.",
      "w": {
        "A": "Trust anchors relate to DNSSEC validation, not split-brain answers.",
        "C": "A secondary zone holds the same records as the primary and cannot give different answers."
      }
    },
    {
      "q": "You configured geo-location DNS policies on DNS1, which hosts an AD-integrated zone also hosted on DNS2. Clients using DNS2 do not get location-based answers. What should you do?",
      "o": [
        "Change the zone replication scope to Forest",
        "Force AD replication between the DCs",
        "Copy the zone scopes and policies to DNS2 with Get- and Add- cmdlets",
        "Sign the zone with DNSSEC"
      ],
      "a": "C",
      "e": "DNS policies and zone scopes are stored locally and are not replicated by Active Directory, so they must be exported from DNS1 and added on DNS2.",
      "w": {
        "A": "Scope changes affect zone data, not locally stored policies.",
        "B": "AD replication does not carry DNS policies.",
        "D": "DNSSEC signs records but has nothing to do with policy distribution."
      }
    },
    {
      "q": "You sign the secure.contoso.com zone with DNSSEC. Clients must reject responses for that namespace that cannot be validated. What should you configure on the clients?",
      "o": [
        "A Name Resolution Policy Table rule that requires DNSSEC validation",
        "A trust anchor in each client HOSTS file",
        "Secure dynamic updates",
        "A DNS policy with Action DENY"
      ],
      "a": "A",
      "e": "An NRPT rule, usually deployed by Group Policy, tells the client to require validated DNSSEC responses for the namespace.",
      "w": {
        "B": "Trust anchors go on resolving DNS servers, not in client HOSTS files.",
        "C": "Secure dynamic updates control record registration, not validation.",
        "D": "DNS policies run on the server and do not make clients require validation."
      }
    },
    {
      "q": "You install the DHCP Server role on a new domain-joined server and create an active scope. Clients on the subnet still receive no addresses, and the DHCP console shows the server with a red arrow. What should you do?",
      "o": [
        "Create a superscope",
        "Authorize the server in Active Directory",
        "Add a reservation for each client",
        "Enable DHCP guard on the switch"
      ],
      "a": "B",
      "e": "A domain-joined DHCP server does not lease addresses until it is authorized in AD DS, which is what the red arrow indicates.",
      "w": {
        "A": "A superscope groups scopes but does not start leasing.",
        "C": "Reservations are for specific devices and still need an authorized server.",
        "D": "DHCP guard blocks DHCP servers and would make things worse."
      }
    },
    {
      "q": "Clients on a newly created VLAN 30 receive 169.254.x.x addresses. The DHCP server, on VLAN 10, has an active scope for VLAN 30 with free addresses. What should you configure?",
      "o": [
        "A DHCP reservation for each client",
        "A shorter lease duration",
        "A second scope on VLAN 10",
        "A DHCP relay agent on the VLAN 30 router interface"
      ],
      "a": "D",
      "e": "DHCP discovery is a broadcast that does not cross routers, so the VLAN 30 interface needs a relay agent (IP helper) that forwards requests to the server.",
      "w": {
        "A": "Reservations still need the request to reach the server.",
        "B": "Lease duration has no effect when requests never arrive.",
        "C": "Another scope on VLAN 10 does not fix the missing path from VLAN 30."
      }
    },
    {
      "q": "You configure DHCP failover between DHCP1 and DHCP2 in load balance mode. Later you add a reservation and change option 006 on DHCP1, but clients served by DHCP2 still get the old settings. Which two actions should you take? (Choose two.)",
      "o": [
        "Run Invoke-DhcpServerv4FailoverReplication on DHCP1",
        "Restart the DHCP Server service on DHCP2",
        "Delete and recreate the failover relationship",
        "Make future scope changes on one server and replicate them afterwards"
      ],
      "a": "AD",
      "e": "Failover synchronises leases but not scope configuration; replicate changes from the server that holds the correct settings and keep doing so after each change.",
      "w": {
        "B": "Restarting the service does not copy configuration.",
        "C": "Recreating the relationship is disruptive and unnecessary when replication is available."
      }
    },
    {
      "q": "A branch office has DHCP-BR and the head office has DHCP-HQ. DHCP-HQ must answer branch clients only if DHCP-BR is unavailable. Which failover configuration should you use?",
      "o": [
        "Load balance 50:50",
        "Load balance 100:0",
        "Hot standby with DHCP-BR active",
        "Split scope 80/20"
      ],
      "a": "C",
      "e": "Hot standby makes one server active and keeps the partner as a standby that serves clients from its reserve when the active server is unreachable.",
      "w": {
        "A": "Load balance makes both servers answer all the time.",
        "B": "Load balance always involves both servers in the hash and is not the documented design for a standby partner.",
        "D": "Split scope has no shared lease database and both servers answer at all times."
      }
    },
    {
      "q": "In a hot standby relationship the active DHCP server fails. The standby has used all its reserved addresses. When can the standby start leasing from the rest of the pool?",
      "o": [
        "After it moves to partner-down state and the MCLT expires",
        "Immediately after the active server stops responding",
        "Only after an administrator deletes the failover relationship",
        "After the scope lease duration expires"
      ],
      "a": "A",
      "e": "The standby uses only its reserve until it is in partner-down state and the maximum client lead time has passed; then it can use the entire free pool.",
      "w": {
        "B": "In communication-interrupted state the standby keeps to its reserve to avoid duplicate leases.",
        "C": "No deletion is needed; partner-down handles the takeover.",
        "D": "The scope lease duration is not the timer that controls takeover."
      }
    },
    {
      "q": "You migrate an application server to an Azure VM. To keep its address fixed, an administrator set a static IP inside Windows matching the current address, and you want to be sure the address never changes. What should you do?",
      "o": [
        "Deploy a Windows DHCP server in the virtual network and create a reservation",
        "Remove the static IP and set the private IP allocation to Static on the Azure network interface",
        "Add an exclusion range on the on-premises DHCP server",
        "Assign an APIPA address in the 169.254.0.0/16 range"
      ],
      "a": "B",
      "e": "Azure assigns VM addresses itself, so a fixed address is set on the NIC IP configuration as Static; the guest keeps using DHCP from Azure.",
      "w": {
        "A": "Azure VMs cannot be served by your own DHCP server; broadcasts do not reach it in a virtual network.",
        "C": "The on-premises DHCP server does not assign Azure VM addresses.",
        "D": "APIPA addresses are not routable and indicate a DHCP failure."
      }
    }
  ]
};
