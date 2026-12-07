-- TeaGuard v0.5: Seed SAG Deterministic Pesticide Registry (30 rows) & Incompatibility Matrix (6 rows)

insert into public.pesticide_registry (
  agent_id, standard_name, aliases, agent_category, is_banned_on_tea, ban_reason,
  phi_days, max_uses_per_season, dilution_ratio, bucket_15l_ml, sunlight_sensitive,
  target_pests, application_note, standard_ref
) values
  ('ban-acephate', '乙酰甲胺磷', array['高灭磷','甲胺磷']::text[], 'banned', true, '水溶性高残留有机磷，极易在茶芽富集超标，国家明令茶树禁用。', null, null, null, null, false, '{}'::text[], '严禁在茶树上使用。', '农业农村部禁限用农药公告'),
  ('ban-carbofuran', '克百威', array['呋喃丹','涕灭威']::text[], 'banned', true, '剧毒氨基甲酸酯类，严禁用于茶园土壤处理或喷雾。', null, null, null, null, false, '{}'::text[], '严禁在茶园使用。', '农业农村部禁限用农药公告'),
  ('ban-chlorpyrifos-tea', '毒死蜱', array['乐斯本']::text[], 'banned', true, '茶叶水浸出率与农残超标高风险品种，茶叶生产严禁使用。', null, null, null, null, false, '{}'::text[], '茶园严禁喷施毒死蜱。', '茶叶绿色防控禁限用规范'),
  ('ban-dicofol', '三氯杀螨醇', array['开乐散']::text[], 'banned', true, '含滴滴涕杂质残留，国家早在茶树上全面禁用。', null, null, null, null, false, '{}'::text[], '严禁在茶树上使用。', '农业农村部禁限用农药公告'),
  ('ban-endosulfan', '硫丹', array['赛丹']::text[], 'banned', true, '持久性有机污染物，国家已全面禁止使用。', null, null, null, null, false, '{}'::text[], '全面禁用。', '农业农村部第2552号公告'),
  ('ban-fenvalerate', '氰戊菊酯', array['来福灵','速灭杀丁']::text[], 'banned', true, '农业农村部明令禁止在茶树上使用，脂溶性强、茶叶农残检出率极高，出口与内销抽检零容忍。', null, null, null, null, false, '{}'::text[], '严禁在茶园任何时期使用。', '农业农村部禁限用农药公告'),
  ('ban-fipronil', '氟虫腈', array['锐劲特']::text[], 'banned', true, '对蜜蜂及水生生物剧毒且代谢物残留期极长，禁止在茶树上使用。', null, null, null, null, false, '{}'::text[], '严禁在茶树上使用。', '农业农村部第1157号公告'),
  ('ban-isocarbophos', '水胺硫磷', array['胺丙畏']::text[], 'banned', true, '高毒有机磷农药，国家明令禁止在茶树及所有农作物上使用。', null, null, null, null, false, '{}'::text[], '全面禁用违禁农药。', '农业农村部禁限用农药公告'),
  ('ban-methomyl', '灭多威', array['万灵']::text[], 'banned', true, '高毒氨基甲酸酯类农药，国家明令禁止在茶树上使用。', null, null, null, null, false, '{}'::text[], '严禁在茶园使用。', '农业农村部禁限用农药公告'),
  ('ban-omethoate', '氧乐果', array['氧化乐果','乐果']::text[], 'banned', true, '高毒内吸有机磷农药，禁止在茶树上使用。', null, null, null, null, false, '{}'::text[], '严禁在茶树上使用。', '农业农村部禁限用农药公告'),
  ('ban-paraquat-glyphosate', '草甘膦直喷茶蓬/百草枯', array['百草枯','克无踪','草甘膦喷茶树']::text[], 'banned', true, '百草枯已全面禁用；草甘膦具有强内吸传导药害与茶叶草甘膦残留风险，严禁喷及茶蓬枝叶。', null, null, null, null, false, '{}'::text[], '茶行控草优先采用人工割草、防草布或覆草，严禁除草剂雾滴飘移至茶树。', 'GB 2763 茶叶草甘膦限量控制规范'),
  ('bio-aschersonia', '韦伯虫座孢菌', array['粉虱真菌']::text[], 'microbial', false, null, 0, 2, '500倍菌液', '15升桶兑 30毫升', true, array['spiny-whitefly']::text[], '黑刺粉虱专化寄生真菌，梅雨高湿季喷透中下部叶背，安全间隔期0天，严禁混配杀菌剂。', '南方茶区生物防治规程'),
  ('bio-bacillus-subtilis', '1000亿芽孢/克 枯草芽孢杆菌', array['枯草芽孢杆菌']::text[], 'microbial', false, null, 0, 3, '600-800倍液', '15升桶兑 20-25克', true, array['blister-blight','anthracnose','white-scab']::text[], '活体有益细菌，安全间隔期0天；必须在阴天或傍晚16:30后喷施，严禁与杀菌剂及铜制剂同桶混用。', 'NY/T 绿色食品茶叶准则'),
  ('bio-beauveria', '球孢白僵菌可湿性粉剂', array['白僵菌']::text[], 'microbial', false, null, 0, 3, '300-500倍液', '15升桶兑 30-40克', true, array['leafhopper','tea-leaf-beetle']::text[], '昆虫病原真菌，高湿天气（湿度>80%）防效最佳，安全间隔期0天；严禁与任何化学杀菌剂混用。', '全国茶园绿色防控主推技术'),
  ('bio-bt', '苏云金杆菌 (Bt)', array['苏云金杆菌','Bt乳剂']::text[], 'microbial', false, null, 0, 3, '500-800倍液', '15升桶兑 25-30毫升', true, array['tea-geometrid','tea-tussock-moth']::text[], '针对鳞翅目低龄幼虫（1-2龄期）胃毒见效，安全间隔期0天；傍晚施药，禁混碱性农药。', 'NY/T 绿色食品茶叶准则'),
  ('bio-eonpv', '茶尺蠖核型多角体病毒 (EoNPV)', array['茶尺蠖病毒','茶毛虫病毒']::text[], 'microbial', false, null, 0, 2, '1000倍液', '15升桶兑 15毫升', true, array['tea-geometrid','tea-tussock-moth']::text[], '专一性昆虫病毒，在第1、2、5、6代1-2龄幼虫期傍晚喷雾，持效长且不伤天敌，安全间隔期0天。', '中国农科院茶叶研究所规程'),
  ('bot-azadirachtin', '0.3% 印楝素乳油', array['印楝素']::text[], 'botanical', false, null, 3, 2, '800-1000倍液', '15升桶兑 15-18毫升', true, array['leafhopper','tea-thrips','green-mirid-bug']::text[], '植物源拒食生长调节剂，安全间隔期3天；见光易分解，务必傍晚打透叶背。', 'GB 2763 & 有机/绿色茶园参考名录'),
  ('bio-ningnanmycin', '2% 宁南霉素水剂', array['宁南霉素']::text[], 'botanical', false, null, 5, 2, '800-1000倍液', '15升桶兑 15-18毫升', false, array['blister-blight','white-scab']::text[], '农用抗生素类生物杀菌剂，防治茶饼病与白星病，安全间隔期5天，禁混碱性药剂。', '茶叶病害绿色防控规程'),
  ('bot-matrine', '0.5% 苦参碱水剂', array['苦参碱']::text[], 'botanical', false, null, 5, 2, '800-1000倍液', '15升桶兑 18-20毫升（约两瓶盖）', true, array['leafhopper','spiny-whitefly','green-mirid-bug','sooty-mold']::text[], '植物源杀虫剂，安全间隔期5天（采前3天内不可用）；严禁与石硫合剂等强碱性药剂混用。', 'GB 2763 茶叶登记参数'),
  ('bot-spinetoram', '60g/L 乙基多杀菌素悬浮剂', array['乙基多杀菌素','艾绿士']::text[], 'botanical', false, null, 5, 1, '1500-2000倍液', '15升桶兑 8-10毫升', false, array['tea-thrips']::text[], '微生物发酵衍生药剂，防治茶黄蓟马速效，安全间隔期5天，每季最多使用1次防抗药性。', 'GB 2763 茶叶登记参数'),
  ('bot-veratrine', '0.5% 藜芦碱可溶液剂', array['藜芦碱']::text[], 'botanical', false, null, 5, 2, '800倍液', '15升桶兑 18毫升', true, array['orange-mite','leafhopper']::text[], '植物源触杀胃毒剂，对茶橙瘿螨与叶蝉有效，安全间隔期5天，傍晚均匀喷湿叶背。', '茶叶绿色防控推荐目录'),
  ('chem-bifenthrin', '10% 联苯菊酯水乳剂', array['联苯菊酯','天王星']::text[], 'chemical', false, null, 10, 2, '1500-2000倍液', '15升桶兑 8-10毫升', false, array['leafhopper','tea-geometrid','tea-leaf-beetle']::text[], '优先选水乳剂/悬浮剂（少用乳油），安全间隔期严格执行10天；距采茶不足10天严禁使用。', 'GB 2763 茶叶最大残留限量标准'),
  ('chem-pyraclostrobin', '25% 吡唑醚菌酯悬浮剂', array['吡唑醚菌酯','凯润']::text[], 'chemical', false, null, 10, 2, '1500倍液', '15升桶兑 10毫升', false, array['blister-blight','anthracnose','white-scab']::text[], '保护兼治疗性杀菌剂，安全间隔期严格执行10天；采茶期（7天内）严禁使用。', 'GB 2763 茶叶最大残留限量标准'),
  ('chem-chlorfenapyr', '10% 虫螨腈悬浮剂', array['虫螨腈','除尽']::text[], 'chemical', false, null, 14, 1, '1500倍液', '15升桶兑 10毫升', false, array['leafhopper','tea-thrips']::text[], '安全间隔期长达14天，每季最多使用1次；采茶前14天内绝对禁用。', 'GB 2763 茶叶最大残留限量标准'),
  ('chem-difenoconazole', '10% 苯醚甲环唑水分散粒剂', array['苯醚甲环唑','世高']::text[], 'chemical', false, null, 14, 2, '1500倍液', '15升桶兑 10克', false, array['anthracnose','white-scab']::text[], '内吸三唑类杀菌剂，安全间隔期14天；春茶密集采摘期禁用，优先留作夏秋留养期或封园前使用。', 'GB 2763 茶叶最大残留限量标准'),
  ('chem-pyridaben', '15% 哒螨灵水乳剂', array['哒螨灵']::text[], 'chemical', false, null, 14, 1, '1500-2000倍液', '15升桶兑 8-10毫升', false, array['orange-mite']::text[], '触杀型杀螨剂，安全间隔期14天（欧盟出口茶园慎用），必须打透叶背与叶面。', 'GB 2763 茶叶最大残留限量标准'),
  ('chem-spirodiclofen', '24% 螺螨酯悬浮剂', array['螺螨酯','螨危']::text[], 'chemical', false, null, 14, 1, '2500-3000倍液', '15升桶兑 5-6毫升', false, array['orange-mite']::text[], '抑制螨卵与幼若螨，持效长但见效慢，安全间隔期14天，采茶临近期严禁使用。', 'GB 2763 茶叶最大残留限量标准'),
  ('chem-buprofezin', '25% 噻嗪酮可湿性粉剂（非采茶期）', array['噻嗪酮','扑虱灵']::text[], 'chemical', false, null, 21, 1, '1000-1500倍液', '15升桶兑 10-12克', false, array['spiny-whitefly']::text[], '昆虫几丁质合成抑制剂，残留期长，仅限非采茶封园期防治黑刺粉虱低龄若虫，安全间隔期≥21天（出口茶园禁用）。', '茶叶农残风险管控规程'),
  ('min-mineral-oil', '99% 矿物油乳油（非采茶期）', array['矿物油','绿颖']::text[], 'mineral', false, null, 21, 1, '150-200倍液', '15升桶兑 75-100毫升', false, array['orange-mite','spiny-whitefly']::text[], '物理窒息杀螨杀介壳，仅限非采茶期且气温低于30℃使用；与石硫合剂及硫磺制剂必须间隔20天以上防烧叶。', '茶园冬季清园技术规范'),
  ('min-lime-sulfur', '29% 石硫合剂水剂（封园专用）', array['石硫合剂']::text[], 'mineral', false, null, 30, 1, '150-200倍液（封园期）', '15升桶兑 80-100毫升（仅限秋冬封园）', false, array['orange-mite','sooty-mold','anthracnose']::text[], '强碱性矿物源清园剂，仅限秋茶结束后休眠期（气温4-15℃）封园使用！采茶季严禁使用，且与其它农药须间隔15-20天。', '茶园秋冬封园清园技术规程')
