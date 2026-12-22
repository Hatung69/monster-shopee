# Cindercrest Wyvern

Cindercrest có **23.700 HP**, **240 năng lượng** khi vào trận và **12 chiêu gây sát thương**. Các bảng dùng giây mô phỏng và đơn vị khoảng cách trong game. Tên tiếng Việt mô tả hành vi, mã trong ngoặc dùng để tìm trong nguồn. Sát thương của boss là lượng HP Hunter có thể mất trước khi tính né, đỡ hoặc giảm sát thương.

## 1. Bộ chiêu

| Chiêu | Sát thương | Năng lượng | Khi nào boss dùng và cách nhận biết |
| --- | ---: | ---: | --- |
| Cắn lao tới (`bite`) | 24 | 14 | Chiêu mở màn thông thường. Boss rụt đầu rồi chồm về trước. Vùng cắn bám từ khớp hàm tới răng trên và dưới, hoạt động từ 54% đến 72% động tác. |
| Quét đuôi (`tail`) | 28, còn 20 khi đứt đuôi | 18 | Ưu tiên khi Hunter ở sau lưng và đủ gần. Từng đoạn đuôi quét từ sau ra trước trong khoảng 55,5–76,2% động tác. Cắt giữa chiêu rút ngắn vùng đánh ngay. Khi nổi giận, đuôi còn nguyên gây thêm độc. Sau khi bị cắt, boss vẫn có thể quét ở cự ly gần. |
| Bổ nhào (`dive`) | 36, còn 28 khi vỡ cánh | 29 | Thường dùng ở xa. Khóa đích tại 35,5%, lao xuống từ 59% và chạm đất tại 75%, vùng va chạm rộng 251 mỗi bên. Hồi chiêu 10 giây. Khi cánh vỡ, boss bay thấp, tầm va chạm còn 195 mỗi bên, hồi chiêu 16 giây và kết thúc chuỗi sau khi đáp. |
| Phun lửa (`fire`) | 19 mỗi lần trúng | 23 | Ưu tiên khi cách trên 345. Luồng lửa phía trước kéo dài từ 38,5% đến 81,5% động tác, vươn từ 140 đến 880 tính từ miệng rồi thu lại. Có thể trúng tiếp nếu hết miễn thương. Vùng gây Burning đi theo trục và độ rộng của luồng lửa. |
| Mưa lửa (`fireRain`) | 27 mỗi quả | 27 | Ưu tiên ở khoảng cách 245–1.220. Dự đoán hướng chạy, khóa vùng rơi tại 27%, phóng tại 41%. Quả đầu rơi tại 74%, các quả sau cách nhau 4,9% thời lượng chiêu. 3 quả thường hoặc 5 khi nổi giận, cách nhau 204, bán kính 91. Last Stand có 7 quả, cách nhau 174 và lệch nhau 3,8% thời lượng chiêu. Gây Burning. |
| Giậm đất (`stomp`) | 31 | 17 | Ưu tiên khi cách dưới 226. Nhảy thấp rồi nện xuống ở mốc 60%, gây tê liệt trong phạm vi 239 mỗi bên nếu Hunter còn gần mặt đất. |
| Lao húc (`charge`) | 30 | 22 | Ưu tiên khi ở xa, khi Hunter đang uống thuốc hoặc vừa hồi máu và trong Last Stand. Khóa hướng tại 28%, lao từ 34% đến 74%, tổng quãng lao và trượt 340–1.020. Sừng, đầu, cổ và chân trước gây sát thương trong nhịp lao. Đoạn trượt phanh an toàn để phản công. Có thể làm rơi đá hoặc cây. |
| Gầm xung kích (`roar`) | 9 | 0 | AI kiểm tra riêng khi chọn chiêu ở mức 50% HP trở xuống. Sóng phát tại 33,2%, cách tâm dưới 570 ở cả hai phía, trúng cả Hunter trên không và gây choáng. Hồi 29 giây, được đặt lại khi vào Last Stand. |
| Quạt cánh (`wingBlast`) | 22 | 20 | Đẩy lùi Hunter ở phía trước, có thể nối phun lửa hoặc lao húc. Phá cánh loại chiêu này. |
| Quét đuôi lửa (`infernalTail`) | 34 khi quét, 10 mỗi nhịp lửa | 28 | Quét rộng rồi để lại các vùng lửa trên mặt đất. Cắt đuôi loại chiêu này. |
| Phun trào dung nham (`magmaEruption`) | 22 khi nện, 30 mỗi cột | 30 | Nện xuống gần thân rồi các cột dung nham trồi dần ra hai bên. |
| Cinder Nova (`cinderNova`) | 58 | 0 | Tích lực và phát nổ ở mốc 72%, đánh Hunter cách tâm dưới 940. Có thể phá lõi trước khi nổ. |

