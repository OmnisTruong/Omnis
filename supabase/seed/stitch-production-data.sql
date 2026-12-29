begin;

-- Reviewed target: one owner, one repeatable batch. No user data is updated or deleted.
do $$
declare
    target_owner constant uuid := '6b50ab81-51d2-4b7a-98c0-f7ab78c0ec1c';
    batch constant uuid := '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1';
    work_area uuid;
    learning_area uuid;
    health_area uuid;
    finance_area uuid;
    relationships_area uuid;
    home_area uuid;
    leisure_area uuid;
begin
    if not exists (select 1 from public.profiles where id = target_owner) then
        raise exception 'STITCH_SEED_OWNER_NOT_FOUND: %', target_owner;
    end if;

    -- Reuse pre-existing Life Areas by business key. Only rows created here carry
    -- the batch marker, so cleanup cannot claim profile-trigger defaults.
    insert into public.life_areas (owner_id, key, name, description, position, seed_batch_id)
    values
        (target_owner, 'work', 'Công việc', 'Mục tiêu, dự án và việc cần hoàn thành trong công việc.', 0, batch),
        (target_owner, 'learning', 'Học tập', 'Kỹ năng, tài liệu và lịch học tập.', 1, batch),
        (target_owner, 'health', 'Sức khỏe', 'Thói quen và lịch chăm sóc sức khỏe.', 2, batch),
        (target_owner, 'finance', 'Tài chính', 'Các việc và kế hoạch tài chính cá nhân.', 3, batch),
        (target_owner, 'relationships', 'Mối quan hệ', 'Gia đình, bạn bè và những cuộc hẹn quan trọng.', 4, batch),
        (target_owner, 'home', 'Nhà cửa', 'Không gian sống và việc duy trì nhà cửa.', 5, batch),
        (target_owner, 'leisure_experiences', 'Giải trí & trải nghiệm', 'Những trải nghiệm giúp nạp lại năng lượng.', 6, batch)
    on conflict (owner_id, key) do nothing;

    if exists (
        select 1
        from public.life_areas
        where id in (
            '10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002',
            '10000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000004',
            '10000000-0000-4000-8000-000000000005','10000000-0000-4000-8000-000000000006',
            '10000000-0000-4000-8000-000000000007'
        )
    ) then
        raise exception 'STITCH_SEED_ID_COLLISION: life_areas';
    end if;

    select id into work_area from public.life_areas where owner_id = target_owner and key = 'work';
    select id into learning_area from public.life_areas where owner_id = target_owner and key = 'learning';
    select id into health_area from public.life_areas where owner_id = target_owner and key = 'health';
    select id into finance_area from public.life_areas where owner_id = target_owner and key = 'finance';
    select id into relationships_area from public.life_areas where owner_id = target_owner and key = 'relationships';
    select id into home_area from public.life_areas where owner_id = target_owner and key = 'home';
    select id into leisure_area from public.life_areas where owner_id = target_owner and key = 'leisure_experiences';

    if array_length(array[
        work_area, learning_area, health_area, finance_area, relationships_area, home_area, leisure_area
    ], 1) <> 7 then
        raise exception 'STITCH_SEED_LIFE_AREAS_MISSING';
    end if;

    -- Existing Life Areas may have been created by the profile trigger. They are
    -- intentionally reused but never claimed by this batch or removed by cleanup.
    if exists (
        select 1
        from public.life_areas
        where owner_id = target_owner
          and id in (
              '10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002',
              '10000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000004',
              '10000000-0000-4000-8000-000000000005','10000000-0000-4000-8000-000000000006',
              '10000000-0000-4000-8000-000000000007'
          )
          and seed_batch_id is distinct from batch
    ) then
        raise exception 'STITCH_SEED_ID_COLLISION: life_areas';
    end if;

    -- Re-running must not silently accept a row modified after this batch was seeded.
    -- Date fields are deliberately excluded because the demo uses relative dates.
    if exists (
        select 1
        from public.life_areas a
        join (values
            ('10000000-0000-4000-8000-000000000001'::uuid, 'work', 'Công việc', 'Mục tiêu, dự án và việc cần hoàn thành trong công việc.', 0),
            ('10000000-0000-4000-8000-000000000002'::uuid, 'learning', 'Học tập', 'Kỹ năng, tài liệu và lịch học tập.', 1),
            ('10000000-0000-4000-8000-000000000003'::uuid, 'health', 'Sức khỏe', 'Thói quen và lịch chăm sóc sức khỏe.', 2),
            ('10000000-0000-4000-8000-000000000004'::uuid, 'finance', 'Tài chính', 'Các việc và kế hoạch tài chính cá nhân.', 3),
            ('10000000-0000-4000-8000-000000000005'::uuid, 'relationships', 'Mối quan hệ', 'Gia đình, bạn bè và những cuộc hẹn quan trọng.', 4),
            ('10000000-0000-4000-8000-000000000006'::uuid, 'home', 'Nhà cửa', 'Không gian sống và việc duy trì nhà cửa.', 5),
            ('10000000-0000-4000-8000-000000000007'::uuid, 'leisure_experiences', 'Giải trí & trải nghiệm', 'Những trải nghiệm giúp nạp lại năng lượng.', 6)
        ) expected(id, key, name, description, position) on expected.id = a.id
        where a.owner_id = target_owner and a.seed_batch_id = batch
          and (a.key, a.name, a.description, a.position) is distinct from
              (expected.key, expected.name, expected.description, expected.position)
    ) then
        raise exception 'STITCH_SEED_BATCH_ROW_CHANGED: life_areas';
    end if;

    if exists (
        select 1
        from public.projects p
        join (values
            ('20000000-0000-4000-8000-000000000001'::uuid, 'Q1 Roadmap', 'Chuẩn bị kế hoạch sản phẩm và nhịp làm việc cho quý mới.', work_area, 'active'::public.project_status, 'deep-work'),
            ('20000000-0000-4000-8000-000000000002'::uuid, 'Học TypeScript nâng cao', 'Hoàn thành lộ trình học và ghi chú lại các mẫu thiết kế chính.', learning_area, 'active'::public.project_status, 'evening'),
            ('20000000-0000-4000-8000-000000000003'::uuid, 'Sức khỏe cuối năm', 'Duy trì lịch khám, chạy bộ và ngủ đủ trong tháng này.', health_area, 'planned'::public.project_status, 'personal'),
            ('20000000-0000-4000-8000-000000000004'::uuid, 'Tổ chức tài chính cá nhân', 'Rà soát hóa đơn, ngân sách và các khoản gia hạn.', finance_area, 'active'::public.project_status, 'admin')
        ) expected(id, name, summary, life_area_id, status, work_context) on expected.id = p.id
        where p.owner_id = target_owner and p.seed_batch_id = batch
          and (p.name, p.summary, p.life_area_id, p.status, p.work_context) is distinct from
              (expected.name, expected.summary, expected.life_area_id, expected.status, expected.work_context)
    ) then
        raise exception 'STITCH_SEED_BATCH_ROW_CHANGED: projects';
    end if;

    if exists (
        select 1
        from public.tasks t
        join (values
            ('30000000-0000-4000-8000-000000000001'::uuid, 'Chuẩn bị tài liệu họp sáng thứ Năm', 'Tóm tắt quyết định và câu hỏi cần chốt.', 'todo'::public.task_status, 'high'::public.task_priority, work_area, '20000000-0000-4000-8000-000000000001'::uuid, 45),
            ('30000000-0000-4000-8000-000000000002'::uuid, 'Đồng bộ kế hoạch Q1 cùng nhóm sản phẩm', 'Đưa các mốc chính vào roadmap.', 'todo'::public.task_status, 'normal'::public.task_priority, work_area, '20000000-0000-4000-8000-000000000001'::uuid, 60),
            ('30000000-0000-4000-8000-000000000003'::uuid, 'Chuyển tiền đóng học phí khóa TypeScript', 'Kiểm tra lại thông tin chuyển khoản trước khi gửi.', 'todo'::public.task_status, 'high'::public.task_priority, finance_area, '20000000-0000-4000-8000-000000000004'::uuid, 15),
            ('30000000-0000-4000-8000-000000000004'::uuid, 'Chạy bộ 5km quanh công viên', 'Chạy nhẹ, không cần pace mục tiêu.', 'todo'::public.task_status, 'normal'::public.task_priority, health_area, '20000000-0000-4000-8000-000000000003'::uuid, 45),
            ('30000000-0000-4000-8000-000000000005'::uuid, 'Gọi điện hỏi thăm sức khỏe bố mẹ', 'Chủ động hỏi lịch khám tuần tới.', 'todo'::public.task_status, 'normal'::public.task_priority, relationships_area, null::uuid, 20),
            ('30000000-0000-4000-8000-000000000006'::uuid, 'Đọc 20 trang sách kiến trúc hệ thống', 'Ghi lại ba ý chính vào Knowledge.', 'todo'::public.task_status, 'normal'::public.task_priority, learning_area, '20000000-0000-4000-8000-000000000002'::uuid, 40),
            ('30000000-0000-4000-8000-000000000007'::uuid, 'Đặt lịch khám răng định kỳ', 'Chọn phòng khám thuận tiện sau giờ làm.', 'todo'::public.task_status, 'high'::public.task_priority, health_area, '20000000-0000-4000-8000-000000000003'::uuid, 10),
            ('30000000-0000-4000-8000-000000000008'::uuid, 'Gia hạn tên miền và hosting cá nhân', 'Kiểm tra chi phí gia hạn và phương thức thanh toán.', 'todo'::public.task_status, 'high'::public.task_priority, work_area, null::uuid, 20),
            ('30000000-0000-4000-8000-000000000009'::uuid, 'Đối soát sao kê thẻ tín dụng tháng 11', 'Đánh dấu các khoản chi chưa phân loại.', 'todo'::public.task_status, 'high'::public.task_priority, finance_area, '20000000-0000-4000-8000-000000000004'::uuid, 30),
            ('30000000-0000-4000-8000-000000000010'::uuid, 'Hoàn thành bản nháp onboarding', 'Viết xong nội dung và gửi nhóm review.', 'done'::public.task_status, 'normal'::public.task_priority, work_area, '20000000-0000-4000-8000-000000000001'::uuid, 60),
            ('30000000-0000-4000-8000-000000000011'::uuid, 'Đọc tài liệu về Postgres RLS', 'Tập trung vào policy ownership và test isolation.', 'in_progress'::public.task_status, 'normal'::public.task_priority, learning_area, '20000000-0000-4000-8000-000000000002'::uuid, 50),
            ('30000000-0000-4000-8000-000000000012'::uuid, 'Đặt ý tưởng mua quà sinh nhật', 'Ghi lại ba lựa chọn trước cuối tuần.', 'inbox'::public.task_status, 'low'::public.task_priority, relationships_area, null::uuid, 15)
        ) expected(id, title, description, status, priority, life_area_id, project_id, estimated_minutes) on expected.id = t.id
        where t.owner_id = target_owner and t.seed_batch_id = batch
          and (t.title, t.description, t.status, t.priority, t.life_area_id, t.project_id, t.estimated_minutes) is distinct from
              (expected.title, expected.description, expected.status, expected.priority, expected.life_area_id, expected.project_id, expected.estimated_minutes)
    ) then
        raise exception 'STITCH_SEED_BATCH_ROW_CHANGED: tasks';
    end if;

    -- Verify every owner-aware dependency before inserting any child record.
    if exists (
        select 1
        from public.life_areas
        where owner_id = target_owner
          and key in ('work', 'learning', 'health', 'finance', 'relationships', 'home', 'leisure_experiences')
          and id not in (work_area, learning_area, health_area, finance_area, relationships_area, home_area, leisure_area)
    ) then
        raise exception 'STITCH_SEED_DEPENDENCY_INVALID: life_areas';
    end if;

    if exists (
        select 1
        from public.projects
        where id in (
            '20000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000002',
            '20000000-0000-4000-8000-000000000003','20000000-0000-4000-8000-000000000004'
        )
          and owner_id <> target_owner
    ) then
        raise exception 'STITCH_SEED_DEPENDENCY_INVALID: projects_owner';
    end if;

    if exists (select 1 from public.projects where id in (
        '20000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000002',
        '20000000-0000-4000-8000-000000000003','20000000-0000-4000-8000-000000000004'
    ) and not (owner_id = target_owner and seed_batch_id = batch)) then
        raise exception 'STITCH_SEED_ID_COLLISION: projects';
    end if;
    insert into public.projects (id, owner_id, name, summary, life_area_id, status, target_date, work_context, seed_batch_id)
    values
        ('20000000-0000-4000-8000-000000000001', target_owner, 'Q1 Roadmap', 'Chuẩn bị kế hoạch sản phẩm và nhịp làm việc cho quý mới.', work_area, 'active', current_date + 28, 'deep-work', batch),
        ('20000000-0000-4000-8000-000000000002', target_owner, 'Học TypeScript nâng cao', 'Hoàn thành lộ trình học và ghi chú lại các mẫu thiết kế chính.', learning_area, 'active', current_date + 21, 'evening', batch),
        ('20000000-0000-4000-8000-000000000003', target_owner, 'Sức khỏe cuối năm', 'Duy trì lịch khám, chạy bộ và ngủ đủ trong tháng này.', health_area, 'planned', current_date + 45, 'personal', batch),
        ('20000000-0000-4000-8000-000000000004', target_owner, 'Tổ chức tài chính cá nhân', 'Rà soát hóa đơn, ngân sách và các khoản gia hạn.', finance_area, 'active', current_date + 14, 'admin', batch)
    on conflict (id) do nothing;

    if exists (select 1 from public.tasks where id in (
        '30000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000003',
        '30000000-0000-4000-8000-000000000004','30000000-0000-4000-8000-000000000005','30000000-0000-4000-8000-000000000006',
        '30000000-0000-4000-8000-000000000007','30000000-0000-4000-8000-000000000008','30000000-0000-4000-8000-000000000009',
        '30000000-0000-4000-8000-000000000010','30000000-0000-4000-8000-000000000011','30000000-0000-4000-8000-000000000012'
    ) and not (owner_id = target_owner and seed_batch_id = batch)) then
        raise exception 'STITCH_SEED_ID_COLLISION: tasks';
    end if;
    insert into public.tasks (id, owner_id, title, description, status, priority, life_area_id, project_id, scheduled_at, due_at, estimated_minutes, completed_at, seed_batch_id)
    values
        ('30000000-0000-4000-8000-000000000001', target_owner, 'Chuẩn bị tài liệu họp sáng thứ Năm', 'Tóm tắt quyết định và câu hỏi cần chốt.', 'todo', 'high', work_area, '20000000-0000-4000-8000-000000000001', current_date + time '10:30', current_date + time '12:00', 45, null, batch),
        ('30000000-0000-4000-8000-000000000002', target_owner, 'Đồng bộ kế hoạch Q1 cùng nhóm sản phẩm', 'Đưa các mốc chính vào roadmap.', 'todo', 'normal', work_area, '20000000-0000-4000-8000-000000000001', current_date + time '14:00', current_date + time '17:00', 60, null, batch),
        ('30000000-0000-4000-8000-000000000003', target_owner, 'Chuyển tiền đóng học phí khóa TypeScript', 'Kiểm tra lại thông tin chuyển khoản trước khi gửi.', 'todo', 'high', finance_area, '20000000-0000-4000-8000-000000000004', current_date + time '16:30', current_date + time '18:00', 15, null, batch),
        ('30000000-0000-4000-8000-000000000004', target_owner, 'Chạy bộ 5km quanh công viên', 'Chạy nhẹ, không cần pace mục tiêu.', 'todo', 'normal', health_area, '20000000-0000-4000-8000-000000000003', current_date + time '17:30', current_date + time '20:00', 45, null, batch),
        ('30000000-0000-4000-8000-000000000005', target_owner, 'Gọi điện hỏi thăm sức khỏe bố mẹ', 'Chủ động hỏi lịch khám tuần tới.', 'todo', 'normal', relationships_area, null, current_date + time '19:00', current_date + time '21:00', 20, null, batch),
        ('30000000-0000-4000-8000-000000000006', target_owner, 'Đọc 20 trang sách kiến trúc hệ thống', 'Ghi lại ba ý chính vào Knowledge.', 'todo', 'normal', learning_area, '20000000-0000-4000-8000-000000000002', current_date + time '20:00', current_date + time '22:00', 40, null, batch),
        ('30000000-0000-4000-8000-000000000007', target_owner, 'Đặt lịch khám răng định kỳ', 'Chọn phòng khám thuận tiện sau giờ làm.', 'todo', 'high', health_area, '20000000-0000-4000-8000-000000000003', current_date - 2 + time '09:00', current_date - 2 + time '17:00', 10, null, batch),
        ('30000000-0000-4000-8000-000000000008', target_owner, 'Gia hạn tên miền và hosting cá nhân', 'Kiểm tra chi phí gia hạn và phương thức thanh toán.', 'todo', 'high', work_area, null, null, current_date - 1 + time '17:00', 20, null, batch),
        ('30000000-0000-4000-8000-000000000009', target_owner, 'Đối soát sao kê thẻ tín dụng tháng 11', 'Đánh dấu các khoản chi chưa phân loại.', 'todo', 'high', finance_area, '20000000-0000-4000-8000-000000000004', null, current_date - 3 + time '18:00', 30, null, batch),
        ('30000000-0000-4000-8000-000000000010', target_owner, 'Hoàn thành bản nháp onboarding', 'Viết xong nội dung và gửi nhóm review.', 'done', 'normal', work_area, '20000000-0000-4000-8000-000000000001', current_date - 1 + time '11:00', current_date - 1 + time '17:00', 60, current_date - 1 + time '16:45', batch),
        ('30000000-0000-4000-8000-000000000011', target_owner, 'Đọc tài liệu về Postgres RLS', 'Tập trung vào policy ownership và test isolation.', 'in_progress', 'normal', learning_area, '20000000-0000-4000-8000-000000000002', current_date + time '08:30', current_date + time '11:00', 50, null, batch),
        ('30000000-0000-4000-8000-000000000012', target_owner, 'Đặt ý tưởng mua quà sinh nhật', 'Ghi lại ba lựa chọn trước cuối tuần.', 'inbox', 'low', relationships_area, null, null, null, 15, null, batch)
    on conflict (id) do nothing;

    if exists (select 1 from public.events where id in (
        '40000000-0000-4000-8000-000000000001','40000000-0000-4000-8000-000000000002',
        '40000000-0000-4000-8000-000000000003','40000000-0000-4000-8000-000000000004',
        '40000000-0000-4000-8000-000000000005'
    ) and not (owner_id = target_owner and seed_batch_id = batch)) then
        raise exception 'STITCH_SEED_ID_COLLISION: events';
    end if;
    insert into public.events (id, owner_id, title, start_at, end_at, life_area_id, location, description, seed_batch_id)
    values
        ('40000000-0000-4000-8000-000000000001', target_owner, 'Họp đồng bộ sản phẩm', current_date + time '14:00', current_date + time '15:00', work_area, 'Phòng họp A', 'Chốt các mốc Q1 và người phụ trách.', batch),
        ('40000000-0000-4000-8000-000000000002', target_owner, 'Deep work: roadmap', current_date + time '09:00', current_date + time '11:00', work_area, null, 'Tập trung viết roadmap không họp.', batch),
        ('40000000-0000-4000-8000-000000000003', target_owner, 'Khám sức khỏe định kỳ', current_date + 2 + time '08:30', current_date + 2 + time '09:30', health_area, 'Phòng khám trung tâm', 'Mang theo kết quả lần trước.', batch),
        ('40000000-0000-4000-8000-000000000004', target_owner, 'Lớp TypeScript trực tuyến', current_date + 3 + time '19:30', current_date + 3 + time '21:00', learning_area, 'Online', 'Buổi 4: Generic và type narrowing.', batch),
        ('40000000-0000-4000-8000-000000000005', target_owner, 'Bữa tối gia đình', current_date + 5 + time '18:30', current_date + 5 + time '20:30', relationships_area, 'Nhà hàng gần nhà', 'Đặt bàn trước.', batch)
    on conflict (id) do nothing;

    if exists (select 1 from public.notes where id in (
        '50000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000002',
        '50000000-0000-4000-8000-000000000003','50000000-0000-4000-8000-000000000004'
    ) and not (owner_id = target_owner and seed_batch_id = batch)) then
        raise exception 'STITCH_SEED_ID_COLLISION: notes';
    end if;
    insert into public.notes (id, owner_id, title, body_markdown, life_area_id, source_context, seed_batch_id)
    values
        ('50000000-0000-4000-8000-000000000001', target_owner, 'Q1 Roadmap — quyết định chính', '# Q1 Roadmap\n\n- Ưu tiên onboarding và độ tin cậy dữ liệu.\n- Chốt nhịp review thứ Sáu.\n- Ghi rõ owner cho từng mốc.', work_area, '{"source":"stitch-demo"}', batch),
        ('50000000-0000-4000-8000-000000000002', target_owner, 'Ghi chú TypeScript nâng cao', '# TypeScript\n\nGeneric, discriminated unions và type guards là ba chủ đề cần ôn lại.', learning_area, '{"source":"stitch-demo"}', batch),
        ('50000000-0000-4000-8000-000000000003', target_owner, 'Checklist khám sức khỏe', '# Khám sức khỏe\n\n- Mang giấy tờ\n- Nhịn ăn theo hướng dẫn\n- Đặt lịch tái khám nếu cần', health_area, '{"source":"stitch-demo"}', batch),
        ('50000000-0000-4000-8000-000000000004', target_owner, 'Ngân sách tháng này', '# Ngân sách\n\nTheo dõi các khoản gia hạn, học tập và chi phí gia đình.', finance_area, '{"source":"stitch-demo"}', batch)
    on conflict (id) do nothing;

    if exists (
        select 1 from public.note_task_links
        where owner_id = target_owner
          and (note_id, task_id) in (
              ('50000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001'),
              ('50000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000006'),
              ('50000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000007'),
              ('50000000-0000-4000-8000-000000000004', '30000000-0000-4000-8000-000000000009')
          )
          and seed_batch_id is distinct from batch
    ) then
        raise exception 'STITCH_SEED_LINK_COLLISION: note_task_links';
    end if;

    insert into public.note_task_links (owner_id, note_id, task_id, seed_batch_id)
    values
        (target_owner, '50000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', batch),
        (target_owner, '50000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000006', batch),
        (target_owner, '50000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000007', batch),
        (target_owner, '50000000-0000-4000-8000-000000000004', '30000000-0000-4000-8000-000000000009', batch)
    on conflict (owner_id, note_id, task_id) do nothing;

    if exists (
        select 1 from public.note_project_links
        where owner_id = target_owner
          and (note_id, project_id) in (
              ('50000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001'),
              ('50000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000002'),
              ('50000000-0000-4000-8000-000000000004', '20000000-0000-4000-8000-000000000004')
          )
          and seed_batch_id is distinct from batch
    ) then
        raise exception 'STITCH_SEED_LINK_COLLISION: note_project_links';
    end if;

    insert into public.note_project_links (owner_id, note_id, project_id, seed_batch_id)
    values
        (target_owner, '50000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', batch),
        (target_owner, '50000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000002', batch),
        (target_owner, '50000000-0000-4000-8000-000000000004', '20000000-0000-4000-8000-000000000004', batch)
    on conflict (owner_id, note_id, project_id) do nothing;

    if exists (select 1 from public.reminders where id in (
        '60000000-0000-4000-8000-000000000001','60000000-0000-4000-8000-000000000002','60000000-0000-4000-8000-000000000003'
    ) and not (owner_id = target_owner and seed_batch_id = batch)) then
        raise exception 'STITCH_SEED_ID_COLLISION: reminders';
    end if;
    insert into public.reminders (id, owner_id, message, remind_at, task_id, event_id, source_context, seed_batch_id)
    values
        ('60000000-0000-4000-8000-000000000001', target_owner, 'Nhắc gửi báo cáo thuế quý IV', current_date + time '16:00', '30000000-0000-4000-8000-000000000003', null, '{"source":"stitch-demo"}', batch),
        ('60000000-0000-4000-8000-000000000002', target_owner, 'Chuẩn bị cho lớp TypeScript', current_date + 3 + time '18:30', null, '40000000-0000-4000-8000-000000000004', '{"source":"stitch-demo"}', batch),
        ('60000000-0000-4000-8000-000000000003', target_owner, 'Gọi điện đặt lịch khám răng', current_date + time '09:00', '30000000-0000-4000-8000-000000000007', null, '{"source":"stitch-demo"}', batch)
    on conflict (id) do nothing;

    insert into public.notifications (id, owner_id, reminder_id, kind, title, body, seed_batch_id)
    values
        ('70000000-0000-4000-8000-000000000001', target_owner, '60000000-0000-4000-8000-000000000001', 'reminder', 'Đến giờ xử lý tài chính', 'Bạn có một việc ưu tiên cao đang chờ.', batch),
        ('70000000-0000-4000-8000-000000000002', target_owner, '60000000-0000-4000-8000-000000000003', 'reminder', 'Lịch khám răng', 'Đừng quên gọi phòng khám trong hôm nay.', batch)
    on conflict (id) do nothing;
