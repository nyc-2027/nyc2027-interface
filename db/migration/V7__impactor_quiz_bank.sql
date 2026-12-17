-- Bilingual starter bank: 10 questions per quiz; the engine draws/shuffles 5.
-- Sources checked 2026-12-17. Answer keys stay in the server-only game tables.
-- A01 history: https://jci.cc/about/history-legacy/
-- A01 mission/vision/areas/acronym: https://jci.cc/about/
-- A01 age: https://lms.jci.cc/about-us
-- A01 event theme: event content supplied by the NYC 2027 COC.
-- A02 UNESCO: https://whc.unesco.org/en/list/1438/
-- A02 Tam Coc: https://dulichninhbinh.com.vn/en/index.php/item/1776
-- A02 national park: https://vietnam.travel/things-to-do/ninh-binh-an-oasis-nature-lovers/
-- A02 viewpoint: https://dulichninhbinh.com.vn/en/item/1781
-- A02 boats: https://vietnam.travel/things-to-do/guide-boat-tours-ninh-binh/

do $migration$
declare blocked text;
begin
 perform pg_advisory_xact_lock(20270115);
 if (select finalized from public.game_settings where id) then
  raise notice 'Quiz seed skipped: results are finalized. No questions were changed.';
  return;
 end if;
 select string_agg(distinct challenge_id, ', ') into blocked
 from public.game_attempts where challenge_id in ('A01','A02');
 if blocked is not null then
  raise notice 'Quiz seed skipped for %: attempts already exist. Existing questions and scores are preserved.', blocked;
 end if;

 with bank(key,challenge_id,prompt,choices,correct_index) as (values
  ('A01-01','A01','JCI là viết tắt của tên nào? / What does JCI stand for?',
   '["Junior Chamber International","Junior Community Initiative","Joint Chamber Institute","Japan Cooperation International"]'::jsonb,0),
  ('A01-02','A01','Ai khởi xướng phong trào tiền thân JCI? / Who started the movement that became JCI?',
   '["John F. Kennedy","Henry Giessenbier Jr.","Henry Ford","Walt Disney"]'::jsonb,1),
  ('A01-03','A01','Phong trào tiền thân JCI khởi đầu năm nào? / When did the movement that became JCI begin?',
   '["1945","1965","1915","2000"]'::jsonb,2),
  ('A01-04','A01','Phong trào tiền thân JCI bắt đầu ở đâu? / Where did the movement that became JCI begin?',
   '["Paris, Pháp / France","Tokyo, Nhật Bản / Japan","London, Anh / UK","St. Louis, Hoa Kỳ / USA"]'::jsonb,3),
  ('A01-05','A01','Độ tuổi hội viên JCI thông thường? / What is the usual JCI membership age range?',
   '["18–40","12–18","45–65","Trên 60 / Over 60"]'::jsonb,0),
  ('A01-06','A01','Sứ mệnh JCI hướng đến điều gì? / What is central to the JCI mission?',
   '["Chỉ tổ chức du lịch / Only arranging travel","Phát triển lãnh đạo trẻ, tạo thay đổi tích cực / Developing young leaders for positive change","Chỉ thi đấu thể thao / Only playing sports","Chỉ bán sản phẩm / Only selling products"]'::jsonb,1),
  ('A01-07','A01','Tầm nhìn JCI tập trung vào ai? / Who is at the heart of the JCI vision?',
   '["Chỉ các vận động viên / Athletes only","Chỉ các nhà nghiên cứu / Researchers only","Mạng lưới lãnh đạo trẻ toàn cầu / A worldwide network of young leaders","Chỉ khách du lịch / Tourists only"]'::jsonb,2),
  ('A01-08','A01','JCI có bao nhiêu lĩnh vực phát triển chính? / How many main development areas does JCI have?',
   '["2","3","6","4"]'::jsonb,3),
  ('A01-09','A01','Đâu là một lĩnh vực phát triển của JCI? / Which is a JCI development area?',
   '["Hợp tác quốc tế / International cooperation","Khai thác khoáng sản / Mineral extraction","Huấn luyện quân sự / Military training","Thám hiểm vũ trụ / Space exploration"]'::jsonb,0),
  ('A01-10','A01','Thông điệp NYC 2027 là gì? / What is the NYC 2027 theme?',
   '["Beyond the Horizon","Leading for Impact","Race to the Top","A World of Wonders"]'::jsonb,1),

  ('A02-01','A02','Tràng An được UNESCO ghi danh năm nào? / In which year was Trang An inscribed by UNESCO?',
   '["2004","2009","2014","2020"]'::jsonb,2),
  ('A02-02','A02','Tràng An thuộc loại Di sản Thế giới nào? / What type of World Heritage property is Trang An?',
   '["Chỉ văn hóa / Cultural only","Chỉ thiên nhiên / Natural only","Chỉ di sản công nghiệp / Industrial only","Hỗn hợp văn hóa và thiên nhiên / Mixed cultural and natural"]'::jsonb,3),
  ('A02-03','A02','Địa hình nổi bật của Tràng An là gì? / What landscape characterizes Trang An?',
   '["Núi đá vôi và thung lũng ngập nước / Limestone peaks and flooded valleys","Sa mạc cát / Sandy desert","Sông băng / Glaciers","Đồng cỏ băng giá / Frozen grassland"]'::jsonb,0),
  ('A02-04','A02','Tên Tam Cốc có nghĩa là gì? / What does Tam Coc mean?',
   '["Ba ngọn núi / Three mountains","Ba hang động / Three caves","Ba dòng sông / Three rivers","Ba ngôi đền / Three temples"]'::jsonb,1),
  ('A02-05','A02','Đi thuyền Tam Cốc trên sông nào? / Which river carries the Tam Coc boat route?',
   '["Sông Hương / Perfume River","Sông Hàn / Han River","Sông Ngô Đồng / Ngo Dong River","Sông Thu Bồn / Thu Bon River"]'::jsonb,2),
  ('A02-06','A02','Vườn quốc gia đầu tiên của Việt Nam? / Which was Vietnam’s first national park?',
   '["Cát Tiên / Cat Tien","Ba Vì / Ba Vi","Bạch Mã / Bach Ma","Cúc Phương / Cuc Phuong"]'::jsonb,3),
  ('A02-07','A02','Điểm nào nổi tiếng với góc nhìn trên cao xuống Tam Cốc? / Which spot overlooks Tam Coc from above?',
   '["Hang Múa / Hang Mua","Chợ Bến Thành / Ben Thanh Market","Cầu Rồng / Dragon Bridge","Bến Ninh Kiều / Ninh Kieu Wharf"]'::jsonb,0),
  ('A02-08','A02','Cố đô nào nằm trong quần thể Tràng An? / Which ancient capital lies within the Trang An complex?',
   '["Hội An / Hoi An","Hoa Lư / Hoa Lu","Mỹ Sơn / My Son","Đà Lạt / Da Lat"]'::jsonb,1),
  ('A02-09','A02','Trải nghiệm tiêu biểu để ngắm sông nước Tràng An? / What is a signature way to explore Trang An’s waterways?',
   '["Trượt tuyết / Skiing","Lặn biển san hô / Coral reef diving","Đi thuyền có người chèo / Taking a rowed boat","Đi tàu điện ngầm / Taking the subway"]'::jsonb,2),
  ('A02-10','A02','Ba hang của Tam Cốc là những hang nào? / Which three caves make up Tam Coc?',
   '["Sửng Sốt, Thiên Cung, Đầu Gỗ / Sung Sot, Thien Cung, Dau Go","Sơn Đoòng, Én, Tối / Son Doong, En, Toi","Phong Nha, Tiên Sơn, Thiên Đường / Phong Nha, Tien Son, Thien Duong","Cả, Hai, Ba / Ca, Hai, Ba"]'::jsonb,3)
 )
 insert into public.game_questions(id,challenge_id,prompt,choices,correct_index,published)
 select md5('nyc2027:quiz:v1:'||bank.key)::uuid,bank.challenge_id,bank.prompt,bank.choices,bank.correct_index,true
 from bank
 where not exists(select 1 from public.game_attempts a where a.challenge_id=bank.challenge_id)
 on conflict(id) do nothing;
 -- Deliberately keep the current challenge statuses and opening times unchanged.
end
$migration$;
