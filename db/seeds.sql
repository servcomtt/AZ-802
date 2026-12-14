-- =============================================================
-- Study Buddy — Seed Data
-- Works with both PostgreSQL and SQLite.
-- Run AFTER schema creation.
--
-- Provides:
--   • 1 admin user     (admin@studybuddy.local / password)
--   • 1 demo student   (student@studybuddy.local / password)
--   • 1 course         from course.config.js (content block below is generated)
--   • 1 module per chapter, 1 lab record per lab activity (generated)
--   • 2 enrollments    both demo users enrolled in the course
--   • 2 entitlements   student gets access to all labs
--
-- IMPORTANT: Replace password hashes before production use.
-- Hashes below are bcrypt rounds=10 of "password" (the well-known
-- sample hash; it is NOT "changeme123"). server.js refuses to start in production
-- while these accounts exist.
-- Generate fresh hashes:  node -e "require('bcryptjs').hash('yourpassword',10).then(console.log)"
-- =============================================================


-- =============================================================
-- USERS
-- =============================================================

INSERT INTO users (id, email, display_name, password_hash, role, is_active, settings_json)
VALUES
  (
    'u-admin-0000-0000-000000000001',
    'admin@studybuddy.local',
    'Study Buddy Admin',
    '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', -- password
    'admin',
    1,
    '{}'
  ),
  (
    'u-demo-0000-0000-000000000002',
    'student@studybuddy.local',
    'Demo Student',
    '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', -- password
    'student',
    1,
    '{"fontSize":"15","fontFamily":"system","lineHeight":"1.6","theme":"default","reduceMotion":"0","boldText":"0","underlineLinks":"0"}'
  );


-- =============================================================
-- COURSES
-- =============================================================

-- @@BEGIN content@@
INSERT INTO courses (id, slug, exam_code, title, description, vendor, version, chapter_count, passing_score, is_active)
VALUES (
  'c-az802-0000-0000-000000000001',
  'az802',
  'AZ-802',
  'Microsoft Certified: Windows Server Administrator Associate (AZ-802)',
  'Study Buddy for Exam AZ-802: Administering Windows Server — AD DS, hybrid management with Azure Arc, Hyper-V and Azure VMs, DNS and DHCP, storage and file services, security and troubleshooting.',
  'Microsoft',
  '2026',
  7,
  70.00,
  1
);

INSERT INTO modules (id, course_id, slug, title, sort_order, topic_count, flashcard_count, quiz_question_count, is_active)
VALUES
  ('m-ch1-0000-0000-000000000001', 'c-az802-0000-0000-000000000001', 'ch1', 'Active Directory Domain Services', 1, 8, 12, 8, 1),
  ('m-ch2-0000-0000-000000000002', 'c-az802-0000-0000-000000000001', 'ch2', 'Hybrid Management', 2, 6, 12, 8, 1),
  ('m-ch3-0000-0000-000000000003', 'c-az802-0000-0000-000000000001', 'ch3', 'Hyper-V and Azure Virtual Machines', 3, 7, 13, 8, 1),
  ('m-ch4-0000-0000-000000000004', 'c-az802-0000-0000-000000000001', 'ch4', 'DNS and DHCP', 4, 7, 13, 8, 1),
  ('m-ch5-0000-0000-000000000005', 'c-az802-0000-0000-000000000001', 'ch5', 'Storage and File Services', 5, 8, 12, 9, 1),
  ('m-ch6-0000-0000-000000000006', 'c-az802-0000-0000-000000000001', 'ch6', 'Securing Windows Server and AD DS', 6, 8, 13, 8, 1),
  ('m-ch7-0000-0000-000000000007', 'c-az802-0000-0000-000000000001', 'ch7', 'Monitoring and Troubleshooting', 7, 8, 12, 9, 1);