Vết cháy của Mưa lửa chỉ là dấu hiệu hình ảnh. Vùng lửa do Quét đuôi lửa gây sát thương theo nhịp. Ngắt Mưa lửa trước khi phóng sẽ hủy các điểm chờ. Cầu lửa đã phóng vẫn rơi nếu boss bị đánh ngã.

### Cách chọn chiêu và chuyển pha

- Khi chọn đòn theo trọng số, AI giảm trọng số của chiêu vừa dùng xuống 6% và chiêu trước đó xuống 54%. AI còn chọn chuỗi theo cự ly và hành động của Hunter. Chuỗi có thể dài tới ba đòn khi nổi giận. Khi bị đánh ngã, chuỗi bị ngắt. Nếu Hunter lăn cùng hướng ít nhất ba lần, boss đón đầu thêm 93 đơn vị khi bổ nhào hoặc 141 khi lao húc.
- Trong co-op, boss ưu tiên Hunter đang bám, sau đó chọn người còn sống gần nhất. Vùng sát thương kiểm tra từng Hunter.
- Dưới 75% HP, boss nhận thêm 16 năng lượng một lần và tăng tốc đòn thường theo hệ số 1,08. Ở 50% trở xuống, Enraged thay hệ số này bằng 1,24. Gầm và Cinder Nova có thời lượng riêng.
- Khi còn tối đa 8 năng lượng và chưa đến lượt gầm, boss hồi đầy năng lượng rồi thở dốc. Dưới 26% HP và cách mục tiêu dưới 580, boss lùi 1,2 giây trước khi thở 2,18 giây. Trường hợp khác, boss thở 2,42 giây tại chỗ.
- Dưới 25% HP, boss đi khập khiễng và chậm lại. Dưới 20% HP, Last Stand hồi đầy năng lượng, nhân thêm tốc độ đòn thường với 1,12 và cho gầm ngay khi chọn chiêu. Sau tiếng gầm, boss ưu tiên Cinder Nova. Nếu chiêu đang hồi, boss dùng Mưa lửa.
- Khi tích Cinder Nova, gây đủ 950 điểm phá lõi (1.150 trong Last Stand) trước vụ nổ sẽ ngắt chiêu và đánh ngã boss. Sát thương trúng đầu và thân được nhân 1,35 khi tính điểm phá lõi. Nếu tung chiêu xong, boss thở dốc 4,2 giây.
- Cindercrest tích khựng khi đang cắn (`bite`), quét đuôi (`tail`) hoặc phun lửa (`fire`) trên mặt đất. Điểm tích bằng sát thương trực tiếp thực nhận trong các chiêu này và giảm 80 mỗi giây. Đạt 1.350 điểm thì hủy chiêu, dừng 0,45 giây và hồi 6 giây. Cinder Nova vẫn dùng luật phá lõi riêng.
- Các đòn `fire`, `fireRain`, `infernalTail`, `magmaEruption` và `cinderNova` chịu kháng Lửa của Hunter. Kháng Burn điều chỉnh riêng thời gian cháy.
- Các trạng thái khác gồm chờ (`wait`), đi áp sát (`walk`), xoay mặt (`turn`), lùi (`retreat`), thở dốc (`pant`), giãy khi Hunter bám (`buck`), bị Hunter điều khiển lao đi (`ram`), ngã (`down`) và chết (`dead`). Đá rơi và cây đổ là cơ chế địa hình.

## 2. Debuff và khống chế

### Trên Wyvern

