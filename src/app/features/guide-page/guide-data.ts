export interface GuideStep {
  title: string;
  image: string;
  notes: string[];
}

export interface GuideGroup {
  title: string;
  steps: GuideStep[];
}

export type GuideEdition = 'event' | 'base' | 'vintage';

/** One picture per screen; the notes are also drawn on the picture. */
export const GUIDES: Record<GuideEdition, GuideGroup[]> = {
  event: [
    {
      title: 'Cài đặt lần đầu',
      steps: [
        { title: 'Kích hoạt', image: '/guides/event/activation.webp', notes: ['Dán mã bản quyền', 'Bấm để kích hoạt', 'Chưa có mã thì bấm đây'] },
        { title: 'Mở menu cài đặt', image: '/guides/event/cai-dat-menu.webp', notes: ['Bấm mũi tên để mở menu', 'Chọn mục cần cài', 'Sửa xong nhớ bấm Lưu'] },
        { title: 'Tạo sự kiện', image: '/guides/event/cai-dat-events.webp', notes: ['Tạo sự kiện mới', 'Bật sự kiện đang chụp', 'Xem doanh thu, số đơn'] },
        { title: 'Kết nối máy ảnh', image: '/guides/event/cai-dat-camera.webp', notes: ['Mở tab Máy ảnh', 'Chọn cách kết nối', 'Chưa nhận máy thì bấm dò', 'Hiện hình ở đây là đã kết nối'] },
        { title: 'Thêm khung ảnh', image: '/guides/event/cai-dat-frames.webp', notes: ['Tải khung của bạn lên', 'Bật / tắt từng khung', 'Lọc khung theo sự kiện'] },
        { title: 'Tự thiết kế khung', image: '/guides/event/cai-dat-designer.webp', notes: ['Tạo khung mới', 'Thêm ô ảnh, chữ, mã QR', 'Chọn khổ giấy', 'Xong thì bấm Lưu'] },
        { title: 'Chỉnh màn hình khách', image: '/guides/event/cai-dat-screens.webp', notes: ['Chọn màn muốn chỉnh', 'Đổi ở cột này', 'Xem trước ngay tại đây', 'Bấm Lưu'] },
        { title: 'Chọn màu ảnh', image: '/guides/event/cai-dat-filters.webp', notes: ['Để khách tự chọn màu', 'Mọi ảnh dùng một màu', 'Không đổi màu', 'Bấm lưu'] },
        { title: 'Cài máy in', image: '/guides/event/cai-dat-photo.webp', notes: ['Chọn máy in', 'Kẹt lệnh in thì bấm đây', 'Tự in khi chụp xong', 'Thay cuộn giấy xong thì bấm'] },
        { title: 'Mã QR nhận ảnh', image: '/guides/event/cai-dat-cloud.webp', notes: ['Cách 1: xem trên website', 'Cách 2: Google Drive', 'Dán mã thư viện được cấp'] },
      ],
    },
    {
      title: 'Khách chụp ảnh',
      steps: [
        { title: 'Màn chờ', image: '/guides/event/khach-welcome.webp', notes: ['Chạm màn hình để bắt đầu', 'Lật ảnh trái / phải', 'Xem lại ảnh đã chụp', 'Vào Cài đặt'] },
        { title: 'Chụp ảnh', image: '/guides/event/khach-capture.webp', notes: ['Đang chụp ảnh thứ mấy', 'Đếm ngược, nhìn máy ảnh', 'Thoát lượt chụp'] },
        { title: 'Xem lại và chỉnh sửa', image: '/guides/event/khach-edit.webp', notes: ['Chạm ảnh để chọn', 'Đổi khung, màu, làm đẹp', 'Thời gian còn lại', 'Bấm Hoàn thành'] },
        { title: 'Nhận ảnh', image: '/guides/event/khach-result.webp', notes: ['Quét mã để tải ảnh', 'Chọn số bản in', 'Bấm in', 'Kết thúc, về màn chờ'] },
      ],
    },
    {
      title: 'Quản lý hằng ngày',
      steps: [
        { title: 'Điều khiển bằng điện thoại', image: '/guides/event/cai-dat-remote.webp', notes: ['Bật điều khiển từ xa', 'Bật xong, quét mã QR bằng điện thoại cùng Wi-Fi'] },
        { title: 'Đặt mã PIN', image: '/guides/event/cai-dat-pin.webp', notes: ['Bật để khách không vào được Cài đặt', 'Nghe thử âm thanh'] },
        { title: 'Lưu trữ và báo lỗi', image: '/guides/event/cai-dat-system.webp', notes: ['Chọn nơi lưu ảnh', 'Tự dọn ảnh cũ trên máy', 'Gặp lỗi: xuất báo cáo gửi hỗ trợ', 'Xem hạn bản quyền'] },
      ],
    },
  ],
  base: [
    {
      title: 'Cài đặt lần đầu',
      steps: [
        { title: 'Kích hoạt', image: '/guides/base/activation.webp', notes: ['Dán mã bản quyền', 'Bấm để kích hoạt', 'Chưa có mã thì bấm đây'] },
        { title: 'Mở menu cài đặt', image: '/guides/base/cai-dat-menu.webp', notes: ['Bấm mũi tên để mở menu', 'Chọn mục cần cài', 'Sửa xong nhớ bấm Lưu'] },
        { title: 'Kết nối máy ảnh', image: '/guides/base/cai-dat-camera.webp', notes: ['Mở tab Máy ảnh', 'Chọn cách kết nối', 'Chưa nhận máy thì bấm dò', 'Hiện hình ở đây là đã kết nối'] },
        { title: 'Thêm khung ảnh', image: '/guides/base/cai-dat-frames.webp', notes: ['Tải khung của bạn lên', 'Bật / tắt từng khung', 'Lọc khung theo sự kiện'] },
        { title: 'Tự thiết kế khung', image: '/guides/base/cai-dat-designer.webp', notes: ['Tạo khung mới', 'Thêm ô ảnh, chữ, mã QR', 'Chọn khổ giấy', 'Xong thì bấm Lưu'] },
        { title: 'Chỉnh màn hình khách', image: '/guides/base/cai-dat-screens.webp', notes: ['Chọn màn muốn chỉnh', 'Đổi ở cột này', 'Xem trước ngay tại đây', 'Bấm Lưu'] },
        { title: 'Chọn màu ảnh', image: '/guides/base/cai-dat-filters.webp', notes: ['Để khách tự chọn màu', 'Mọi ảnh dùng một màu', 'Không đổi màu', 'Bấm lưu'] },
        { title: 'Cài máy in', image: '/guides/base/cai-dat-photo.webp', notes: ['Chọn máy in', 'Kẹt lệnh in thì bấm đây', 'Tự in khi chụp xong', 'Theo dõi giấy in còn lại'] },
        { title: 'Cài thanh toán', image: '/guides/base/cai-dat-payment.webp', notes: ['Bật thu tiền', 'Chọn cách thu', 'Nhập giá một lượt', 'Kiểm tra tài khoản nhận'] },
        { title: 'Mã QR nhận ảnh', image: '/guides/base/cai-dat-cloud.webp', notes: ['Cách 1: xem trên website', 'Cách 2: Google Drive', 'Dán mã thư viện được cấp'] },
      ],
    },
    {
      title: 'Khách chụp ảnh',
      steps: [
        { title: 'Màn chào', image: '/guides/base/khach-welcome.webp', notes: ['Chạm Bắt đầu', 'Quản trị: vào Cài đặt'] },
        { title: 'Chọn kiểu chụp', image: '/guides/base/khach-mode.webp', notes: ['Chạm kiểu muốn chụp', 'Bấm Tiếp tục'] },
        { title: 'Chọn khung', image: '/guides/base/khach-frame.webp', notes: ['Chạm khung bạn thích', 'Bấm Thanh toán'] },
        { title: 'Chọn số lượng', image: '/guides/base/khach-quantity.webp', notes: ['Chọn số lượt in', 'Chọn cách trả tiền', 'Bấm thanh toán'] },
        { title: 'Thanh toán', image: '/guides/base/khach-payment.webp', notes: ['Quét mã để trả tiền', 'Hoặc chọn nạp tiền mặt', 'Có mã giảm giá thì nhập', 'Thời gian còn lại'] },
        { title: 'Chụp ảnh', image: '/guides/base/khach-capture.webp', notes: ['Đang chụp ảnh thứ mấy', 'Đếm ngược, nhìn máy ảnh', 'Ảnh vừa chụp'] },
        { title: 'Chọn ảnh và làm đẹp', image: '/guides/base/khach-edit.webp', notes: ['Chọn ảnh đẹp nhất', 'Chọn màu', 'Làm đẹp da, mặt', 'Bấm Hoàn thành'] },
        { title: 'Nhận ảnh', image: '/guides/base/khach-share.webp', notes: ['Quét mã để tải ảnh', 'In thêm ảnh', 'Quay thưởng nhận voucher', 'Kết thúc, về màn chào'] },
      ],
    },
    {
      title: 'Quản lý hằng ngày',
      steps: [
        { title: 'Vòng quay may mắn', image: '/guides/base/cai-dat-luckywheel.webp', notes: ['Bật / tắt vòng quay', 'Sửa tên quà', 'Số càng lớn càng dễ trúng', 'Bấm lưu'] },
        { title: 'Đặt mã PIN', image: '/guides/base/cai-dat-pin.webp', notes: ['Bật để khách không vào được Cài đặt', 'Nghe thử âm thanh'] },
        { title: 'Lưu trữ và báo lỗi', image: '/guides/base/cai-dat-system.webp', notes: ['Chọn nơi lưu ảnh', 'Tự dọn ảnh cũ trên máy', 'Gặp lỗi: xuất báo cáo gửi hỗ trợ', 'Xem hạn bản quyền'] },
      ],
    },
  ],
  vintage: [
    {
      title: 'Cài đặt lần đầu',
      steps: [
        { title: 'Kích hoạt', image: '/guides/vintage/activation.webp', notes: ['Dán mã bản quyền', 'Bấm để kích hoạt', 'Chưa có mã thì bấm đây'] },
        { title: 'Mở menu cài đặt', image: '/guides/vintage/cai-dat-menu.webp', notes: ['Bấm mũi tên để mở menu', 'Chọn mục cần cài', 'Sửa xong nhớ bấm Lưu'] },
        { title: 'Kết nối máy ảnh', image: '/guides/vintage/cai-dat-camera.webp', notes: ['Mở tab Máy ảnh', 'Chọn cách kết nối', 'Chưa nhận máy thì bấm dò', 'Hiện hình ở đây là đã kết nối'] },
        { title: 'Thêm khung ảnh', image: '/guides/vintage/cai-dat-frames.webp', notes: ['Tải khung của bạn lên', 'Bật / tắt từng khung', 'Lọc khung theo sự kiện'] },
        { title: 'Tự thiết kế khung', image: '/guides/vintage/cai-dat-designer.webp', notes: ['Tạo khung mới', 'Thêm ô ảnh, chữ, mã QR', 'Chọn khổ giấy', 'Xong thì bấm Lưu'] },
        { title: 'Chỉnh màn hình khách', image: '/guides/vintage/cai-dat-screens.webp', notes: ['Chọn màn muốn chỉnh', 'Đổi ở cột này', 'Xem trước ngay tại đây', 'Bấm Lưu'] },
        { title: 'Chọn màu ảnh', image: '/guides/vintage/cai-dat-filters.webp', notes: ['Để khách tự chọn màu', 'Mọi ảnh dùng một màu', 'Không đổi màu', 'Bấm lưu'] },
        { title: 'Cài máy in', image: '/guides/vintage/cai-dat-photo.webp', notes: ['Chọn máy in', 'Kẹt lệnh in thì bấm đây', 'Tự in khi chụp xong', 'Theo dõi giấy in còn lại'] },
        { title: 'Cài thanh toán', image: '/guides/vintage/cai-dat-payment.webp', notes: ['Bật thu tiền', 'Chọn cách thu', 'Nhập giá một lượt', 'Kiểm tra tài khoản nhận'] },
        { title: 'Mã QR nhận ảnh', image: '/guides/vintage/cai-dat-cloud.webp', notes: ['Cách 1: xem trên website', 'Cách 2: Google Drive', 'Dán mã thư viện được cấp'] },
      ],
    },
    {
      title: 'Khách chụp ảnh',
      steps: [
        { title: 'Màn chào', image: '/guides/vintage/khach-welcome.webp', notes: ['Chạm START để bắt đầu', 'Quản trị: vào Cài đặt'] },
        { title: 'Chọn kiểu chụp', image: '/guides/vintage/khach-mode.webp', notes: ['Chạm kiểu muốn chụp', 'Bấm Tiếp tục'] },
        { title: 'Chọn khung', image: '/guides/vintage/khach-frame.webp', notes: ['Vuốt hoặc bấm mũi tên', 'Khung ở giữa là khung chọn', 'Bấm Thanh toán'] },
        { title: 'Chọn số lượng', image: '/guides/vintage/khach-quantity.webp', notes: ['Chọn số lượt in', 'Chọn cách trả tiền', 'Bấm thanh toán'] },
        { title: 'Thanh toán', image: '/guides/vintage/khach-payment.webp', notes: ['Quét mã để trả tiền', 'Hoặc chọn nạp tiền mặt', 'Có mã giảm giá thì nhập', 'Thời gian còn lại'] },
        { title: 'Chụp ảnh', image: '/guides/vintage/khach-capture.webp', notes: ['Đang chụp ảnh thứ mấy', 'Đếm ngược, nhìn máy ảnh', 'Ảnh vừa chụp'] },
        { title: 'Chọn ảnh và làm đẹp', image: '/guides/vintage/khach-edit.webp', notes: ['Chọn ảnh đẹp nhất', 'Chọn màu', 'Làm đẹp da, mặt', 'Bấm Hoàn thành'] },
        { title: 'Nhận ảnh', image: '/guides/vintage/khach-share.webp', notes: ['Quét mã để tải ảnh', 'In thêm ảnh', 'Quay thưởng nhận voucher', 'Kết thúc, về màn chào'] },
      ],
    },
    {
      title: 'Quản lý hằng ngày',
      steps: [
        { title: 'Vòng quay may mắn', image: '/guides/vintage/cai-dat-luckywheel.webp', notes: ['Bật / tắt vòng quay', 'Sửa tên quà', 'Số càng lớn càng dễ trúng', 'Bấm lưu'] },
        { title: 'Đặt mã PIN', image: '/guides/vintage/cai-dat-pin.webp', notes: ['Bật để khách không vào được Cài đặt', 'Nghe thử âm thanh'] },
        { title: 'Lưu trữ và báo lỗi', image: '/guides/vintage/cai-dat-system.webp', notes: ['Chọn nơi lưu ảnh', 'Tự dọn ảnh cũ trên máy', 'Gặp lỗi: xuất báo cáo gửi hỗ trợ', 'Xem hạn bản quyền'] },
      ],
    },
  ],
};