on conflict (agent_id) do update set
  standard_name = excluded.standard_name,
  aliases = excluded.aliases,
  agent_category = excluded.agent_category,
  is_banned_on_tea = excluded.is_banned_on_tea,
  ban_reason = excluded.ban_reason,
  phi_days = excluded.phi_days,
  max_uses_per_season = excluded.max_uses_per_season,
  dilution_ratio = excluded.dilution_ratio,
  bucket_15l_ml = excluded.bucket_15l_ml,
  sunlight_sensitive = excluded.sunlight_sensitive,
  target_pests = excluded.target_pests,
  application_note = excluded.application_note,
  standard_ref = excluded.standard_ref,
  updated_at = now();

delete from public.agent_incompatibility;

insert into public.agent_incompatibility (
  agent_a_id, incompatible_target, risk_level, min_interval_days, reason
) values
  ('bio-beauveria', '任何杀菌剂（吡唑醚菌酯/苯醚甲环唑/铜制剂/石硫合剂）', 'strictly_forbidden', 7, '球孢白僵菌本身是活体真菌孢子，与杀菌剂同桶混配或前后3天内连打会直接杀死白僵菌，导致100%失效。'),
  ('bio-aschersonia', '任何化学或矿物杀菌剂', 'strictly_forbidden', 7, '韦伯虫座孢菌为活体寄生真菌，混用杀菌剂会直接杀灭菌体孢子。'),
  ('bio-bacillus-subtilis', '铜制剂、石硫合剂、强酸强碱性农药及杀细菌剂', 'strictly_forbidden', 7, '枯草芽孢杆菌是活体芽孢细菌，铜离子与强碱会直接灭活菌体。'),
  ('bio-bt', '石硫合剂、波尔多液等碱性药剂及有机磷杀虫剂', 'strictly_forbidden', 7, '碱性药液会破坏苏云金杆菌伴孢晶体蛋白，使其丧失杀虫活性。'),
  ('bot-matrine', '石硫合剂、波尔多液等碱性药剂', 'strictly_forbidden', 7, '苦参碱生物碱遇强碱会发生沉淀分解，药效大幅下降。'),
  ('min-lime-sulfur', '一切生物制剂、有机合成农药、叶面肥及矿物油', 'interval_required', 20, '石硫合剂呈强碱性且化学性质极活泼，严禁与任何药肥混配；与矿物油前后使用间隔不足20天会引发严重茶树烧叶落叶药害！');