| Hiệu ứng | Nguồn và ngưỡng | Hệ quả |
| --- | --- | --- |
| Poison | Dual Blades tích 9 điểm mỗi lần trúng. Ngưỡng 100 → 150 → 200, tăng 50 sau mỗi lần nhiễm. Sau 3 giây không tích thêm, điểm giảm 4 mỗi giây. | Trong 8 giây, mất 22 HP mỗi 0,5 giây, còn tối thiểu 1 HP. Trong lúc nhiễm độc, điểm ngừng tích và thời gian không làm mới. |
| Stun / KO | Hammer, Tackle của Great Sword, đâm khiên và đòn bổ từ trên không của Charge Blade. Ngưỡng 655 → 985 → 1.315, tăng 330 mỗi lần. Điểm tự giảm 8 mỗi giây. | Ngã 2,7 giây. Đầu nhận 100% điểm choáng theo lực đòn, các vùng khác nhận 29%. Golf Swing nhân 1,33, Hammer Counter nhân 1,84. Đá trồi sau Meteor Slam không tích KO. |
| Paralysis | Spread Shot và Charge Blade. Ngưỡng 210 → 315 → 420, tăng 105 mỗi lần. Điểm tự giảm 2,5 mỗi giây. | Tê liệt và ngã 2,5 giây. Từng mũi Spread trúng cộng 7. Charge Blade cộng 11 cho đòn thường, 18 khi đâm khiên, 22 khi bổ từ trên không, 30 khi phản đòn, 36 khi nện SAED và 24 mỗi vụ nổ phial trúng. |
| Wound exposed | Lực đòn cộng dồn theo vùng đạt 550 ở thân hoặc 840 ở đầu, cánh, đuôi. | Trong 12 giây, sát thương vào thân bị thương nhân 1,95, vùng khác nhân 1,25. Đòn thứ ba khi bám tạo vết thương 15 giây ở đầu hoặc cánh và đánh ngã 2,65 giây. |
| Exhausted | Cạn năng lượng khi AI chọn chiêu hoặc tung xong Cinder Nova. | Trong lúc thở dốc, sát thương nhận nhân 1,14. Khoảng lùi trước khi thở chưa có hệ số này. |
| Trapped | Boss bước vào Vine Trap. | Trói và đánh ngã 3,5 giây. |
| Blinded / Flash Knockdown | Flash Pod tác động vào boss. | Ngã 1,56 hoặc 3,15 giây tùy hành động. Game không có bộ đếm giảm độ chính xác riêng cho Blinded. |
| Toppled | Phá bộ phận, bám đánh đủ ba nhịp, húc tường, bẫy địa hình và các nguồn khống chế ở trên. | Ngắt chiêu và chuỗi đánh, đưa về trạng thái nằm. Thời lượng theo từng nguồn ở mục 3. |
| Phá đầu, phá cánh, cắt đuôi | Tích sát thương thực vào từng bộ phận. | Thay đổi bộ chiêu đến hết trận. Thân có thể bị thương nhưng không có thanh phá riêng. |

Khi Wyvern đang nằm, các đòn vẫn trừ HP nhưng ngừng tích KO và Paralysis. Paralysis còn chặn tích lại khi bộ đếm tê liệt đang chạy. Các lần ngã dùng chung một trạng thái, thời gian mới thay thế thời gian cũ. Độc vẫn có thể tích trong lúc nằm nếu lần nhiễm trước đã hết.

Flash và Vine Trap có hai bộ đếm kháng riêng, dùng chung cho cả đội và đặt lại mỗi trận. Mỗi lần kích hoạt giảm thời lượng lần kế tiếp đi 25% thời lượng gốc. Tỉ lệ theo lần dùng là 100%, 75%, 50%, sau đó giữ 40%. Hai loại Flash dùng chung bộ đếm. Các bảng dưới đây ghi thời lượng gốc.

Trong mã có nhánh cộng 14 điểm độc nếu cờ `p.demon` bật. Điều khiển hiện tại dùng hiệu ứng Demon cho một số đòn nhưng không bật cờ này, nên mức dùng trong trận thông thường là 9.

### Trên Hunter

