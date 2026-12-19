# Co-op Monster Shopee

## Bản thử Host chạy trận trong trình duyệt

Web vẫn build bằng Vite. Biến `VITE_COOP_RELAY_URL` bật chế độ Host chạy trận trong trình duyệt ở môi trường đã cấu hình. Host chạy `createPartyMatch` ở 60 Hz, gửi input của mình vào mô phỏng tại chỗ và vẽ từ trạng thái trận. Khách gửi hướng, phím đang giữ và thao tác mới tới Host. Host phát snapshot cho khách khoảng 20 lần/giây. Relay chỉ cấp ghế và chuyển gói WebSocket trong phòng, không cần Redis.

Chạy hai terminal PowerShell ở thư mục dự án.

```powershell
npm exec --yes --package wrangler@4.176.0 -- wrangler dev --config relay/wrangler.jsonc --port 8791 --ip 127.0.0.1 --var COOP_ORIGINS:http://127.0.0.1:5173
```

```powershell
$env:VITE_COOP_RELAY_URL = 'ws://127.0.0.1:8791/rooms'
npm run dev -- --port 5173 --strictPort
```

Mở `http://127.0.0.1:5173`, bấm **Host Co-op** và dùng **Copy Invite**. Khách mở link rồi bấm **Join** trước khi Host bấm **Start Hunt**. Host có thể bắt đầu một mình. Nếu mất relay, Host chơi tiếp và các Hunter khách rời trận. Đóng tab Host hoặc bấm rời trận sẽ đóng phòng. Giữ tab Host đang hoạt động trong lúc chơi; khi chuyển tab, trình duyệt có thể giảm nhịp khung hình.

Host chỉ nhận trạng thái phím mới nhất. Với kết nối chậm ổn định, Host điều chỉnh cửa sổ nhận theo độ trễ khứ hồi đã quan sát, tối đa 525 ms cho thao tác rời rạc và 550 ms cho trạng thái giữ. Thời gian lấy từ đồng hồ của Host, kể cả khi vòng mô phỏng bị khựng. Mất trạng thái điều khiển hợp lệ trong 300 ms sẽ nhả phím và hủy tích lực đang giữ.

Khách dự đoán tư thế Hunter của mình từ input cục bộ và đối chiếu với snapshot kèm số lệnh Host đã xử lý. Đồng đội và Wyvern dùng bộ đệm snapshot ngắn để giảm giật khi gói tin đến dồn. HP, vật phẩm, hitbox và sát thương dùng kết quả của Host.