INSERT INTO labs (id, module_id, activity_id, title, lab_type, instructions, max_score, passing_score, sort_order, is_active)
VALUES
  ('l-ch1-01', 'm-ch1-0000-0000-000000000001', 'ch1-lab-fsmo-scope', 'Match the FSMO Role to its Scope', 'click-match', 'Click a role, then click whether there is one per forest or one per domain.', 100, 70, 1, 1),
  ('l-ch1-02', 'm-ch1-0000-0000-000000000001', 'ch1-lab-gpo-order', 'Order Group Policy Processing', 'click-order', 'Put the GPO locations in the order the client processes them, first to last.', 100, 70, 2, 1),
  ('l-ch1-03', 'm-ch1-0000-0000-000000000001', 'ch1-lab-adds-terms', 'AD DS Terms Fill-In', 'fill-blank', 'Type the missing term.', 100, 70, 3, 1),
  ('l-ch2-01', 'm-ch2-0000-0000-000000000002', 'ch2-lab-remote-tools', 'Match the Requirement to the Remote Management Tool', 'click-match', 'Click a requirement, then click the tool that meets it best.', 100, 70, 1, 1),
  ('l-ch2-02', 'm-ch2-0000-0000-000000000002', 'ch2-lab-arc-onboard', 'Order the Steps to Patch On-Premises Servers with Azure Update Manager', 'click-order', 'Put the steps in the order you would perform them.', 100, 70, 2, 1),
  ('l-ch2-03', 'm-ch2-0000-0000-000000000002', 'ch2-lab-hybrid-terms', 'Hybrid Management Fill-In', 'fill-blank', 'Type the missing word or value.', 100, 70, 3, 1),
  ('l-ch3-01', 'm-ch3-0000-0000-000000000003', 'ch3-lab-hyperv-features', 'Match the Requirement to the Hyper-V Feature', 'click-match', 'Click a requirement, then click the feature that meets it.', 100, 70, 1, 1),
  ('l-ch3-02', 'm-ch3-0000-0000-000000000003', 'ch3-lab-azure-resize', 'Order the Steps to Resize an Azure VM to an Unavailable Size', 'click-order', 'Put the steps in the order you would perform them.', 100, 70, 2, 1),
  ('l-ch3-03', 'm-ch3-0000-0000-000000000003', 'ch3-lab-vm-values', 'Virtual Machine Values Fill-In', 'fill-blank', 'Type the missing word or value.', 100, 70, 3, 1),
  ('l-ch4-01', 'm-ch4-0000-0000-000000000004', 'ch4-lab-name-resolution', 'Match the Requirement to the Name Resolution Feature', 'click-match', 'Click a requirement, then click the feature that meets it.', 100, 70, 1, 1),
  ('l-ch4-02', 'm-ch4-0000-0000-000000000004', 'ch4-lab-dhcp-deploy', 'Order the Steps to Deploy a Highly Available DHCP Service', 'click-order', 'Put the steps in the order you would perform them.', 100, 70, 2, 1),
  ('l-ch4-03', 'm-ch4-0000-0000-000000000004', 'ch4-lab-dns-dhcp-values', 'DNS and DHCP Values Fill-In', 'fill-blank', 'Type the missing word or value.', 100, 70, 3, 1),
  ('l-ch5-01', 'm-ch5-0000-0000-000000000005', 'ch5-lab-storage-tech', 'Match the requirement to the storage technology', 'click-match', 'Click a requirement, then click the technology that meets it.', 100, 70, 1, 1),
  ('l-ch5-02', 'm-ch5-0000-0000-000000000005', 'ch5-lab-dfsr-to-afs', 'Order the DFS-R to Azure File Sync migration', 'click-order', 'Put the documented migration steps in the right order.', 100, 70, 2, 1),
  ('l-ch5-03', 'm-ch5-0000-0000-000000000005', 'ch5-lab-storage-terms', 'Storage terms fill-in', 'fill-blank', 'Type the missing term.', 100, 70, 3, 1),
  ('l-ch6-01', 'm-ch6-0000-0000-000000000006', 'ch6-lab-feature-match', 'Match the Requirement to the Security Feature', 'click-match', 'Click a requirement, then click the feature that meets it.', 100, 70, 1, 1),
  ('l-ch6-02', 'm-ch6-0000-0000-000000000006', 'ch6-lab-laps-order', 'Order the Windows LAPS Deployment with AD Backup', 'click-order', 'Put the steps in the order you perform them.', 100, 70, 2, 1),
  ('l-ch6-03', 'm-ch6-0000-0000-000000000006', 'ch6-lab-security-terms', 'Security Terms Fill-In', 'fill-blank', 'Type the missing term.', 100, 70, 3, 1),
  ('l-ch7-01', 'm-ch7-0000-0000-000000000007', 'ch7-lab-tools', 'Match the symptom to the first tool', 'click-match', 'Click a symptom, then click the tool you would use first.', 100, 70, 1, 1),
  ('l-ch7-02', 'm-ch7-0000-0000-000000000007', 'ch7-lab-sysvol-d4', 'Order an authoritative SYSVOL restore', 'click-order', 'Put the steps of an authoritative (D4) DFSR SYSVOL synchronization in order.', 100, 70, 2, 1),
  ('l-ch7-03', 'm-ch7-0000-0000-000000000007', 'ch7-lab-monitor-terms', 'Monitoring and troubleshooting fill-in', 'fill-blank', 'Type the missing term.', 100, 70, 3, 1);

INSERT INTO course_enrollments (id, user_id, course_id, enrolled_by, is_active)
VALUES
  ('e-admin-sx-0000000000001', 'u-admin-0000-0000-000000000001', 'c-az802-0000-0000-000000000001', 'u-admin-0000-0000-000000000001', 1),
  ('e-demo-sx-00000000000001', 'u-demo-0000-0000-000000000002',  'c-az802-0000-0000-000000000001', 'u-admin-0000-0000-000000000001', 1);

INSERT INTO user_lab_entitlements (id, user_id, lab_id, granted_by)
SELECT 'ent-demo-' || l.id, 'u-demo-0000-0000-000000000002', l.id, 'u-admin-0000-0000-000000000001'
FROM labs l
WHERE l.module_id IN ('m-ch1-0000-0000-000000000001', 'm-ch2-0000-0000-000000000002', 'm-ch3-0000-0000-000000000003', 'm-ch4-0000-0000-000000000004', 'm-ch5-0000-0000-000000000005', 'm-ch6-0000-0000-000000000006', 'm-ch7-0000-0000-000000000007');
-- @@END content@@