| Hiệu ứng | Khi trúng | Hệ quả và cách xử lý |
| --- | --- | --- |
| Burning | Phun lửa, Mưa lửa, Quét đuôi lửa, Phun trào dung nham hoặc Cinder Nova | 10 giây, mất 2 HP mỗi 0,625 giây. Mỗi lần lăn thành công giảm 5 giây. Lăn hai lần hoặc uống thuốc bằng Q. |
| Poison | Quét đuôi khi boss nổi giận và đuôi còn nguyên | 15 giây, mất 1 HP mỗi 0,625 giây. Uống thuốc bằng Q để giải. |
| Paralyzed | Giậm đất | Đặt bộ đếm tê liệt 0,83 giây. |
| Dizzy / Stunned | Tiếng gầm hoặc sát thương tích lũy vượt 80 | Cả hai nguồn đều gây choáng 1 giây. Vượt ngưỡng sẽ xóa điểm. Điểm giảm 2,4 mỗi giây. |
| Hurt / Knockback | Trúng đòn khi không được bảo vệ | Khựng 0,41 giây. Đòn từ 30 sát thương gốc gây hất văng mạnh 0,82 giây. |

- Burning và Poison có thể cùng tồn tại. Mỗi hiệu ứng có đồng hồ riêng và cả hai cùng trừ máu. Nếu trùng nhịp, Hunter mất 3 HP. Hai hiệu ứng giữ Hunter ở tối thiểu 1 HP. Mega Potion có hiệu lực sau 0,49 giây uống, hồi ngay tối đa 87 HP và xóa cả hai. Sau đó **Health Regen** hồi 2 HP mỗi giây trong 5 giây, tối đa bằng lượng HP còn thiếu. Uống tiếp làm mới thời gian và nhịp hồi, không cộng dồn.
- Sau khi Hunter hết bị hất văng và trở về tư thế nghỉ trên mặt đất, đồng hồ choáng và tê liệt bắt đầu chạy. Nếu cả hai cùng hoạt động, thời gian khóa là khoảng dài hơn.
- Tackle của Great Sword cho Hunter chịu khoảng 18% sát thương và bỏ qua bước gắn debuff khi trúng đòn. Charge Armor và Demon Armor giảm sát thương và chống hất văng nhưng vẫn cho phép gắn debuff.
- Hao độ sắc hoặc lớp phủ tên là cơ chế tài nguyên. Khi mức còn lại lần lượt trên 72, trên 39, trên 14 hoặc từ 14 trở xuống, hệ số sát thương vật lý tương ứng là 1,10 / 1 / 0,85 / 0,62. Nhấn T để khôi phục.

## 3. Thông báo chiến đấu

Game giữ tối đa hai thông báo lớn cùng lúc. Một số có dòng chữ phụ. Bảng tính theo tiêu đề chính, nên hai trường hợp phá đầu và cánh cùng thuộc `PART BROKEN!`. Các mốc thời gian dưới đây mô tả hiệu lực và thời điểm kích hoạt.

### Né, đỡ và phản đòn

| Thông báo | Cách kích hoạt | Kết quả |
| --- | --- | --- |
| **PERFECT DODGE** · ATTACK UP | Bấm Space, tốn 24 thể lực. Đòn địch phải chạm trong 0,185 giây đầu khi còn miễn thương. Mỗi lần lăn chỉ kích hoạt một lần. | Hồi 23 thể lực, đặt miễn thương 0,68 giây và tăng 25% sức đánh trong 4 giây. |
| **PERFECT BLOCK** · SHOCKWAVE COUNTER | Charge Blade, bấm chuột phải để đỡ. Đòn tới trong 0,28 giây đầu và còn ít nhất 10 thể lực. | Tốn 10 thể lực, tự động phản bằng sóng xung kích, đặt miễn thương 0,64 giây và tăng 25% sức đánh trong 3 giây. Đỡ muộn chỉ chặn thường, bị đẩy lùi và không có thông báo lớn. |
| **IAI SPIRIT SLASH** | Long Sword, bấm chuột phải, tốn 18 thể lực. Nhận đòn trong tư thế phản 0,37 giây. | Tăng một cấp Spirit, tối đa 3, đặt miễn thương 1,03 giây và tạo vệt trắng ngang màn hình. Đường chém gây sát thương khi vùng gần nhất cách điểm chém dưới 425. |
| **HEAVENLY BLADE DANCE** | Dual Blades, bấm chuột phải, tốn 18 thể lực. Đón đòn trong 0,38 giây. | Lướt từ đầu hoặc đuôi gần hơn dọc sống lưng, chém 8 nhịp. Miễn thương trong 0,94 giây động tác và 0,22 giây sau đó. |
| **HAMMER COUNTER** | Hammer, giữ chuột phải rồi thả Golf Swing. Đầu búa phải chạm vùng tấn công đang hoạt động từ phía trước, sau khi bắt đầu hất và trước lúc tính cú đánh. | Miễn thương 0,5 giây, lực cú hất nhân 1,55, hệ số tích KO 1,84. Không cần đạt cấp 3. Chỉ giữ tụ lực chưa thể phản đòn. |