Để đưa lên Preview, triển khai [Worker và Durable Object](https://developers.cloudflare.com/durable-objects/examples/websocket-hibernation-server/) bằng `wrangler deploy --config relay/wrangler.jsonc`. Đặt `COOP_ORIGINS` thành HTTPS origin của Preview trên Worker. Sau đó thêm `VITE_COOP_RELAY_URL=wss://<worker-host>/rooms` riêng cho nhánh Preview trên Vercel và build lại. Worker dùng một Durable Object cho mỗi mã phòng. Các phiên hiện tại kết thúc cùng kết nối Host.

Các mục còn lại mô tả đường co-op Vercel Function đang chạy khi `VITE_COOP_RELAY_URL` chưa được đặt.

## Chạy ở máy phát triển

Dùng Node.js 24 và cài bằng `npm ci`. `npm run dev:coop` khởi động Vite và một Node WebSocket gateway trên loopback. Vite chuyển tiếp `/api/ws` để client dùng cùng origin. Mở các tab ở địa chỉ Vite in ra, chọn vũ khí, tạo phòng, nhập mã và bắt đầu trận từ tab chủ phòng. Biến `COOP_WEB_PORT` đặt cổng Vite khi cần.

Local dùng kho trong bộ nhớ theo mặc định. Đặt `REDIS_URL=redis://127.0.0.1:6379` khi muốn thử Redis ở máy. Đặt `TEST_REDIS_URL` cho Redis thử nghiệm để `npm test` chạy cả kịch bản hai gateway độc lập. Các khóa kiểm thử được cô lập theo namespace và tự hết hạn.

## Trạng thái và điều khiển

- `src/game/party-match.js` chạy luật trận ở 60 Hz. Mỗi Hunter có vũ khí, vật phẩm và bộ đệm input riêng. Wyvern, sát thương bộ phận và trạng thái kết thúc dùng chung. Các đòn diện rộng kiểm tra mọi Hunter trong tầm. Hunter ngã nếu HP về 0, trận thua khi cả đội đều ngã.
- `server/protocol.js` kiểm tra gói tin từ client. Lệnh đi theo thứ tự trên mỗi WebSocket. Máy chủ gắn lệnh vào vị trí Hunter đã cấp và xử lý HP, hitbox, đạn, bẫy và điều kiện kết thúc.
- `server/room-runner.js` chạy một vòng mô phỏng có thẩm quyền cho mỗi phòng. Gateway chuyển input qua hàng đợi Redis. Các tab nhận snapshot khoảng 20 lần/giây và nội suy vị trí; trình duyệt vẽ HUD, rig và hiệu ứng. Co-op vẫn dùng cùng sprite đã import.
- Khi đang co-op, menu vòng và Esc chỉ ảnh hưởng giao diện của người mở. Cảm giác va chạm dùng rung, chớp và hiệu ứng ở client. Luật tạm dừng và hitstop toàn cảnh của solo chạy theo nhịp riêng của chế độ solo.
- Mã phòng dành cho nhóm bạn. Client giữ vé reconnect trong `sessionStorage` của tab. Tải lại tab hoặc kết nối rớt ngắn có thể vào lại Hunter cũ. Một ghế bị mất kết nối vẫn được giữ cho lượt quay lại. Rời phòng chờ chủ động sẽ giải phóng ghế, và chủ phòng rời trước khi bắt đầu sẽ đóng phòng.

## Redis và khôi phục

State chính chạy trong RAM tại gateway đang giữ quyền điều khiển phòng. Redis giữ thành viên, hàng đợi input, khóa điều phối và bản lưu trận. Lệnh Redis nguyên tử kiểm tra chủ sở hữu khi ghi checkpoint và phát snapshot qua Pub/Sub. Gateway khác có thể tiếp quản sau khoảng 3 giây nếu khóa hết hạn. Checkpoint lưu bộ đếm, RNG, đạn, sự kiện boss và trạng thái từng Hunter khoảng mỗi nửa giây. Nếu gateway mất đột ngột, client có thể thấy một đoạn ngắn tiến độ quay lại bản lưu gần nhất khi gateway mới tiếp tục trận.

Sau khi kết nối được mở lại, client dùng snapshot hiện hành. Mã phiên bản `COOP_ROOM_VERSION` mặc định là `coop-v1`. Khi sửa định dạng checkpoint hoặc đổi luật trận theo cách không tương thích, triển khai với phiên bản và namespace phòng mới. Chọn TTL dựa trên mục tiêu thử nghiệm hiện tại là 30 phút kể từ hoạt động gần nhất.

## Vercel

1. Import repository vào một Vercel project. `vercel.json` đã đặt preset Vite, `npm ci`, `npm run build` và thư mục web `dist/`. `package.json` chọn Node.js 24.
2. Bật Fluid Compute. Gắn Redis qua Vercel Marketplace hoặc cung cấp URL TCP/TLS của một Redis hỗ trợ Pub/Sub. Thêm `REDIS_URL` cho Preview và Production. Giữ hai môi trường ở các namespace riêng. Khi cần dùng chung một Redis cho nhiều project, đặt thêm `COOP_NAMESPACE` riêng cho từng project và môi trường.
3. Triển khai Preview và mở bốn trình duyệt. Xác nhận cả đội thấy cùng HP Wyvern, thử rớt mạng rồi tải lại, và thử chơi qua giới hạn 300 giây của `api/ws.js` để xác nhận reconnect trên hạ tầng thật. Theo dõi độ trễ input, CPU, băng thông và số lệnh Redis trước khi nâng giới hạn số phòng.

Vercel chấm dứt kết nối WebSocket khi Function chạm `maxDuration`. Với Redis, kết nối mới có thể vào lại cùng phòng qua gateway khác. Web build dùng cổng `/api/ws` cùng origin, và solo offline mở trực tiếp từ `dist-offline/index.html`.

Giữ `functions["api/ws.js"].includeFiles` trong `vercel.json`. Mã co-op import các module dùng chung bằng đường dẫn có đuôi `.ts`. Vercel có thể đóng gói bản biên dịch `.js` trong khi câu import của module JavaScript vẫn trỏ đến `.ts`. `includeFiles` giữ các tệp TypeScript gốc trong gói Function để Node.js 24 tải được chúng.
