-- TeaGuard v0.4 Baseline Seed Data (12 Pests, Graph Relations, 7 Videos, Policy RAG Rules)

insert into public.pest_catalog (id, name, aliases, category, seasons, early_spring_high, peak_months, distribution, harm_parts, one_line_feature, accent_color, image_url)
values
  ('leafhopper', '茶小绿叶蝉', array['浮尘子','叶跳虫'], 'pest', array['spring','summer','autumn'], true, '4-6月、9-10月', '三江、昭平、横州等各主产茶区', '嫩芽、嫩叶叶背刺吸', '嫩叶叶缘发黄发红、焦边向内卷缩，轻拍茶蓬可见绿虫横爬跃动', '#2D5A27', '/images/tea_leafhopper_damage.jpg'),
  ('tea-geometrid', '灰茶尺蠖', array['拱拱虫','量尺虫'], 'pest', array['spring','autumn'], true, '3-5月、7-10月', '桂北、桂东丘陵茶区', '嫩叶与成叶咬食成缺刻', '叶片被咬成C形缺刻甚至光杆，虫体走路一屈一伸像量尺', '#3B6E33', null),
  ('orange-mite', '茶橙瘿螨', array['红蜘蛛细螨'], 'pest', array['summer','autumn','winter'], false, '4-6月、8-10月', '高温少雨向阳坡茶园', '嫩叶与成叶正面背面吸汁', '叶片失去光泽呈古铜色或铁锈色，叶背有细微褐色锈斑且芽叶萎缩', '#B45309', null),
  ('spiny-whitefly', '黑刺粉虱', array['黑壳虫'], 'pest', array['summer','autumn','winter'], false, '4-5月、7-8月、9-10月', '郁闭潮湿老茶园高发', '中下部成叶背面群集吸汁', '叶背密布芝麻大黑亮带白蜡圈的小圆点，排泄蜜露极易诱发茶煤病', '#1F2937', null),
  ('tea-thrips', '茶黄蓟马', array['细腰小黄虫'], 'pest', array['summer'], false, '5-9月高温干旱期', '桂南、桂中暖湿茶区', '未展开芽头与嫩叶背面', '嫩叶背面沿主脉出现两条红褐色纵痕，叶片变脆变厚向内纵卷', '#CA8A04', null),
  ('tea-tussock-moth', '茶毛虫', array['痒辣子','毒毛虫'], 'pest', array['spring','winter'], true, '3-5月、8-9月', '老茶园及林茶交界片区', '成群咬食成叶与嫩叶', '黄褐色带毒毛幼虫数十头群集叶背，咬食叶片呈网状薄膜，碰触皮肤奇痒', '#9A3412', null),
  ('tea-leaf-beetle', '茶角胸叶甲', array['硬壳钻孔虫'], 'pest', array['summer'], false, '5-7月夏茶期', '山地及林缘茶园', '新梢嫩叶与成叶咬孔', '叶片表面布满密密麻麻不规则圆形小穿孔，傍晚甲虫爬上芽梢取食', '#4D7C0F', null),
  ('green-mirid-bug', '绿盲蝽', array['破叶疯'], 'pest', array['spring'], true, '3-5月早春高发', '桂北高山早春茶区', '刚萌发春芽刺吸', '芽头刚展叶即布满红褐色针眼小点，长大后叶片破烂成乱麻状孔洞', '#15803D', null),
  ('blister-blight', '茶饼病', array['白泡病','叶背白馒头'], 'disease', array['spring','autumn'], true, '3-5月、9-11月', '三江、凌云高山多雾茶区', '嫩叶与新梢', '嫩叶正面淡黄凹陷，叶背鼓起灰白色粉状疱斑，雾雨天蔓延极快', '#0F766E', '/images/tea_blister_blight.jpg'),
  ('anthracnose', '茶炭疽病', array['褐边干斑病'], 'disease', array['summer','winter'], false, '5-6月、8-9月梅雨季', '排水不良茶园普遍发生', '当年生成叶叶尖与叶缘', '成叶边缘出现半圆形灰白干枯病斑，交界处有一圈清晰的深褐色线并散生小黑点', '#7C2D12', '/images/tea_anthracnose_leaf.jpg'),
  ('sooty-mold', '茶煤病', array['乌叶病','锅底灰'], 'disease', array['autumn','winter'], false, '4-6月、9-11月', '通风不良且粉虱高发茶园', '中下部枝叶表面', '叶片正面覆盖一层像锅底灰一样的黑色煤烟状霉层，一擦即掉但严重遮光', '#374151', null),
  ('white-scab', '茶白星病', array['星点病'], 'disease', array['spring'], true, '3-5月高山早春茶园', '海拔600米以上高山茶区', '嫩叶与新梢茎秆', '嫩叶表面密生针头大小圆形灰白色扁平小星点，边缘紫褐色，不向叶背凸起', '#0369A1', null)
on conflict (id) do nothing;

insert into public.pest_relations (source_pest_id, relation_type, target_pest_id, target_name, explanation)
values
  ('leafhopper', '易混淆', null, '旱害 / 日灼焦边', '小绿叶蝉危害有活虫跳跃且由单枝蔓延；旱害向阳坡整片焦脆无活虫。'),
  ('spiny-whitefly', '易诱发', 'sooty-mold', '茶煤病', '黑刺粉虱分泌大量黏甜蜜露，直接招引煤炱菌繁殖形成黑煤层，治煤必先治粉虱。'),
  ('sooty-mold', '常伴发', 'spiny-whitefly', '黑刺粉虱', '发现叶片蒙黑灰，翻看上方叶背往往有大量黑刺粉虱活虫。'),
  ('blister-blight', '易混淆', 'white-scab', '茶白星病', '茶饼病正面凹陷、叶背鼓起白粉包；茶白星病是扁平灰白小圆点，不鼓包。'),
  ('anthracnose', '易混淆', null, '茶云纹叶枯病', '炭疽病斑边缘有清晰深褐色隆起线；云纹叶枯病呈波浪状轮纹无明显隆起边线。');