### Trạng thái và bộ phận

| Thông báo | Cách kích hoạt | Kết quả |
| --- | --- | --- |
| **STUN!** | Đạt ngưỡng KO hiện tại. | Ngã 2,7 giây, ngưỡng kế tăng 330. |
| **POISON** | Dual Blades tích đủ ngưỡng độc hiện tại. | Wyvern nhiễm độc 8 giây. |
| **PARALYSIS** | Tích đủ điểm tê liệt bằng Spread Shot hoặc Charge Blade. | Wyvern tê liệt 2,5 giây, ngưỡng kế tăng 105. |
| **PART BROKEN!** · HEAD / WINGS | Đánh hết thanh độ bền đầu hoặc cánh. | Đầu vỡ gây ngã 2,95 giây và cộng 0,75 giây vào thời lượng gốc của Phun lửa, Mưa lửa và Phun trào dung nham trước khi chia cho tốc độ. Cánh vỡ gây ngã 2,36 giây và loại Quạt cánh, làm yếu Bổ nhào. |
| **TAIL SEVERED!** | Đánh hết độ bền đuôi. | Ngã 1,57 giây, mất Quét đuôi lửa, còn đòn quét ngắn không gây độc. |

Độ bền tương ứng với sát thương thực lên từng vùng, tính bằng ngưỡng gốc nhân hệ số kháng 1,22. Đầu cần khoảng 6.344, cánh 3.904, đuôi 5.002. Hệ số sát thương nền theo vùng là đầu 1,52, đuôi 1,35, cánh 1,09 và thân 0,64.

### Dụng cụ, móc bám và địa hình

| Thông báo | Cách kích hoạt | Kết quả |
| --- | --- | --- |
| **VINE TRAP** | Nhấn G đặt bẫy. Wyvern cách bẫy dưới 165, gần sát đất, không đang giãy, lao do Hunter điều khiển hoặc nằm ngã. | Trói tối đa 3,5 giây và gây sát thương vào thân. |
| **FLASH KNOCKDOWN** | Nhấn E dùng Flash Pod khi boss đang thực hiện một chiêu ở mục 1, kể cả lúc lấy đà hoặc gầm. | Ngắt chiêu, đánh ngã tối đa 3,15 giây. |
| **BLINDED** | Dùng E trong các trạng thái khác của boss. | Đánh ngã tối đa 1,56 giây. |
| **WALL SLAM!** | Bám bằng F, chọn hướng A/D rồi bấm chuột phải. Điểm va tường cách tối đa 985. | Va tường, gây sát thương lớn và ngã 3,91 giây. |
| **FLINCH SHOT** | Cùng thao tác khi tường theo hướng chọn xa hơn 985. | Boss lao đi, nhận sát thương thấp hơn và ngã 1,43 giây. |
| **ROCKFALL!** | Dụ boss lao húc về phía tảng đá treo bên trái và để đá rơi trúng boss. | Gây sát thương thân và ngã 2,4 giây. |
| **TIMBER!** | Dụ boss lao húc về phía thân cây treo bên phải và để cây rơi trúng boss. | Gây sát thương thân và ngã 2,4 giây. |

Nếu không chọn A/D khi dùng chuột phải trên lưng boss, game tự chọn hướng theo vị trí boss. Đá và cây chỉ kích hoạt một lần mỗi vật trong trận. Vật rơi phải trúng khi boss ở gần mặt đất và cách điểm rơi dưới 311 mới có thông báo.

