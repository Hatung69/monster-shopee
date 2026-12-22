# Co-op Monster Shopee

## Chạy ở máy phát triển

Dùng Node.js 24 và cài bằng `npm ci`. `npm run dev:coop` khởi động Vite và một Node WebSocket gateway trên loopback. Vite chuyển tiếp `/api/ws` để client dùng cùng origin. Mở các tab ở địa chỉ Vite in ra với `/?coop=1`, vào Hunter Village, chọn Equipment để trang bị rồi mở tab Co-op, tạo phòng, nhập mã và bắt đầu trận từ tab chủ phòng. Biến `COOP_WEB_PORT` đặt cổng Vite khi cần.

Tab Co-op chỉ hiện thông báo đang phát triển. Bảng phòng và tự nối lại bằng vé cũ chỉ khởi tạo với `?coop=1` trên Vite dev. Bản build phát hành và HTML độc lập chỉ có giao diện chơi solo.

Local dùng kho trong bộ nhớ theo mặc định. Đặt `REDIS_URL=redis://127.0.0.1:6379` khi muốn thử Redis ở máy. Đặt `TEST_REDIS_URL` cho Redis thử nghiệm để `npm test` chạy cả kịch bản hai gateway độc lập. Các khóa kiểm thử được cô lập theo namespace và tự hết hạn.

## Trạng thái và điều khiển

Host gửi `encounterId` trong lệnh `begin`. Server chỉ chấp nhận ID đã đăng ký. Snapshot và checkpoint lưu ID cùng `hazards` ở cấp trận. Khi đọc dữ liệu cũ, client và server có thể lấy bẫy từ `boss.hazards`. Checkpoint dùng `serialize` và `restore` của model để khôi phục khớp. Trình duyệt chọn bộ xương theo ID của snapshot, kể cả khi dự đoán chuyển động Hunter.

Bow gửi lệnh `{ kind: 'aim', x, y }` theo tọa độ thế giới, tối đa 25 lần mỗi giây khi rê chuột. Client gửi thêm vị trí chính xác trước lệnh nhấn nút bắn, nhả chuột trái hoặc dùng R. Mỗi Hunter có điểm ngắm riêng. Máy chủ tính hướng và va chạm của tên, gửi góc cung cho đồng đội qua `aimAngle`. Client dự đoán tư thế từ cùng bộ lệnh khi chờ snapshot.

- `src/game/party-match.js` chạy luật trận ở 60 Hz. Mỗi Hunter có vũ khí, vật phẩm và bộ đệm input riêng. Wyvern, sát thương bộ phận và trạng thái kết thúc dùng chung. Các đòn diện rộng kiểm tra mọi Hunter trong tầm. Khi HP về 0, Hunter gục, nhả phím đang giữ và xem phần còn lại của trận. Trận thua khi cả đội đều ngã. HUD dưới profile chính lấy HP, vũ khí và trạng thái của các đồng đội từ snapshot.
- `server/protocol.js` kiểm tra gói tin từ client. Lệnh đi theo thứ tự trên mỗi WebSocket. Máy chủ gắn lệnh vào vị trí Hunter đã cấp và xử lý HP, hitbox, đạn, bẫy và điều kiện kết thúc.
- Trạng thái giữ A/D/Shift đi cùng lệnh đổi phím và được gửi lại trong heartbeat. Máy chủ dùng số thứ tự để lọc trạng thái đến muộn. Lệnh đánh và dùng vật phẩm vẫn là lệnh một lần. Danh sách lobby có số phiên bản tăng dần để các gói join/leave đến lệch thứ tự không thay thế danh sách mới hơn.
- `server/room-runner.js` chạy mô phỏng có thẩm quyền cho mỗi phòng với đồng hồ riêng. Vòng trao đổi vừa ghi checkpoint hoặc phát snapshot, vừa lấy input chờ trong một lệnh Redis. Các tab nội suy vị trí và tiến độ động tác của đồng đội, cùng vị trí và tư thế Wyvern. Dự đoán Hunter cục bộ chạy các bước mới giữa hai lần vẽ, nội suy vị trí giữa các bước, rồi đối chiếu khi server xác nhận input. Sát thương và vật phẩm dùng trạng thái server.
- Client mới yêu cầu view 2 qua `?view=2`. Gateway giữ dữ liệu đầy đủ cho Hunter sở hữu và chỉ gửi trường dùng để vẽ/HUD cho đồng đội. Kho Redis tiếp tục lưu checkpoint đủ để khôi phục trận. Nếu tab đang hoạt động không thấy snapshot tiến thêm trong 5 giây, nó tự nối lại dù WebSocket vẫn mở.
- Khi đang co-op, Esc đóng menu vòng đang mở, Backspace rời trận. Mất focus hoặc chuyển tab sẽ nhả phím và xóa lệnh chờ của người chơi. Trận dùng đồng hồ của server. Cảm giác va chạm dùng rung, chớp và hiệu ứng ở client. Solo hỗ trợ tạm dừng và hitstop toàn cảnh.
- Mã phòng dành cho nhóm bạn. Client giữ vé reconnect trong `sessionStorage` của tab. Tải lại tab hoặc kết nối rớt ngắn có thể vào lại Hunter cũ. Một ghế bị mất kết nối vẫn được giữ cho lượt quay lại. Rời phòng chờ chủ động sẽ giải phóng ghế, và chủ phòng rời trước khi bắt đầu sẽ đóng phòng.