insert into public.video_tutorials (id, pest_id, category, category_label, title, poster_url, duration_str, speaker, summary, narration_script)
values
  ('vid-photo-guide', null, 'guide', '拍照指引', '10秒教你拍清病叶，AI 和专家一眼看准', '/images/tea_leafhopper_damage.jpg', '00:15', '三江县农技站 · 韦高级农艺师', '顺光靠近15厘米，正面拍芽头、翻面拍叶背。', '老乡您好，拍茶树病叶记住背着太阳顺光拍，正面一张、翻开叶背再拍一张最准。'),
  ('vid-leafhopper-id', 'leafhopper', 'identify', '田间辨认', '30秒田间辨认：茶小绿叶蝉 vs 旱害焦边', '/images/tea_leafhopper_damage.jpg', '00:32', '广西茶叶创新团队 · 陆农艺师', '实拍演示如何轻摇茶蓬看横着跳的小绿虫。', '发现茶芽焦边先轻摇茶蓬，叶背有半粒米大横爬跳飞的小绿虫就是茶小绿叶蝉。'),
  ('vid-leafhopper-board', 'leafhopper', 'control', '绿色防控实操', '40秒实操：黄绿粘虫板怎么插高度最管用', '/images/tea_leafhopper_damage.jpg', '00:40', '三江县农技站 · 韦高级农艺师', '采茶前7天禁打化学药，演示黄绿板高出茶蓬5~10厘米插法。', '临近采茶期插黄绿粘虫板，下沿高出茶蓬一拳头，每亩二十到二十五张零农残。'),
  ('vid-blister-id', 'blister-blight', 'identify', '田间辨认', '28秒实拍：茶饼病叶背白粉鼓包怎么认', '/images/tea_blister_blight.jpg', '00:28', '凌云县茶业技术站 · 黄站长', '高山雾雨天近距离展示叶面凹、叶背鼓白包特征。', '早春阴雨雾大，翻开嫩叶背面看到像小馒头的白粉鼓包就是茶饼病，趁未散粉装袋摘除。'),
  ('vid-blister-safety', 'blister-blight', 'safety', '避坑红线', '25秒避坑：为什么雨前严禁打药？雨停怎么做', '/images/tea_blister_blight.jpg', '00:25', '三江县农技站 · 韦高级农艺师', '预报48小时有中雨严禁喷雾，雨停叶干后再喷枯草芽孢杆菌。', '未来两天有中雨千万别冒雨打药，先摘病叶通排水沟，雨停晾干再喷枯草芽孢杆菌。'),
  ('vid-anthracnose-control', 'anthracnose', 'control', '规范防治实操', '35秒区分茶炭疽病与清园排湿实操', '/images/tea_anthracnose_leaf.jpg', '00:35', '昭平有机茶示范基地 · 陈农艺师', '成叶叶缘灰白干斑带清晰褐边的清落叶排湿实操。', '茶炭疽病先清茶行落叶挖通排水沟，采茶期只用枯草芽孢杆菌护树。'),
  ('vid-whitefly-sooty', 'spiny-whitefly', 'identify', '图谱关联实拍', '30秒看懂：茶叶发黑长煤灰，为什么要先治黑刺粉虱', '/images/tea_anthracnose_leaf.jpg', '00:30', '广西茶叶创新团队 · 陆农艺师', '揭秘黑刺粉虱排泄蜜露诱发茶煤病的因果关系。', '茶叶发黑像沾了锅底灰，记住治煤先治虫，先疏枝透光挂黄板把黑刺粉虱清掉。')
on conflict (id) do nothing;

insert into public.rag_knowledge_chunks (source_type, ref_id, title, content_text, related_pest_id, recommended_video_id, is_active)
values
  ('policy_rule', 'rule-phi-redline', '采茶前7天农残安全间隔期红线规范', '距离采茶不足7天严禁喷施联苯菊酯、虫螨腈、吡唑醚菌酯等化学合成农药（安全间隔期普遍需7~14天）。采茶前7天内仅允许采用分批抢采嫩芽、悬挂黄绿诱虫粘板、手工摘除病叶或0天间隔期微生物制剂（如枯草芽孢杆菌）。', 'leafhopper', 'vid-leafhopper-board', true),
  ('policy_rule', 'rule-weather-rain', '未来48小时中到大雨暂缓施药规范', '当气象预报未来48小时降雨概率≥60%或有中到大雨时，严禁叶面喷雾施药，避免药液在成膜前被雨水冲刷失效并污染茶园土壤。雨前应优先疏通茶行排水沟、装袋摘除病叶；待雨停茶蓬叶片无明水后傍晚补喷。', 'blister-blight', 'vid-blister-safety', true),
  ('pest_graph', 'graph-whitefly-sooty', '茶叶长黑煤灰（茶煤病）与黑刺粉虱关联防治规范', '叶片表面蒙黑煤灰切忌盲目单打杀菌剂。应翻看中下部枝叶背面检查黑刺粉虱，先剪除郁闭徒长枝改善通风透光，悬挂黄板并针对叶背防治黑刺粉虱（非采茶期可用噻嗪酮，采茶临近期用苦参碱需留足间隔期），虫源切断后煤病自然消退。', 'spiny-whitefly', 'vid-whitefly-sooty', true);