### Pha chiến đấu

| Thông báo | Cách kích hoạt | Kết quả |
| --- | --- | --- |
| **AGITATED** | Lần chọn chiêu đầu tiên dưới 75% HP. | Boss nhận thêm năng lượng và tăng nhịp tấn công. |
| **ENRAGED** | Sóng gầm phát ra khi HP còn tối đa 50% và chưa vào Last Stand. | Báo trạng thái nổi giận, kể cả khi Hunter né được. Có thể lặp khi boss gầm lại. |
| **LAST STAND** | Sóng gầm phát ra khi đã vào pha dưới 20% HP. | Báo pha cuối với tốc độ và ưu tiên chiêu thay đổi. |
| **CORE SHATTERED!** | Phá lõi trước khi Cinder Nova phát nổ. | Ngắt chiêu, đánh ngã boss và gây thêm sát thương. |
| **EXHAUSTED** | AI chọn nghỉ khi năng lượng còn tối đa 8 hoặc boss vừa tung xong Cinder Nova. | Tận dụng lúc boss thở dốc để đánh vào điểm yếu. |

## 4. Gợi ý, nhãn trạng thái và kết quả

Các thông báo dưới đây nằm ở dòng hướng dẫn, trên HUD, trên nhân vật hoặc ở kết quả trận. Dòng hướng dẫn nằm dưới cụm điều khiển góc trên bên phải và ưu tiên hành động đang thực hiện. Một thông báo mới có thể thay thông báo trước đó.

| Chữ hiển thị | Khi nào xuất hiện và ý nghĩa |
| --- | --- |
| `HEAD / WINGS / TAIL / BODY · Wound exposed` | Vùng tương ứng vừa đạt ngưỡng mở vết thương. Tập trung đánh vào vùng đó trong thời gian hiệu lực. |
| `Burning · Roll twice to clear` / `Poison · Q to cleanse` | Hunter vừa bị bỏng hoặc trúng độc. Nhắc lăn hai lần hoặc dùng thuốc. |
| `Stunned` / `Paralyzed` | Hunter bị khóa hành động vì choáng hoặc tê liệt. |
| `T · Sharpen weapon` / `T · Recoat arrows` | Độ sắc hoặc lớp phủ tên vừa giảm từ trên 14 xuống 14 trở xuống. |
| `Sharpening…` / `Coating arrows…` | Đang mài vũ khí hoặc phủ tên bằng T. |
| `Sharpness restored` / `Coating restored` | Hoàn tất khôi phục độ sắc hoặc lớp phủ. |
| `Blade ready` / `Coating full` | Nhấn T khi độ sắc hoặc lớp phủ đã đầy. |
| `Dismount to change weapons` | Thử đổi vũ khí khi đang dùng móc hoặc bám. Cần rời boss trước. |
| `Next · <weapon>` | Đã chọn vũ khí kế tiếp, Hunter sẽ đổi khi có thể. |
| `<weapon> · <art>` | Hunter vừa trang bị vũ khí mới, kèm tên Weapon Art của nó. |
| `Recover stamina` | Thiếu thể lực để dùng F hoặc R. Móc thường cần 23, móc nhảy gần cần 12, Weapon Art cần 28. |
| `A teammate is grappling` | Trong co-op, một đồng đội đã dùng móc hoặc đang bám. |
| `Hook cooling down` | Thử móc khi chưa hồi. Móc thường hồi 14 giây, móc nhảy gần hồi 11 giây. Khi nhảy cao hơn 68 và cách điểm bám dưới 241, có thể móc lại nếu đồng hồ còn tối đa 10 giây. |
| `Move closer to grapple` | Dùng F khi cách điểm bám trên 837. |
| `A / D Steer · Space Drop` | Đang bám. A/D chọn hướng, Space thả. Ô chuột trái hiện `Strike n/3`, ô chuột phải hiện `Wall slam` hoặc `Launch` tùy tầm tới tường. |
| `Trap already set` / `No traps left` | Thử đặt bẫy khi trên sân đã có bẫy hoặc đã hết vật phẩm. Ô bẫy hiện `Set` khi đã đặt. |
| `Art ready in <time>` | Bấm R khi Weapon Art còn hồi. Hồi chiêu chung 5 giây. |
| `Land three slashes to build Spirit` | Long Sword dùng R khi chưa có cấp Spirit. Đánh trúng ba nhát hoặc phản đòn Iai để lên cấp. |
| `True Charge`, `Spirit Helm Breaker`, `Demon Dance`, `Meteor Slam`, `Dragon Piercer`, `SAED` | Tên Weapon Art vừa kích hoạt bằng R, lần lượt của Great Sword, Long Sword, Dual Blades, Hammer, Bow và Charge Blade. |
| `Release now!` / `Overcharged` | Great Sword đang tụ cấp 3. Thả đúng lúc hoặc đã giữ quá lâu và bị giảm lực. |
| `Golf Swing · Lv. n · Swing into an attack to counter` | Đang tụ búa. Cấp 3 thêm `MAX`. Thả để đầu búa giao với đòn tới. |
| `Aim with mouse · Lv. n · Release to fire` | Đang kéo Bow. Dùng chuột ngắm, thả để bắn. Cấp 3 hiện `MAX`. |
| `Plunging Slash` | Ô tấn công đổi khi đang trên không, ở trạng thái nghỉ, không dùng Bow. |

