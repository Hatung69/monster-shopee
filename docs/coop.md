# Co-op Monster Shopee

## Chạy ở máy phát triển

Dùng Node.js 24 và cài bằng `npm ci`. `npm run dev:coop` khởi động Vite và một Node WebSocket gateway trên loopback. Vite chuyển tiếp `/api/ws` để client dùng cùng origin. Mở các tab ở địa chỉ Vite in ra, chọn vũ khí, tạo phòng, nhập mã và bắt đầu trận từ tab chủ phòng. Biến `COOP_WEB_PORT` đặt cổng Vite khi cần.

Local dùng kho trong bộ nhớ theo mặc định. Đặt `REDIS_URL=redis://127.0.0.1:6379` khi muốn thử Redis ở máy. Đặt `TEST_REDIS_URL` cho Redis thử nghiệm để `npm test` chạy cả kịch bản hai gateway độc lập. Các khóa kiểm thử được cô lập theo namespace và tự hết hạn.

## Trạng thái và điều khiển

- `src/game/party-match.js` chạy luật trận ở 60 Hz. Mỗi Hunter có vũ khí, vật phẩm và bộ đệm input riêng. Wyvern, sát thương bộ phận và trạng thái kết thúc dùng chung. Các đòn diện rộng kiểm tra mọi Hunter trong tầm. Hunter ngã nếu HP về 0, trận thua khi cả đội đều ngã.
- `server/protocol.js` kiểm tra gói tin từ client. Lệnh đi theo thứ tự trên mỗi WebSocket. Máy chủ gắn lệnh vào vị trí Hunter đã cấp và xử lý HP, hitbox, đạn, bẫy và điều kiện kết thúc.
- `server/room-runner.js` chạy một vòng mô phỏng có thẩm quyền cho mỗi phòng. Gateway chuyển input qua hàng đợi Redis và gửi số thứ tự lệnh đã xử lý cùng snapshot khoảng 20 lần/giây. Trình duyệt nội suy đồng đội và Wyvern. Hunter tại máy người chơi bắt đầu di chuyển, nhảy, né và ra đòn ngay trên một bản sao mô phỏng. Khi snapshot mới đến, client bỏ các lệnh đã được xác nhận và sửa dần sai lệch vị trí. HP, sức bền, sát thương, vật phẩm và kết quả dùng dữ liệu chính thức từ server.
- Khi đang co-op, menu vòng và Esc chỉ ảnh hưởng giao diện của người mở. Cảm giác va chạm dùng rung, chớp và hiệu ứng ở client. Luật tạm dừng và hitstop toàn cảnh của solo chạy theo nhịp riêng của chế độ solo.
- Khi Hunter di chuyển trên mặt đất, client phân bổ các hiệu chỉnh vị trí nhỏ qua nhiều khung hình để tránh kéo Hunter lùi trong lúc giữ nguyên hướng. Đồng đội và Wyvern dùng một bộ đệm snapshot ngắn. Sau khi gói tin đến muộn, tốc độ phát bù có giới hạn để giảm giật vị trí.
- Mã phòng dành cho nhóm bạn. Client giữ vé reconnect trong `sessionStorage` của tab. Tải lại tab hoặc kết nối rớt ngắn có thể vào lại Hunter cũ. Một ghế bị mất kết nối vẫn được giữ cho lượt quay lại. Rời phòng chờ chủ động sẽ giải phóng ghế, và chủ phòng rời trước khi bắt đầu sẽ đóng phòng.

## Redis và khôi phục

State chính chạy trong RAM tại gateway đang giữ quyền điều khiển phòng. Redis giữ thành viên, hàng đợi input, khóa điều phối và bản lưu trận. Lệnh Redis nguyên tử kiểm tra chủ sở hữu khi ghi checkpoint và phát snapshot qua Pub/Sub. Gateway khác có thể tiếp quản sau khoảng 3 giây nếu khóa hết hạn. Checkpoint lưu bộ đếm, RNG, đạn, sự kiện boss và trạng thái từng Hunter khoảng mỗi nửa giây. Nếu gateway mất đột ngột, client có thể thấy một đoạn ngắn tiến độ quay lại bản lưu gần nhất khi gateway mới tiếp tục trận.

Sau khi kết nối được mở lại, client dùng snapshot hiện hành. Mã phiên bản `COOP_ROOM_VERSION` mặc định là `coop-v1`. Khi sửa định dạng checkpoint hoặc đổi luật trận theo cách không tương thích, triển khai với phiên bản và namespace phòng mới. Chọn TTL dựa trên mục tiêu thử nghiệm hiện tại là 30 phút kể từ hoạt động gần nhất.

## Vercel

1. Import repository vào một Vercel project. `vercel.json` đã đặt preset Vite, `npm ci`, `npm run build` và thư mục web `dist/`. `package.json` chọn Node.js 24.
2. Bật Fluid Compute. Gắn Redis qua Vercel Marketplace hoặc cung cấp URL TCP/TLS của một Redis hỗ trợ Pub/Sub. Thêm `REDIS_URL` cho Preview và Production. Giữ hai môi trường ở các namespace riêng. Khi cần dùng chung một Redis cho nhiều project, đặt thêm `COOP_NAMESPACE` riêng cho từng project và môi trường.
3. Triển khai Preview và mở bốn trình duyệt. Xác nhận cả đội thấy cùng HP Wyvern, thử rớt mạng rồi tải lại, và thử chơi qua giới hạn 300 giây của `api/ws.js` để xác nhận reconnect trên hạ tầng thật. Theo dõi độ trễ input, CPU, băng thông và số lệnh Redis trước khi nâng giới hạn số phòng.

Đặt vùng của Vercel Function cùng vùng ghi chính của Redis, gần phần lớn người chơi. Với người chơi ở Đông Nam Á, dùng Redis Primary Singapore (`ap-southeast-1`) và Vercel Function Singapore (`sin1`). Khi đổi vùng, cập nhật `REDIS_URL` và **Settings → Functions → Function Regions** cho lần deploy mới, rồi tạo phòng mới để thử.

Vercel chấm dứt kết nối WebSocket khi Function chạm `maxDuration`. Với Redis, kết nối mới có thể vào lại cùng phòng qua gateway khác. Web build dùng cổng `/api/ws` cùng origin, và solo offline mở trực tiếp từ `dist-offline/index.html`.

Giữ `functions["api/ws.js"].includeFiles` trong `vercel.json`. Mã co-op import các module dùng chung bằng đường dẫn có đuôi `.ts`. Vercel có thể đóng gói bản biên dịch `.js` trong khi câu import của module JavaScript vẫn trỏ đến `.ts`. `includeFiles` giữ các tệp TypeScript gốc trong gói Function để Node.js 24 tải được chúng.