end;
$$;

select 'life_areas' as table_name, count(*) as seeded_rows from public.life_areas where owner_id = '6b50ab81-51d2-4b7a-98c0-f7ab78c0ec1c' and seed_batch_id = '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1'
union all select 'projects', count(*) from public.projects where owner_id = '6b50ab81-51d2-4b7a-98c0-f7ab78c0ec1c' and seed_batch_id = '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1'
union all select 'tasks', count(*) from public.tasks where owner_id = '6b50ab81-51d2-4b7a-98c0-f7ab78c0ec1c' and seed_batch_id = '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1'
union all select 'events', count(*) from public.events where owner_id = '6b50ab81-51d2-4b7a-98c0-f7ab78c0ec1c' and seed_batch_id = '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1'
union all select 'notes', count(*) from public.notes where owner_id = '6b50ab81-51d2-4b7a-98c0-f7ab78c0ec1c' and seed_batch_id = '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1'
union all select 'note_task_links', count(*) from public.note_task_links where owner_id = '6b50ab81-51d2-4b7a-98c0-f7ab78c0ec1c' and seed_batch_id = '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1'
union all select 'note_project_links', count(*) from public.note_project_links where owner_id = '6b50ab81-51d2-4b7a-98c0-f7ab78c0ec1c' and seed_batch_id = '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1'
union all select 'reminders', count(*) from public.reminders where owner_id = '6b50ab81-51d2-4b7a-98c0-f7ab78c0ec1c' and seed_batch_id = '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1'
union all select 'notifications', count(*) from public.notifications where owner_id = '6b50ab81-51d2-4b7a-98c0-f7ab78c0ec1c' and seed_batch_id = '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1';

commit;