### Các dấu hiệu còn lại trong trận

- Hai HUD dùng biểu tượng bên phải thanh máu. Viền màu ngắn dần theo thời gian còn lại và chỉ xuất hiện với trạng thái có thời hạn.
- Trên HUD boss, các vết thương được phân biệt bằng hình đầu, cánh, đuôi hoặc vết cào trên thân. Độc, tê liệt, choáng, trói, mù, ngã, thở dốc và từng vết thương có thời gian riêng. Enraged, Last Stand và Limping phụ thuộc pha và HP nên không có đếm ngược.
- HUD Hunter hiển thị thời gian riêng cho từng hiệu ứng. Shockwave Counter theo thời gian phản đòn, Attack Up dùng biểu tượng kiếm đỏ và các vệt sáng đỏ quanh Hunter trong thời gian tăng lực. Các trạng thái có thể hiện đồng thời gồm **Poison**, **Burning**, **Paralyzed** và **Attack up**. **Charge Armor** báo đang giảm sát thương trong các nhịp được bảo vệ của Great Sword hoặc SAED, **Demon Armor** báo nhịp được bảo vệ của Demon Dance. **Heavenly Blade Dance**, **Demon Dance**, **Sprint** và **Sheathed** báo hành động đang diễn ra.
- Số nổi trên Wyvern thể hiện HP thực mất từ đòn đánh. Số âm trên Hunter là sát thương trực tiếp, số dương là lượng Mega Potion hồi. Trong co-op, **DOWN** thay mã người chơi trên đồng đội đã hết HP.
- **QUEST COMPLETE** hiện khi Wyvern hết HP. **QUEST FAILED** hiện khi Hunter solo hết HP hoặc toàn bộ tổ đội bị hạ.

## Nguồn đối chiếu

- [Thông số boss](../src/content/cindercrest.ts), [cấu hình trận](../src/content/encounters.ts), [vũ khí](../src/content/weapons.ts) và [khởi tạo nhân vật](../src/game/actors.ts).
- [Trọng số và mốc ra đòn](../src/wyvern/patterns.ts), [chọn chiêu](../src/wyvern/brain.js), [điều phối chiêu](../src/wyvern/controller.js), [chuyển pha](../src/bosses/phases.js), [các chiêu](../src/wyvern/skills/), [va chạm](../src/bosses/controller.js), [bẫy địa hình](../src/world/hazards.js).
- [Hiệu ứng](../src/combat/status.js), [tích điểm](../src/combat/buildup.js), [vết thương và phá bộ phận](../src/combat/parts.js), [sát thương và phản đòn](../src/combat/damage.js), [quy tắc tính](../src/combat/rules.ts), [đòn vũ khí](../src/combat/weapons.js), [dụng cụ và móc bám](../src/hunter/equipment.js).
- [Thông báo](../src/effects/feedback.js), [gợi ý Hunter](../src/ui/hud.js), [trạng thái Wyvern](../src/ui/radar.js) và [kết quả](../src/ui/results.js).