## Redis và khôi phục

State chính chạy trong RAM tại gateway đang giữ quyền điều khiển phòng. Redis giữ thành viên, hàng đợi input, khóa điều phối và bản lưu trận. Lệnh Redis nguyên tử kiểm tra chủ sở hữu khi ghi checkpoint và phát snapshot qua Pub/Sub. Gateway khác có thể tiếp quản sau khoảng 3 giây nếu khóa hết hạn. Checkpoint lưu bộ đếm, RNG, đạn, sự kiện boss và trạng thái từng Hunter khoảng mỗi nửa giây. Nếu gateway mất đột ngột, client có thể thấy một đoạn ngắn tiến độ quay lại bản lưu gần nhất khi gateway mới tiếp tục trận.

Sau khi kết nối được mở lại, client dùng snapshot hiện hành. Mã phiên bản `COOP_ROOM_VERSION` mặc định là `coop-v1`. Khi sửa định dạng checkpoint hoặc đổi luật trận theo cách không tương thích, triển khai với phiên bản và namespace phòng mới. Chọn TTL dựa trên mục tiêu thử nghiệm hiện tại là 30 phút kể từ hoạt động gần nhất.

## Vercel

Đặt Vercel Function và vùng ghi chính của Redis cùng khu vực. Độ trễ Redis ảnh hưởng tốc độ chuyển input và snapshot giữa các instance. Với nhóm ở Đông Nam Á, dùng Function Singapore (`sin1`) cùng Redis Primary Singapore (`ap-southeast-1`). Khi đổi URL Redis, đặt giá trị cho đúng môi trường rồi triển khai lại.

Snapshot kèm `storageMs`, thời gian chờ lượt trao đổi Redis trước đó trên instance đang giữ quyền mô phỏng. Đối chiếu số này với khoảng cách giữa snapshot và tốc độ tăng của `view.frame` khi đo độ trễ. Đo riêng khoảng cách giữa các lần vẽ ở Chrome và thời gian từ input đến phản hồi cục bộ, vì snapshot đến đều vẫn có thể đi kèm khựng hình phía trình duyệt.

1. Import repository vào một Vercel project. `vercel.json` đặt preset Vite, `npm ci`, `npm run check` và thư mục web `dist/`. `package.json` chọn Node.js 24. Workflow `CI` cấp Redis riêng để chạy kiểm thử đa gateway trong check `Check game and co-op`.
2. Bật Fluid Compute. Gắn Redis qua Vercel Marketplace hoặc cung cấp URL TCP/TLS của một Redis hỗ trợ Pub/Sub. Thêm `REDIS_URL` cho Preview và Production. Giữ hai môi trường ở các namespace riêng. Khi cần dùng chung một Redis cho nhiều project, đặt thêm `COOP_NAMESPACE` riêng cho từng project và môi trường.
3. Khi mở lại giao diện phòng trên bản web, triển khai Preview và mở bốn trình duyệt. Xác nhận cả đội thấy cùng HP Wyvern, thử rớt mạng rồi tải lại, và thử chơi qua giới hạn 300 giây của `api/ws.js` để xác nhận reconnect trên hạ tầng thật. Theo dõi độ trễ input, CPU, băng thông và số lệnh Redis trước khi nâng giới hạn số phòng.

Vercel chấm dứt kết nối WebSocket khi Function chạm `maxDuration`. Với Redis, kết nối mới có thể vào lại cùng phòng qua gateway khác. Web build dùng cổng `/api/ws` cùng origin, và solo offline mở trực tiếp từ `dist-offline/index.html`.

Giữ `functions["api/ws.js"].includeFiles` trong `vercel.json`. Mã co-op import các module dùng chung bằng đường dẫn có đuôi `.ts`. Vercel có thể đóng gói bản biên dịch `.js` trong khi câu import của module JavaScript vẫn trỏ đến `.ts`. `includeFiles` giữ các tệp TypeScript gốc trong gói Function để Node.js 24 tải được chúng.
