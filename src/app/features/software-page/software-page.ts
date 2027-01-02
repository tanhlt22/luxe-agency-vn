import { Component, inject, OnInit, signal, WritableSignal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { RouterModule } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';

interface ReleaseUpdate {
  version: string;
  releaseDate: string;
  isLatest?: boolean;
  tagText: string;
  summary: string;
  changes: {
    category: 'new' | 'improved' | 'fixed';
    label: string;
    text: string;
  }[];
  downloadSize?: string;
}

interface SoftwareFeature {
  icon: string;
  title: string;
  description: string;
  badge?: string;
}

interface FaqItem {
  question: string;
  answer: string;
  isOpen: boolean;
}

interface TechLimitationItem {
  name: string;
  detail: string;
}

interface TechLimitation {
  icon: string;
  category: string;
  title: string;
  level: 'critical' | 'warning' | 'info';
  levelLabel: string;
  description: string;
  items: TechLimitationItem[];
  recommendation: string;
}

const DEFAULT_SOFTWARE_VERSION = 'v1.0.124';
const DEFAULT_RELEASE_DATE = '02/01/2027';

type EditionKey = 'event' | 'booth' | 'booth-vintage' | 'trione';

interface EditionConfig {
  key: EditionKey;
  /** Product code understood by the release API (?product=). */
  product: string;
  label: string;
  title: string;
  description: string;
  highlights: string[];
  defaultVersion: string;
  publishedOn?: string;
  skipApiLookup?: boolean;
  fallback: { size: string; url: string };
}

// Pica Photobox is shipped as Event + two Booth channels (Base=stable, Vintage=beta),
// plus TriOne, a separate product (pica-trione) that uses Booth licence keys.
// All cards pin their exact GitHub Release installer URLs so Base (v1.0.123) and
// Vintage (v1.0.122) never swap links when sharing the pica-booth product code.
const EDITION_CONFIGS: EditionConfig[] = [
  {
    key: 'event',
    product: 'pica-event',
    label: 'Sự kiện',
    title: 'Pica Photobox Event',
    description: 'Dành cho đơn vị chụp ảnh sự kiện, tiệc cưới, hội nghị: chạy kiosk theo từng sự kiện và khung ảnh, điều khiển từ xa bằng điện thoại, in ảnh tự động và chia sẻ QR.',
    highlights: [
      'Chế độ Sự kiện theo từng sự kiện, khung ảnh và màn hình tùy biến',
      'Điều khiển từ xa bằng điện thoại, in ảnh tự động, QR Gallery',
      'AI làm đẹp, bộ lọc 3D LUT, ảnh thẻ (.NET 10)',
    ],
    defaultVersion: 'v1.0.117',
    publishedOn: '02/01/2027',
    skipApiLookup: true,
    fallback: {
      size: '628.0 MB',
      url: 'https://github.com/tanhlt22/pica-photobox-releases/releases/download/pica-event-v1.0.117/PicaPhotobox-Event-Setup-v1.0.117.exe',
    },
  },
  {
    key: 'booth',
    product: 'pica-booth',
    label: 'Quán Base',
    title: 'Pica Photobox Booth Base',
    description: 'Bản phòng chụp giao diện chuẩn (nhánh stable): ổn định cho các quán đang vận hành, thanh toán QR, voucher và vòng quay may mắn ngay tại quầy.',
    highlights: [
      'Nhận cập nhật riêng trên kênh stable (không lẫn giao diện Vintage)',
      'Chế độ Phòng chụp, Self-Booth, thanh toán QR / voucher',
      'Hỗ trợ máy ảnh Canon, Sony, Nikon, Fuji; gửi ảnh lên Drive tiếp tục khi rớt mạng',
    ],
    defaultVersion: 'v1.0.135',
    publishedOn: '02/01/2027',
    skipApiLookup: true,
    fallback: {
      size: '687.9 MB',
      url: 'https://github.com/tanhlt22/pica-photobox-releases/releases/download/pica-booth-v1.0.135/PicaPhotobox-Booth-Setup-v1.0.135.exe',
    },
  },
  {
    key: 'booth-vintage',
    product: 'pica-booth',
    label: 'Quán Vintage',
    title: 'Pica Photobox Booth Vintage',
    description: 'Bản phòng chụp giao diện Vintage mới (nhánh beta): đồng bộ từ màn chào, chọn khung, Live View đếm ngược LED tới màn TV chia sẻ QR.',
    highlights: [
      'Mặc định nhận cập nhật riêng trên kênh beta (không lẫn bản Base)',
      'Giao diện Vintage tối ưu cảm ứng, thanh zoom gọn sắc nét',
      'Hỗ trợ máy ảnh Canon, Sony, Nikon, Fuji; gửi ảnh lên Drive tiếp tục khi rớt mạng',
    ],
    defaultVersion: 'v1.0.134',
    publishedOn: '02/01/2027',
    skipApiLookup: true,
    fallback: {
      size: '688.7 MB',
      url: 'https://github.com/tanhlt22/pica-photobox-releases/releases/download/pica-booth-v1.0.134/PicaPhotobox-Booth-Setup-v1.0.134.exe',
    },
  },
  {
    key: 'trione',
    product: 'pica-trione',
    label: 'TriOne',
    title: 'Pica Photobox TriOne',
    description: 'Bản phòng chụp giao diện TriOne nền hồng cam, luồng chụp từng bước; cài đặt, dữ liệu và kênh cập nhật tách riêng khỏi 2 bản Quán.',
    highlights: [
      'Kênh cập nhật riêng, cài song song với bản Quán (mỗi lúc mở một bản)',
      'Dùng mã bản quyền Phòng chụp, không cần mã mới',
      'Đang dùng TriOne cũ (1.0.117 / 1.0.120): cài bộ này, không bấm Cập nhật trên bản cũ',
    ],
    defaultVersion: 'v1.0.136',
    publishedOn: '02/01/2027',
    skipApiLookup: true,
    fallback: {
      size: '627.9 MB',
      url: 'https://github.com/tanhlt22/pica-photobox-releases/releases/download/pica-trione-v1.0.136/PicaPhotobox-TriOne-Setup-v1.0.136.exe',
    },
  },
];

interface EditionDownload extends EditionConfig {
  version: WritableSignal<string>;
  releaseDate: WritableSignal<string>;
  fileSize: WritableSignal<string>;
  downloadUrl: WritableSignal<string>;
}

interface PublicReleaseResponse {
  ok: boolean;
  product?: string;
  release: { version: string; notes: string | null; publishedAt: string } | null;
  installer: { available: boolean; size: number | null; downloadUrl: string; directUrl?: string };
}

@Component({
  selector: 'app-software-page',
  imports: [CommonModule, RouterModule],
  templateUrl: './software-page.html',
  styleUrl: './software-page.scss',
})
export class SoftwarePage implements OnInit {
  private readonly http = inject(HttpClient);

  readonly currentVersion = signal(DEFAULT_SOFTWARE_VERSION);
  readonly releaseDate = signal(DEFAULT_RELEASE_DATE);
  readonly platform = 'Windows 10 / 11 (64-bit)';
  readonly installerAvailable = signal(true);
  readonly editions: EditionDownload[] = EDITION_CONFIGS.map((config) => ({
    ...config,
    version: signal(config.defaultVersion),
    releaseDate: signal(config.publishedOn ?? '26/12/2026'),
    fileSize: signal(config.fallback.size),
    downloadUrl: signal(config.fallback.url),
  }));
  readonly googleDriveUrl = 'https://drive.google.com/drive/folders/12kUOKaVUdW9Bg3cdioG2PLshN5UhDHkD?usp=sharing';
  readonly googleDriveZipUrl = 'https://drive.google.com/drive/folders/12kUOKaVUdW9Bg3cdioG2PLshN5UhDHkD?usp=sharing';
  readonly googleDriveFolderUrl = 'https://drive.google.com/drive/folders/12kUOKaVUdW9Bg3cdioG2PLshN5UhDHkD?usp=sharing';

  downloadToastMessage = signal<string | null>(null);

  features: SoftwareFeature[] = [
    {
      icon: 'camera',
      title: 'Live View Đa Dòng Máy Ảnh Siêu Nét',
      description: 'Hỗ trợ máy ảnh Canon DSLR/Mirrorless, Sony Alpha (CrSDK), Nikon và Fujifilm qua USB với tốc độ 60 FPS, độ trễ dưới 30ms. Plug & Play nhận ngay không cần driver ngoài.',
      badge: 'Plug & Play'
    },
    {
      icon: 'sparkles',
      title: 'AI Face Beauty & Làm Đẹp Tự Nhiên',
      description: 'Nhận diện 468 điểm khuôn mặt với AI: Làm mịn da giữ nguyên vân da tự nhiên (Pore-preserving), xóa mụn thâm, làm trắng sáng răng khi cười, khử quầng thâm mắt và bóp cằm thon gọn tự nhiên.',
      badge: 'AI Retouch'
    },
    {
      icon: 'remote',
      title: 'Điều Khiển Từ Xa Bằng Điện Thoại (Web Remote)',
      description: 'Quản trị viên dễ dàng bấm chụp, chụp lại, chuyển chế độ và duyệt chuyển khoản ngân hàng 1 chạm từ smartphone qua mạng LAN không cần chạm màn hình Kiosk.',
      badge: 'Web Remote'
    },
    {
      icon: 'palette',
      title: 'Bộ Lọc Màu 3D LUT & Ảnh Thẻ Studio',
      description: 'Xem trước thời gian thực hàng chục tone màu điện ảnh (Hàn Quốc, Vintage, Film...) và tích hợp module chụp ảnh thẻ chuẩn quốc tế với AI tách nền.',
      badge: '3D LUT & ID'
    },
    {
      icon: 'screen',
      title: 'Thiết Kế Khung & Màn Hình Trực Quan',
      description: 'Hỗ trợ Frame Designer & Screen Designer kéo thả trực quan. Tuỳ biến countdown, sticker, chữ ký số và logo sự kiện dễ dàng theo mọi tỉ lệ (16:9, 9:16, 1:1).',
      badge: 'WYSIWYG'
    },
    {
      icon: 'printer',
      title: 'In Ảnh Siêu Tốc & Tự Động Ghép Khổ',
      description: 'Tự động cắt dải photo strip 2x6 inch hoặc in ảnh 4x6 (10x15cm) sắc nét chỉ trong 8-12 giây với máy in nhiệt DNP, Citizen, Hiti.',
      badge: 'Auto Print'
    },
    {
      icon: 'qr',
      title: 'QR Code & Cloud Gallery Tức Thì',
      description: 'Khách mời quét mã QR hiển thị trên màn hình để tải ngay ảnh gốc độ phân giải cao, file in và clip Boomerang / GIF về điện thoại không chạm.',
      badge: 'Instant QR'
    },
    {
      icon: 'shield',
      title: 'Kiosk Mode & Bảo Mật Mạng LAN',
      description: 'Chế độ khoá toàn màn hình (Kiosk Mode) bảo mật chống thoát ứng dụng. Cài đặt được bảo vệ bằng mã PIN và khoá phân quyền truy cập nội bộ an toàn.',
      badge: 'Security'
    },
    {
      icon: 'sync',
      title: 'Vận Hành Offline & Đồng Bộ Tự Động',
      description: 'Hoạt động 100% độc lập không cần Internet. Khi có mạng trở lại, toàn bộ ảnh, file in và lịch sử sự kiện sẽ tự động đồng bộ lên đám mây.',
      badge: 'Offline First'
    }
  ];

  readonly guideLinks = [
    { key: 'event', label: 'Bản Sự Kiện', image: '/guides/event/khach-result.webp' },
    { key: 'base', label: 'Phòng Base', image: '/guides/base/khach-welcome.webp' },
    { key: 'vintage', label: 'Phòng Vintage', image: '/guides/vintage/khach-welcome.webp' },
  ];

  techLimitations: TechLimitation[] = [
    {
      icon: 'lock',
      category: 'Xung Đột Ứng Dụng Hãng',
      title: 'Ứng Dụng Độc Quyền Của Hãng Máy Ảnh',
      level: 'critical',
      levelLabel: 'Bắt buộc tuân thủ',
      description: 'Pica Photobox đã tích hợp sẵn trọn bộ SDK điều khiển chính hãng (Canon EDSDK, Sony CrSDK...). Các ứng dụng quản lý máy ảnh của hãng sẽ chiếm độc quyền cổng kết nối USB (Exclusive Device Lock), gây lỗi rớt Live View hoặc từ chối bấm chụp.',
      items: [
        {
          name: 'Canon EOS Utility / EOS Webcam Utility',
          detail: 'Tuyệt đối tắt hoàn toàn (kể cả icon ở khay hệ thống Taskbar) trước khi khởi động Pica Photobox.'
        },
        {
          name: 'Sony Imaging Edge / Remote / Webcam',
          detail: 'Đóng mọi ứng dụng nền của Sony để nhường quyền điều khiển trực tiếp cho Sony CrSDK native.'
        },
        {
          name: 'Nikon Camera Control Pro / Nikon Webcam',
          detail: 'Tắt toàn bộ tiến trình điều khiển hoặc truyền file ngầm của Nikon đang mở trên Windows.'
        }
      ],
      recommendation: 'Khuyến nghị: Kiểm tra khay hệ thống (System Tray góc dưới phải Windows) để đảm bảo không có tiện ích máy ảnh nào chạy ngầm trước khi mở quầy Photobooth.'
    },
    {
      icon: 'cable',
      category: 'Băng Thông Cổng USB',
      title: 'Cổng Cắm USB & Cáp Kết Nối Máy Ảnh',
      level: 'critical',
      levelLabel: 'Phần cứng & Cáp nối',
      description: 'Luồng Live View 60 FPS độ trễ dưới 30ms kết hợp truyền tải tức thì ảnh gốc 24MP - 33MP đòi hỏi băng thông USB phải ổn định tuyệt đối và không bị chia sẻ chập chờn.',
      items: [
        {
          name: 'Cắm trực tiếp bo mạch chủ (Motherboard)',
          detail: 'Cắm cáp máy ảnh vào cổng USB 3.0 (màu xanh dương) ở mặt sau case PC hoặc cổng độc lập trên Mini PC/Laptop.'
        },
        {
          name: 'Tránh dùng USB Hub không nguồn phụ',
          detail: 'Không cắm máy ảnh chung USB Hub thụ động với máy in nhiệt hoặc màn hình cảm ứng để tránh sụt điện áp và nghẽn gói tin khi máy in hoạt động.'
        },
        {
          name: 'Tiêu chuẩn cáp USB Tethering',
          detail: 'Dùng cáp chuẩn USB 3.0 chống nhiễu có cục lọc từ ferrite core, chiều dài tối ưu dưới 3 mét. Nếu cần kéo dài trên 5 mét, bắt buộc dùng cáp Active USB hoặc cáp quang có cấp nguồn phụ.'
        }
      ],
      recommendation: 'Khuyến nghị: Dành riêng 1 cổng USB 3.0 độc lập cho máy ảnh và 1 cổng riêng cho máy in nhiệt để đạt hiệu suất 0ms giật lag.'
    },
    {
      icon: 'camera-setting',
      category: 'Cài Đặt Máy Ảnh',
      title: 'Chế Độ Phơi Sáng & Nguồn Điện Máy Ảnh',
      level: 'warning',
      levelLabel: 'Cài đặt vận hành',
      description: 'Đảm bảo độ sáng và tone màu của toàn bộ ảnh chụp trong sự kiện đồng đều 100%, đồng thời triệt tiêu rủi ro máy ảnh tự tắt nguồn giữa chừng.',
      items: [
        {
          name: 'Khóa chế độ Manual (M) & Tắt Auto ISO',
          detail: 'Chuyển vòng xoay chế độ máy sang M. Cố định khẩu độ (f/4 - f/8), tốc độ chụp (1/125s - 1/200s) và ISO cố định (100 - 400). Tuyệt đối không bật Auto ISO để tránh ảnh bị chớp sáng sai lệch khi đánh flash.'
        },
        {
          name: 'Chế độ lấy nét AF-Servo / AI Focus',
          detail: 'Thiết lập chế độ lấy nét tự động nhận diện khuôn mặt/mắt (Face/Eye Detection) để hệ thống bắt nét chuẩn xác vào khách chụp.'
        },
        {
          name: 'Tắt chế độ tự động tắt nguồn (Auto Sleep)',
          detail: 'Vào Menu máy ảnh -> Cài đặt nguồn (Power Management) -> Đặt Auto Power Off thành Disable / Never.'
        },
        {
          name: 'Sử dụng bộ nguồn cắm điện (Dummy Battery)',
          detail: 'Sử dụng adapter nguồn cắm điện trực tiếp (DC Coupler / Dummy Battery hoặc Type-C PD) thay vì pin máy ảnh để đảm bảo máy hoạt động liên tục 8-12 tiếng không lo chai pin hay sụt áp.'
        }
      ],
      recommendation: 'Khuyến nghị: Luôn chuẩn bị sẵn 1 bộ Dummy Battery dự phòng và kiểm tra vòng xoay chế độ máy ảnh ở vị trí M trước giờ đón khách.'
    },
    {
      icon: 'printer-gear',
      category: 'Máy In Nhiệt Sự Kiện',
      title: 'Cấu Hình Driver Máy In & Khổ Giấy Windows',
      level: 'warning',
      levelLabel: 'In ấn tự động',
      description: 'Phần mềm tương thích hoàn hảo với các dòng máy in nhiệt DNP DS-RX1HS, DS620, Citizen CY-02, Hiti P525L... Hệ thống in tự động gửi lệnh thông qua Windows Print Spooler.',
      items: [
        {
          name: 'Cài đặt Driver Windows chính hãng',
          detail: 'Cài đặt bản driver mới nhất từ trang chủ DNP, Citizen hoặc Hiti dành cho Windows 10/11 64-bit trước khi kết nối.'
        },
        {
          name: 'Thiết lập khổ giấy mặc định sẵn (Printing Preferences)',
          detail: 'Vào Control Panel -> Devices and Printers -> Click chuột phải máy in -> Printing Preferences: Chọn khổ giấy mặc định là 4x6 inch (10x15cm) hoặc kích hoạt chế độ cắt 2 dải (2-inch cut) nếu in photo strip.'
        },
        {
          name: 'Tránh ngắt nguồn đột ngột khi đang in',
          detail: 'Không rút cáp USB hoặc tắt công tắc nguồn khi máy in đang cuốn giấy. Pica Photobox tích hợp sẵn công cụ Clear Print Queue 1-chạm nếu phát hiện kẹt hàng đợi từ Windows.'
        }
      ],
      recommendation: 'Khuyến nghị: Chạy tính năng "In Trang Thử Nghiệm" trong phần Cài đặt của Pica Photobox để xác nhận máy in đã sẵn sàng và khổ giấy đúng chuẩn.'
    },
    {
      icon: 'wifi-router',
      category: 'Mạng Không Dây',
      title: 'Mạng LAN Nội Bộ & Web Remote Trên Smartphone',
      level: 'info',
      levelLabel: 'Mạng LAN không dây',
      description: 'Tính năng Web Remote cho phép quản trị viên bấm chụp, chọn chụp lại và duyệt chuyển khoản ngân hàng 1 chạm ngay trên điện thoại thông qua mạng Wi-Fi/LAN.',
      items: [
        {
          name: 'Kết nối chung mạng nội bộ (LAN / Wi-Fi)',
          detail: 'Điện thoại quản trị và máy tính Photobooth bắt buộc phải kết nối vào cùng 1 mạng Wi-Fi hoặc cùng switch mạng LAN.'
        },
        {
          name: 'Không bật AP Isolation (Client Isolation)',
          detail: 'Router Wi-Fi tại địa điểm sự kiện không được bật tính năng AP Isolation hoặc mạng khách (Guest Wi-Fi), vì chế độ này chặn các thiết bị nội bộ giao tiếp với nhau.'
        },
        {
          name: 'Giải pháp Mobile Hotspot khi không có Wi-Fi',
          detail: 'Nếu sự kiện ngoài trời hoặc Wi-Fi hội trường bị chặn cổng, bạn chỉ cần bật Mobile Hotspot trên máy tính Windows (hoặc phát từ điện thoại), kết nối các máy lại là có thể điều khiển mượt mà không cần Internet.'
        }
      ],
      recommendation: 'Khuyến nghị: Trang bị một bộ phát Wi-Fi bỏ túi (Pocket Router) phát riêng cho quầy Photobooth để đường truyền độc lập, tốc độ phản hồi dưới 10ms.'
    },
    {
      icon: 'cpu-chip',
      category: 'Cấu Hình Hệ Thống',
      title: 'Yêu Cầu Hệ Điều Hành & Cấu Hình Phần Cứng',
      level: 'info',
      levelLabel: 'Cấu hình đề xuất',
      description: 'Để bộ xử lý AI Face Beauty 468 điểm và thuật toán làm đẹp vân da tự nhiên chạy mượt mà theo thời gian thực kết hợp render khung ảnh 4K sắc nét.',
      items: [
        {
          name: 'Hệ điều hành Windows 10/11 (64-bit)',
          detail: 'Chỉ hỗ trợ hệ điều hành Windows 10 hoặc Windows 11 bản 64-bit. Không hỗ trợ Windows 7/8, Windows 32-bit hay macOS.'
        },
        {
          name: 'Bộ vi xử lý (CPU)',
          detail: 'Tối thiểu Intel Core i5 thế hệ 8 trở lên hoặc AMD Ryzen 5 thế hệ 3 trở lên (khuyến nghị 6 nhân 12 luồng) để xử lý đa luồng AI và Live View song song.'
        },
        {
          name: 'Bộ nhớ RAM & Ổ cứng',
          detail: 'Tối thiểu 8GB RAM (khuyến nghị 16GB RAM để xử lý hàng loạt ảnh độ phân giải cao). Ổ cứng SSD còn trống ít nhất 20GB cho dữ liệu sự kiện.'
        },
        {
          name: 'Card đồ họa (GPU)',
          detail: 'Hỗ trợ card onboard Intel UHD Graphics 630 trở lên hoặc card đồ họa rời NVIDIA GeForce GTX để tăng tốc phần cứng DirectX/GPU.'
        }
      ],
      recommendation: 'Khuyến nghị: Bộ máy Mini PC nhỏ gọn (Intel NUC hoặc Minisforum Ryzen) kết hợp màn hình cảm ứng Full HD là giải pháp tối ưu cho booth chụp di động.'
    }
  ];

  releaseUpdates: ReleaseUpdate[] = [
    {
      version: 'v1.0.117 / v1.0.134 / v1.0.135 / v1.0.136',
      releaseDate: '02/01/2027',
      isLatest: true,
      tagText: 'Bản mới nhất',
      summary: 'Zoom ảnh giống nhau trên màn hình và bản in, màn kết thúc hiện ảnh thành phẩm. Áp dụng cho Sự kiện (v1.0.117), Quán Vintage (v1.0.134), Quán Base (v1.0.135) và TriOne (v1.0.136).',
      downloadSize: 'Event 628.0 MB (v1.0.117) • Booth Vintage 688.7 MB (v1.0.134) • Booth Base 687.9 MB (v1.0.135) • TriOne 627.9 MB (v1.0.136)',
      changes: [
        { category: 'fixed', label: 'Zoom ảnh trên strip 2 cột', text: 'Zoom ảnh nào chỉ đổi ảnh đó, hai cột giống nhau, bản in khớp với màn hình.' },
        { category: 'improved', label: 'Màn kết thúc (Sự kiện, Quán Vintage)', text: 'Hiện ảnh thành phẩm trước rồi mới chạy video hậu trường.' },
        { category: 'fixed', label: 'An toàn mạng nội bộ', text: 'Thiết bị khác cùng mạng chỉ dùng được trang điều khiển khi có mã PIN.' },
      ],
    },
    {
      version: 'v1.0.116 / v1.0.131 / v1.0.132 / v1.0.133',
      releaseDate: '02/01/2027',
      isLatest: false,
      tagText: 'Cả 4 bản',
      summary: 'Sửa lỗi máy Canon không chụp được khi thư mục lưu ảnh có dấu tiếng Việt. Áp dụng cho Sự kiện (v1.0.116), Quán Vintage (v1.0.131), Quán Base (v1.0.132) và TriOne (v1.0.133).',
      downloadSize: 'Event 628.0 MB (v1.0.116) • Booth Vintage 688.6 MB (v1.0.131) • Booth Base 687.9 MB (v1.0.132) • TriOne 627.9 MB (v1.0.133)',
      changes: [
        { category: 'fixed', label: 'Máy Canon báo lỗi 0xA3', text: 'Chụp được khi ảnh lưu trong thư mục có dấu, ví dụ thư mục Hình ảnh của Windows tiếng Việt.' },
        { category: 'fixed', label: 'Làm nét và chỉnh màu khi in', text: 'Không còn bị bỏ qua khi ảnh nằm trong thư mục có dấu.' },
        { category: 'improved', label: 'Khi không lưu được ảnh', text: 'Màn hình ghi rõ thư mục nào không ghi được và cách xử lý.' },
      ],
    },
    {
      version: 'v1.0.115 (Sự kiện)',
      releaseDate: '01/01/2027',
      isLatest: false,
      tagText: 'Bản Sự kiện',
      summary: 'Màn chờ in hiện đúng thứ tự: chỉnh sửa xong, chờ in, rồi tới màn kết thúc. Chỉ áp dụng cho bản Sự kiện.',
      downloadSize: 'Event 627.9 MB (v1.0.115)',
      changes: [
        { category: 'fixed', label: 'Màn chờ in', text: 'Chỉ hiện một lần sau khi chỉnh sửa. Bấm In ở màn kết thúc không còn nhảy màn.' },
        { category: 'improved', label: 'Khi tắt Tự động in', text: 'Màn chờ vẫn hiện và ghi Đang chuẩn bị ảnh. Sự kiện tắt chức năng in thì bỏ qua màn này.' },
      ],
    },
    {
      version: 'v1.0.114 (Sự kiện)',
      releaseDate: '31/12/2026',
      isLatest: false,
      tagText: 'Bản Sự kiện',
      summary: 'Sửa lỗi đơ màn hình khi khách bấm X chụp lại ngay sau khi chụp. Chỉ áp dụng cho bản Sự kiện.',
      downloadSize: 'Event 627.9 MB (v1.0.114)',
      changes: [
        { category: 'fixed', label: 'Chụp lại trong lúc chụp', text: 'Bấm X thì đếm lại ngay khi có hình máy ảnh. Máy ảnh chuẩn bị ở chế độ nền nên màn hình không bị đứng.' },
        { category: 'improved', label: 'Khi phải chờ máy ảnh', text: 'Màn hình luôn có chữ báo, không còn để trống.' },
      ],
    },
    {
      version: 'v1.0.113 / v1.0.128 / v1.0.129 / v1.0.130',
      releaseDate: '30/12/2026',
      isLatest: false,
      tagText: 'Bản trước',
      summary: 'Sửa lỗi thanh toán QR khi đơn hết hạn. Áp dụng cho Sự kiện (v1.0.113), Quán Vintage (v1.0.128), Quán Base (v1.0.129) và TriOne (v1.0.130).',
      downloadSize: 'Event 627.9 MB (v1.0.113) • Booth Vintage 688.7 MB (v1.0.128) • Booth Base 687.8 MB (v1.0.129) • TriOne 627.9 MB (v1.0.130)',
      changes: [
        { category: 'fixed', label: 'Mã QR hết hạn (Quán Vintage, Quán Base, TriOne)', text: 'Hết giờ thì mã cũ được che đi, khách bấm Tạo mã mới. Trước đây mã cũ vẫn hiện nên khách có thể chuyển tiền mà máy không nhận.' },
        { category: 'fixed', label: 'Chuyển tiền sát giờ', text: 'Máy kiểm tra thêm một lần trước khi hủy đơn.' },
        { category: 'improved', label: 'Kết nối SePay', text: 'Hỏi SePay thưa hơn, và ghi lại lý do vào nhật ký khi SePay từ chối.' },
      ],
    },
    {
      version: 'v1.0.112 / v1.0.125 / v1.0.126 / v1.0.127',
      releaseDate: '29/12/2026',
      isLatest: false,
      tagText: 'Bản trước',
      summary: 'Chọn màu và chỉnh màu mượt hơn trên máy yếu. Áp dụng cho Sự kiện (v1.0.112), Quán Vintage (v1.0.125), Quán Base (v1.0.126) và TriOne (v1.0.127). Vintage có thêm nút chỉnh ánh sáng nhanh.',
      downloadSize: 'Event 628.0 MB (v1.0.112) • Booth Vintage 688.6 MB (v1.0.125) • Booth Base 687.7 MB (v1.0.126) • TriOne 627.9 MB (v1.0.127)',
      changes: [
        { category: 'new', label: 'Chỉnh ánh sáng nhanh (Quán Vintage)', text: 'Nút mặt trời ở màn chờ mở bảng ISO, tốc độ, khẩu độ, cân bằng trắng. Bấm cộng trừ là thấy ngay trên hình máy ảnh.' },
        { category: 'improved', label: 'Khách chọn màu', text: 'Ảnh xem trước nhẹ hơn và phần chạy nền đợi khách ngừng bấm. Ảnh in không đổi.' },
        { category: 'fixed', label: 'Khay ảnh (Quán Vintage, Quán Base, TriOne)', text: 'Đổi màu không còn làm ảnh nhỏ chớp tắt.' },
        { category: 'improved', label: 'Studio Chỉnh Màu', text: 'Ảnh đổi ngay trong lúc kéo thanh trượt.' },
      ],
    },
    {
      version: 'v1.0.111 (Sự kiện)',
      releaseDate: '29/12/2026',
      isLatest: false,
      tagText: 'Bản Sự kiện',
      summary: 'Ảnh lưu nhẹ hơn, giữ nguyên kích thước. Chỉ áp dụng cho bản Sự kiện.',
      downloadSize: 'Event 627.9 MB (v1.0.111)',
      changes: [
        { category: 'improved', label: 'Dung lượng ảnh', text: 'Ảnh ghép khung và ảnh đơn được nén thêm một ít để tải lên và tải về nhanh hơn.' },
      ],
    },
    {
      version: 'v1.0.110 (Sự kiện)',
      releaseDate: '29/12/2026',
      isLatest: false,
      tagText: 'Bản Sự kiện',
      summary: 'Thêm màn chờ in 5 giây. Chỉ áp dụng cho bản Sự kiện.',
      downloadSize: 'Event 627.9 MB (v1.0.110)',
      changes: [
        { category: 'new', label: 'Khách bấm in', text: 'Ở màn kết quả, bấm in sẽ hiện màn chờ 5 giây rồi tự quay lại.' },
        { category: 'improved', label: 'Tự động in', text: 'Màn chờ in rút từ 7 giây xuống 5 giây.' },
      ],
    },
    {
      version: 'v1.0.109 / v1.0.123 / v1.0.124',
      releaseDate: '29/12/2026',
      isLatest: false,
      tagText: 'Bản trước',
      summary: 'Sửa lỗi tắt màu không lưu và trả lại các bản sửa lỗi máy ảnh Nikon. Áp dụng cho Sự kiện (v1.0.109) và Quán Base (v1.0.123); TriOne (v1.0.124) nhận phần sửa màu.',
      downloadSize: 'Event 628.1 MB (v1.0.109) • Booth Base 687.9 MB (v1.0.123) • TriOne 627.9 MB (v1.0.124)',
      changes: [
        { category: 'fixed', label: 'Tắt và xóa màu', text: 'Màu đã tắt hoặc xóa không còn tự hiện lại.' },
        { category: 'fixed', label: 'Máy ảnh Nikon (Sự kiện, Quán Base)', text: 'Đóng gói lại đủ các bản sửa lỗi chụp Nikon bị thiếu ở bản trước.' },
        { category: 'improved', label: 'Lúc đếm giây (Quán Base)', text: 'Hình máy ảnh đều hơn, bớt khựng.' },
      ],
    },
    {
      version: 'v1.0.122 (Quán Vintage)',
      releaseDate: '28/12/2026',
      isLatest: false,
      tagText: 'Bản Vintage',
      summary: 'Màn chào toàn màn hình, sửa lỗi tắt màu không lưu, hình máy ảnh mượt hơn lúc đếm giây, cho khách chụp lại trong số giây tự đặt. Chỉ áp dụng cho bản Quán Vintage.',
      downloadSize: 'Booth Vintage 688.7 MB (v1.0.122)',
      changes: [
        { category: 'new', label: 'Màn chào', text: 'Hình máy ảnh phủ kín màn hình, chỉ có logo và nút START nhỏ. Có thể tự chọn ảnh nền trong Cài đặt.' },
        { category: 'new', label: 'Giờ chụp lại', text: 'Cho khách chụp lại trong số giây bạn đặt, hoặc không giới hạn. Mặc định tắt, bật trong Cài đặt màn chỉnh sửa.' },
        { category: 'fixed', label: 'Tắt và xóa màu', text: 'Màu đã tắt hoặc xóa không còn tự hiện lại.' },
        { category: 'fixed', label: 'Máy ảnh Nikon', text: 'Đóng gói lại đủ các bản sửa lỗi chụp Nikon bị thiếu ở bản 1.0.118.' },
        { category: 'improved', label: 'Lúc đếm giây', text: 'Hình máy ảnh mượt hơn.' },
        { category: 'improved', label: 'Màn chỉnh sửa', text: 'Mở ra thấy cả khung, chạm ô nào mới phóng to ô đó. Ảnh để chọn to hơn, vuốt ngang để xem thêm.' },
      ],
    },
    {
      version: 'v1.0.108 (Sự kiện)',
      releaseDate: '27/12/2026',
      isLatest: false,
      tagText: 'Bản Sự kiện',
      summary: 'Nút X khi chụp không còn lặp, hiện lại ảnh nhỏ các tấm đã chụp, vòng đếm ngược mới. Chỉ áp dụng cho bản Sự kiện.',
      downloadSize: 'Event 628.1 MB (v1.0.108)',
      changes: [
        { category: 'fixed', label: 'Nút X khi chụp', text: 'Không còn chụp đi chụp lại không dừng. Mỗi ảnh chụp lại tối đa 2 lần.' },
        { category: 'new', label: 'Ảnh nhỏ khi đang chụp', text: 'Các tấm đã chụp hiện nhỏ ở mép dưới màn hình.' },
        { category: 'improved', label: 'Đếm ngược', text: 'Chỉ còn số và viền chạy một vòng mỗi giây, không che tối hình máy ảnh.' },
      ],
    },
    {
      version: 'v1.0.107 (Sự kiện)',
      releaseDate: '27/12/2026',
      isLatest: false,
      tagText: 'Bản trước',
      summary: 'Sửa màn chờ không hiện hình máy ảnh, nút X khi chụp lại và ảnh kéo chỉnh không vào bản in. Chỉ áp dụng cho bản Sự kiện.',
      downloadSize: 'Event 628.1 MB (v1.0.107)',
      changes: [
        { category: 'fixed', label: 'Hình máy ảnh ở màn chờ', text: 'Bật "Hiện hình máy ảnh" là hiện, kể cả khi sự kiện có ảnh nền. Muốn hiện ảnh nền thì tắt công tắc này.' },
        { category: 'fixed', label: 'Nút X khi chụp', text: 'Bấm là phản hồi ngay, không còn đứng im.' },
        { category: 'fixed', label: 'Chụp lại', text: 'Chụp lại một ảnh không làm tăng số ảnh phải chụp.' },
        { category: 'fixed', label: 'Kéo, phóng ảnh trong khung', text: 'Ảnh in và ảnh cuối giữ đúng vị trí khách đã chỉnh.' },
      ],
    },
    {
      version: 'v1.0.121 (TriOne)',
      releaseDate: '27/12/2026',
      isLatest: false,
      tagText: 'Bản TriOne',
      summary: 'TriOne trở thành bản riêng: thư mục cài, dữ liệu và kênh cập nhật tách khỏi bản Quán.',
      downloadSize: 'TriOne 628.0 MB (v1.0.121)',
      changes: [
        { category: 'new', label: 'Kênh cập nhật riêng', text: 'Bản TriOne chỉ nhận bản cập nhật của TriOne.' },
        { category: 'improved', label: 'Cài lần đầu', text: 'Bản mới bắt đầu với cài đặt trống: nhập lại mã bản quyền Phòng chụp và cài đặt quán.' },
      ],
    },
    {
      version: 'v1.0.106 / v1.0.119 / v1.0.118',
      releaseDate: '26/12/2026',
      isLatest: false,
      tagText: 'Sự kiện và Quán',
      summary: 'Sửa lỗi phiên chụp bị kẹt, không đẩy được ảnh lên Drive khi máy chậm. Áp dụng cho cả Sự kiện (v1.0.106), Quán Base (v1.0.119) và Quán Vintage (v1.0.118).',
      downloadSize: 'Event 628.1 MB (v1.0.106) • Booth Base 687.8 MB (v1.0.119) • Booth Vintage 688.7 MB (v1.0.118)',
      changes: [
        { category: 'fixed', label: 'Ảnh kẹt không lên Drive', text: 'Khi máy bận lúc lưu ảnh ghép, phần mềm tự lưu lại thay vì để phiên chụp bị kẹt.' },
        { category: 'new', label: 'Tự cứu phiên cũ', text: 'Phiên đã ghép xong nhưng bị kẹt từ trước được tự hoàn tất và đẩy bù lên Drive, không tự in lại.' },
        { category: 'improved', label: 'Bộ cài bản Sự kiện', text: 'Nhẹ hơn khoảng 115 MB.' },
      ],
    },
    {
      version: 'v1.0.105 / v1.0.116 / v1.0.115',
      releaseDate: '26/12/2026',
      isLatest: false,
      tagText: 'Bản trước',
      summary: 'Làm đẹp đúng hơn khi khách che miệng, hết vệt màu lạ trên da, thêm kiểu làm mịn nhẹ cho máy yếu. Áp dụng cho cả Sự kiện (v1.0.105), Quán Base (v1.0.116) và Quán Vintage (v1.0.115).',
      downloadSize: 'Event 743.6 MB (v1.0.105) • Booth Base 687.9 MB (v1.0.116) • Booth Vintage 688.6 MB (v1.0.115)',
      changes: [
        { category: 'fixed', label: 'Che tay lên miệng', text: 'Không còn vệt xám hình môi và màu đỏ ở kẽ ngón tay khi khách che miệng.' },
        { category: 'fixed', label: 'Vệt vàng, xanh trên da', text: 'Chỗ AI xóa mụn không còn bị lệch màu.' },
        { category: 'new', label: 'Làm mịn nhẹ', text: 'Kiểu làm mịn da không cần AI, dành cho máy cấu hình yếu.' },
        { category: 'improved', label: 'Ảnh khách tải về', text: 'Nhẹ hơn để gửi nhanh hơn; ảnh in giữ nguyên chất lượng.' },
        { category: 'improved', label: 'Máy yếu (bản Sự kiện)', text: 'Xuất ảnh nhẹ hơn khi chụp liên tục.' },
      ],
    },
    {
      version: 'v1.0.104 / v1.0.114 / v1.0.113',
      releaseDate: '24/12/2026',
      isLatest: false,
      tagText: 'Bản trước',
      summary: 'Thao tác cảm ứng mượt và đúng hơn, ảnh phóng to trong khung in ra đúng như trên màn hình. Áp dụng cho cả Sự kiện (v1.0.104), Quán Base (v1.0.114) và Quán Vintage (v1.0.113).',
      downloadSize: 'Event 743.6 MB (v1.0.104) • Booth Base 687.8 MB (v1.0.114) • Booth Vintage 688.7 MB (v1.0.113)',
      changes: [
        { category: 'fixed', label: 'Phóng to ảnh rồi in', text: 'Chạm vào ảnh trong khung rồi bấm − / + thì phóng chính tấm ảnh đó, bản in ra đúng như đang thấy.' },
        { category: 'fixed', label: 'Thanh kéo làm đẹp', text: 'Kéo được bằng ngón tay, trước đây chỉ bấm được.' },
        { category: 'fixed', label: 'Vuốt danh sách', text: 'Vuốt bộ lọc, làm đẹp, xem lại không còn bị đứng hoặc chọn nhầm.' },
        { category: 'improved', label: 'Màn chọn khung', text: 'Vuốt mượt hơn khoảng hai lần trên máy có card đồ họa.' },
        { category: 'improved', label: 'Tiện dụng', text: 'Chạm ngoài khung để bỏ chọn ô; nút mở menu Cài đặt không còn bị khuất trên màn hình nhỏ.' },
      ],
    },
    {
      version: 'v1.0.103 / v1.0.112 / v1.0.111',
      releaseDate: '24/12/2026',
      isLatest: false,
      tagText: 'Bản trước',
      summary: 'Sửa lỗi chụp với máy ảnh Nikon cho cả Sự kiện (v1.0.103), Quán Base (v1.0.112) và Quán Vintage (v1.0.111); bản Sự kiện hiện lại ảnh nền màn hình chờ.',
      downloadSize: 'Event 743.6 MB (v1.0.103) • Booth Base 687.8 MB (v1.0.112) • Booth Vintage 688.7 MB (v1.0.111)',
      changes: [
        { category: 'fixed', label: 'Chụp bằng máy Nikon', text: 'Sửa lỗi máy đã chụp nhưng phần mềm báo không có ảnh; tự chụp lại khi trượt nét; hình trực tiếp hiện lại nhanh hơn sau khi chụp.' },
        { category: 'fixed', label: 'Hình trực tiếp sau khi chụp', text: 'Chỉ bắt đầu đếm ảnh kế tiếp khi đã có hình mới, không còn treo hình cũ trong lúc đếm.' },
        { category: 'fixed', label: 'Thông số máy ảnh', text: 'Luôn hiện đủ ISO, tốc độ, khẩu độ và nhắc vặn núm sang M khi máy đang khóa thông số.' },
        { category: 'fixed', label: 'Ảnh nền màn hình chờ (bản Sự kiện)', text: 'Ảnh nền hiện cả khi đang bật hình máy ảnh; ảnh chụp dọc không còn bị nằm ngang.' },
      ],
    },
    {
      version: 'v1.0.100 / v1.0.107 / v1.0.108',
      releaseDate: '24/12/2026',
      isLatest: false,
      tagText: 'Bản trước',
      summary: 'Bản mới cho cả Sự kiện (v1.0.100), Quán Base (v1.0.107) và Quán Vintage (v1.0.108): giao diện chạy native hoàn toàn, hỗ trợ đủ bốn hãng máy ảnh và sửa nhiều lỗi khi chụp, xem lại.',
      downloadSize: 'Event 743.6 MB (v1.0.100) • Booth Base 687.8 MB (v1.0.107) • Booth Vintage 688.7 MB (v1.0.108)',
      changes: [
        { category: 'new', label: 'Máy ảnh Canon, Sony, Nikon, Fujifilm', text: 'Bổ sung và hoàn thiện kết nối Nikon, Sony, Fujifilm, có hướng dẫn xử lý khi máy ảnh báo lỗi.' },
        { category: 'new', label: 'Giao diện native hoàn toàn', text: 'Không còn dùng trình duyệt nhúng, bộ cài nhẹ hơn khoảng 180 - 220 MB.' },
        { category: 'improved', label: 'Tải ảnh lên Drive', text: 'Tự tiếp tục phần còn dở khi mạng rớt giữa chừng.' },
        { category: 'improved', label: 'Live View & đồng hồ đếm ngược', text: 'Live View mượt hơn, thời điểm máy chụp khớp hơn với lúc đồng hồ về 0.' },
        { category: 'fixed', label: 'Màn Xem lại & Chỉnh sửa', text: 'Hết giờ đúng lúc bấm chụp lại không còn nhảy sang màn QR; nút X thoát hẳn phiên.' },
        { category: 'fixed', label: 'Mã QR trong khung', text: 'Viền trắng mỏng hơn, đúng vị trí và kích thước đã đặt.' },
        { category: 'fixed', label: 'Bộ cài đầy đủ hơn', text: 'Kèm sẵn ffmpeg để dựng video và ảnh trang phục cho ảnh thẻ.' },
      ],
    },
    {
      version: 'v1.0.100 / v1.0.101',
      releaseDate: '20/12/2026',
      isLatest: false,
      tagText: 'Bản trước',
      summary: 'Tách riêng kênh cập nhật OTA cho bản Quán Base (stable • v1.0.100) và Quán Vintage (beta • v1.0.101), đồng bộ bản vá màu môi & lỗi đổi frame cho cả Sự kiện (v1.0.99) và Phòng chụp.',
      downloadSize: 'Event 958.9 MB (v1.0.99) • Booth Base 910.3 MB (v1.0.100) • Booth Vintage 872.7 MB (v1.0.101)',
      changes: [
        { category: 'improved', label: 'Tách kênh cập nhật Base / Vintage', text: 'Bản Quán Base mặc định nhận update kênh stable; bản Quán Vintage mặc định nhận update kênh beta để không bị cập nhật đè giao diện lẫn nhau.' },
        { category: 'fixed', label: 'Sửa lỗi màu môi & viền trong môi', text: 'Chặn làm tối rãnh môi trong ApplyFeatureClarity, nâng ngưỡng bảo vệ vùng tối/bóng sáng đèn flash và dùng median/adaptive cavity cho mặt nạ môi để màu môi đều tự nhiên.' },
        { category: 'fixed', label: 'Sửa lỗi đổi frame ở màn Xem lại & Chỉnh sửa', text: 'Đồng bộ photo_sessions.frame_id xuống SQLite và xóa cache overlay cũ để tránh hiện vệt bóng frame cũ mờ trên bản in.' },
        { category: 'improved', label: 'Chất lượng xuất ảnh 2x6 & 4x6', text: 'Nâng trần xuất ảnh dải 2x6 lên 1800×5400px, 4x6 lên 2400×3600px, JPEG Chroma 4:4:4 Q96/Q98 300 DPI, CatmullRom overlay upscale và tắt double-sharpen khi in.' }
      ]
    },
    {
      version: 'v1.0.99',
      releaseDate: '20/12/2026',
      isLatest: false,
      tagText: 'Bản trước',
      summary: 'Phát hành bộ cài Pica Photobox Event v1.0.99 (.NET 10) với nâng cấp chất lượng in 2x6 5400px, sửa lỗi viền trong môi bị đen/không đều và lỗi dính lớp frame cũ mờ khi đổi frame ở màn xem lại.',
      downloadSize: 'Event 958.9 MB (v1.0.99) • Booth (v1.0.99)',
      changes: [
        { category: 'fixed', label: 'Sửa lỗi màu môi & viền trong môi', text: 'Chặn làm tối rãnh môi trong ApplyFeatureClarity, nâng ngưỡng bảo vệ vùng tối/bóng sáng đèn flash và dùng median/adaptive cavity cho mặt nạ môi để màu môi đều tự nhiên.' },
        { category: 'fixed', label: 'Sửa lỗi đổi frame ở màn Xem lại & Chỉnh sửa', text: 'Đồng bộ photo_sessions.frame_id xuống SQLite và xóa cache overlay cũ để tránh hiện vệt bóng frame cũ mờ trên bản in.' },
        { category: 'improved', label: 'Chất lượng xuất ảnh 2x6 & 4x6', text: 'Nâng trần xuất ảnh dải 2x6 lên 1800×5400px, 4x6 lên 2400×3600px, JPEG Chroma 4:4:4 Q96/Q98 300 DPI, CatmullRom overlay upscale và tắt double-sharpen khi in.' }
      ]
    },
    {
      version: 'v1.0.88',
      releaseDate: '12/12/2026',
      isLatest: false,
      tagText: 'Bản trước',
      summary: 'Phát hành bản Quán (Booth) v1.0.88 với giao diện Vintage hoàn toàn mới, đồng bộ luồng chụp & chỉnh sửa ảnh tối ưu cho màn hình cảm ứng (Event đồng bộ v1.0.87).',
      downloadSize: 'Booth 911.5 MB • Event 988.7 MB (v1.0.87)',
      changes: [
        { category: 'new', label: 'Giao diện Booth Vintage', text: 'Thiết kế đồng bộ từ màn hình chào, chọn khung, Live View đếm ngược LED kích thước lớn tới màn hình TV chia sẻ ảnh QR.' },
        { category: 'improved', label: 'Màn hình Xem lại & Chỉnh sửa', text: 'Thanh kéo zoom đặt giữa +/- theo đúng chiều dọc/ngang, lưới bộ lọc gọn sắc nét, tự động thu về toàn khung khi chọn đủ ảnh và hỗ trợ phóng/kéo từng ô ảnh mượt mà.' },
        { category: 'improved', label: 'Bộ cài đặt Booth v1.0.88', text: 'Phát hành chính thức bộ cài PicaPhotobox-Booth-Setup-v1.0.88.exe và gói cập nhật OTA trực tuyến.' }
      ]
    },
    {
      version: 'v1.0.82',
      releaseDate: '24/11/2026',
      isLatest: false,
      tagText: 'Bản trước',
      summary: 'Nâng cấp lớn về công nghệ làm đẹp da giữ nguyên kết cấu vân da tự nhiên (FaceFineField) và viền môi chuẩn nét (FaceLipMask); tối ưu hiển thị màn hình xem lại sắc nét; bổ sung tính năng xem lại phiên chụp trong menu Cài đặt phòng chụp (Bản Booth); phát hành chính thức 2 phiên bản độc lập Event & Booth.',
      downloadSize: 'Event 910.3 MB • Booth 910.2 MB',
      changes: [
        { category: 'improved', label: 'Làm đẹp da giữ trọn vân da tự nhiên (FaceFineField)', text: 'Cơ chế lọc đa tần số giữ nguyên 102-111% chi tiết lỗ chân lông và vùng mắt trên ảnh 24MP, chỉ làm mịn các mảng đốm và khuyết điểm lớn.' },
        { category: 'improved', label: 'Viền môi tự nhiên chuẩn nét (FaceLipMask)', text: 'Mặt nạ môi độ phân giải cao kết hợp đường viền PFLD và phân tích sắc tố môi, ngăn chặn triệt để hiện tượng lem màu viền môi (~20px) và giữ màu môi đỏ hồng tự nhiên.' },
        { category: 'improved', label: 'Màn hình xem lại ảnh siêu nét', text: 'Render ảnh ở độ phân giải thực tế (1080 - 2200px) kết hợp cache UNet, tách lớp bóng đổ giúp ảnh hiển thị trên màn hình xem lại sắc nét chuẩn studio.' },
        { category: 'new', label: 'Bản Quán (Booth): Xem lại phiên chụp trong Cài đặt', text: 'Thêm tab Xem lại phòng chụp (sau mã PIN Cài đặt): mở lịch sử phiên chụp, in lại ảnh và quét mã QR lấy ảnh tương tự luồng sự kiện.' },
        { category: 'improved', label: 'Phát hành chính thức 2 bản Event & Booth v1.0.82', text: 'Bộ cài đặt PicaPhotobox-Event-Setup-v1.0.82.exe và PicaPhotobox-Booth-Setup-v1.0.82.exe sẵn sàng tải về với kênh OTA riêng biệt.' }
      ]
    },
    {
      version: 'v1.0.81',
      releaseDate: '20/11/2026',
      isLatest: false,
      tagText: 'Bản trước',
      summary: 'Pica Photobox tách thành hai phiên bản độc lập: Event cho đơn vị chụp ảnh sự kiện và Booth cho quán/studio tự phục vụ. Mỗi bản có bộ cài, bản quyền và kênh cập nhật riêng, cài song song được trên cùng một máy. Ứng dụng luôn chạy với quyền quản trị để kích hoạt và cài driver ổn định.',
      downloadSize: 'Event 909.6 MB • Booth 909.6 MB',
      changes: [
        { category: 'new', label: 'Hai phiên bản Event và Booth', text: 'Event (chế độ Sự kiện) và Booth (Phòng chụp, Self-Booth, thanh toán, voucher, vòng quay) được phát hành thành hai bộ cài riêng, không còn gộp chung.' },
        { category: 'new', label: 'Cập nhật và bản quyền riêng từng bản', text: 'Mỗi phiên bản nhận bản cập nhật độc lập. Mã bản quyền cũ vẫn dùng được cho cả hai bản; mã cấp mới chỉ dùng cho đúng phiên bản.' },
        { category: 'fixed', label: 'Tự chạy bằng quyền Administrator', text: 'Ứng dụng yêu cầu quyền quản trị ngay khi mở (kể cả khi tự khởi động sau cài đặt hoặc sau khi cập nhật) nên không còn lỗi không kích hoạt được.' },
        { category: 'improved', label: 'Đồng bộ thương hiệu Pica Photobox', text: 'Tên ứng dụng, thư mục cài đặt, shortcut, dữ liệu và thông báo đều dùng thương hiệu Pica Photobox.' }
      ]
    },
    {
      version: 'v1.0.80',
      releaseDate: '20/11/2026',
      isLatest: false,
      tagText: 'Bản trước',
      summary: 'Đồng bộ luồng in Sự kiện theo Thiết lập in (printPolicy), nâng cấp pipeline làm đẹp AI Alibaba + PFLD 106-lite mượt mà, tối ưu tốc độ render/xuất ảnh in và tích hợp Self-Booth cùng hệ thống OTA Cloudflare R2/D1.',
      downloadSize: '955.5 MB',
      changes: [
        { category: 'improved', label: 'Đồng bộ luồng in Sự kiện theo Thiết lập in', text: 'Loại bỏ tùy chọn tự động in trùng lặp tại màn Nhận ảnh & In; đồng bộ bật/tắt in, tự động in, nút in và giới hạn số bản in nhất quán theo printPolicy trong Thiết lập in.' },
        { category: 'improved', label: 'Pipeline Làm đẹp AI Alibaba + PFLD 106-lite & Xử lý ảnh in', text: 'Nâng cao độ chính xác nhận diện mốc khuôn mặt, bảo toàn chi tiết khi retouch, tăng tốc render xem trước và xuất file in chuẩn 300 DPI.' },
        { category: 'new', label: 'Tích hợp Self-Booth, Web Remote & Hàng đợi in đám mây', text: 'Hỗ trợ quét mã vé, điều khiển chụp từ xa, thanh toán VietQR và đồng bộ trạng thái Kiosk ổn định.' },
        { category: 'improved', label: 'Cập nhật bộ cài đặt Windows v1.0.80 & Cloudflare OTA', text: 'Phát hành bộ cài PicaPhotobox-Setup-v1.0.80.exe (955.5 MB) đồng bộ trực tiếp qua GitHub Releases và Cloudflare R2/D1.' }
      ]
    },
    {
      version: 'v1.0.69',
      releaseDate: '12/11/2026',
      isLatest: false,
      tagText: 'Bản trước',
      summary: 'Nâng cấp công nghệ AI Face Beauty & Làm đẹp Tự nhiên thế hệ mới: Xử lý chính xác theo vùng khuôn mặt (Face ROI), bảo toàn độ sắc nét đường viền mắt - mũi - môi, tối ưu CIE-Lab skin roll-off và bổ sung bộ 3D LUT Studio/Instagram; đồng thời khóa kéo trượt màn hình cảm ứng, cải tiến điều phối máy ảnh Sony/Nikon/Fujifilm và quy trình thanh toán VietQR.',
      downloadSize: '1267.7 MB',
      changes: [
        { category: 'improved', label: 'Bảo toàn viền mắt, mũi, môi & cấu trúc 3D khi làm đẹp AI/Tự nhiên', text: 'Tối ưu xử lý đúng vùng khuôn mặt (ROI), nâng ngưỡng bảo vệ chi tiết tần số cao và khôi phục viền mắt - mũi - môi giúp gương mặt sắc nét, có chiều sâu mà vẫn giữ độ mịn tự nhiên.' },
        { category: 'new', label: 'Bổ sung cài đặt làm đẹp chuyên sâu & 3D LUT Studio', text: 'Thêm tinh chỉnh thon mũi, khử quầng thâm mắt, glass skin, tối ưu CIE-Lab highlight roll-off và mở rộng bộ lọc màu 3D LUT chân dung Instagram / Studio.' },
        { category: 'improved', label: 'Khóa kéo trượt màn hình cảm ứng & Giao diện Kiosk', text: 'Chống rung lắc màn hình cảm ứng khi thao tác nhanh trên Booth, ổn định nút bấm thanh công cụ làm đẹp trong ScrollViewer.' },
        { category: 'improved', label: 'Tối ưu Driver Máy Ảnh Nikon / Sony / Fujifilm & VietQR', text: 'Cập nhật native camera host SDK mới nhất cho Nikon & Sony, nâng cấp quy trình thanh toán VietQR và đồng bộ bộ cài đặt Windows v1.0.69 + Cloudflare OTA.' }
      ]
    },
    {
      version: 'v1.0.60',
      releaseDate: '06/11/2026',
      isLatest: false,
      tagText: 'Bản trước',
      summary: 'Tối ưu hóa toàn diện luồng sự kiện: Mặc định bật màn hình Xem lại & Chỉnh sửa (Review & Edit) cho phép kiểm tra khung ảnh, chụp lại (Retake) và tinh chỉnh trước khi in; nâng cấp hệ thống thư viện QR Cloud sang domain mới https://pica.photobooth.event-vn.com; tối ưu hóa xuất video hậu trường BTS 30 FPS sắc nét và hệ thống tự động cập nhật OTA 1 chạm qua Cloudflare.',
      downloadSize: '846.2 MB',
      changes: [
        { category: 'new', label: 'Bật màn hình Xem lại & Chỉnh sửa mặc định ở Luồng Sự Kiện', text: 'Cho phép khách chụp và kỹ thuật viên xem lại ngay khung ảnh hoàn chỉnh sau khi chụp, hỗ trợ chụp lại các ô chưa ưng ý (tối đa 2 lần/ô), chỉnh lật gương hoặc áp dụng màu sắc/làm đẹp nhanh chóng trước khi chuyển sang bước in.' },
        { category: 'improved', label: 'Cập nhật hệ thống Thư viện QR Cloud chuẩn hóa', text: 'Chuyển đổi toàn bộ liên kết chia sẻ ảnh và quét mã QR sang domain tốc độ cao pica.photobooth.event-vn.com, tải ảnh về điện thoại tức thì, không bị trễ mạng.' },
        { category: 'improved', label: 'Tối ưu hóa Pipeline Video BTS chuyển động mượt mà', text: 'Nâng cấp bộ mã hóa video hậu trường chuẩn 30 FPS sắc nét, áp dụng chính xác bộ lọc màu đã chọn và tối ưu thời gian render dưới 5 giây.' },
        { category: 'improved', label: 'Hệ thống Cập nhật Từ xa Cloudflare OTA 1 chạm', text: 'Hỗ trợ Kiosk tự động phát hiện bản cập nhật mới v1.0.60 và nâng cấp siêu tốc qua mạng mà không cần cài đặt lại thủ công.' }
      ]
    },
    {
      version: 'v1.0.17',
      releaseDate: '19/10/2026',
      isLatest: false,
      tagText: 'Bản trước',
      summary: 'Tương thích toàn diện các dòng máy ảnh Fujifilm với bộ sưu tập 21 màu film cổ điển nghệ thuật, chụp tức thì không độ trễ; công nghệ làm đẹp da AI tự nhiên, mịn màng và đều màu từ trán xuống cổ không lộ dấu vết chỉnh sửa; cùng cơ chế tự động gửi ngay bức ảnh đẹp nhất lên Google Drive cho khách quét mã QR nhận ảnh.',
      downloadSize: '846.2 MB',
      changes: [
        { category: 'new', label: 'Hỗ trợ đầy đủ các dòng máy ảnh Fujifilm', text: 'Chỉ cần cắm dây USB là nhận máy ngay, tương thích hầu hết các dòng máy ảnh Fuji phổ biến (X-T, X-H, X-S, GFX). Màn hình xem trước sắc nét, tự động khóa nét chuẩn xác trước khi chụp giúp bắt trọn từng khoảnh khắc tươi tắn của khách mà không bị trễ nhịp.' },
        { category: 'new', label: 'Bộ sưu tập 21 màu ảnh Film nghệ thuật độc quyền từ Fujifilm', text: 'Khách chụp có thể thỏa thích lựa chọn các tone màu film cổ điển nổi tiếng (Classic Chrome, Classic Neg, Reala Ace, Vintage, Đen trắng hoài niệm...) trực tiếp trên màn hình, mang đến chất ảnh nghệ thuật độc đáo như chụp từ máy ảnh film thực thụ.' },
        { category: 'improved', label: 'Làm đẹp da tự nhiên, xóa bỏ hoàn toàn viền ranh giới', text: 'Trí tuệ nhân tạo (AI) nhận diện khuôn mặt và làm mịn da mềm mại, sáng hồng tự nhiên và đều màu từ mặt xuống cổ. Công nghệ hòa trộn viền mới giúp ảnh đẹp tinh tế, giữ nguyên nét chân thực mà không hề để lại viền cắt hay cảm giác chỉnh sửa quá đà.' },
        { category: 'improved', label: 'Tự động gửi ảnh đẹp nhất lên Google Drive', text: 'Sau khi khách chọn màu và ghép khung ảnh hoàn tất, phần mềm sẽ tự động lưu và tải bức ảnh hoàn chỉnh đẹp nhất lên Google Drive, giúp khách quét mã QR tải về ngay ảnh chất lượng cao để chia sẻ lên mạng xã hội.' },
        { category: 'improved', label: 'Vận hành êm ái, bảo vệ máy ảnh suốt cả ngày', text: 'Màn hình ngắm sẽ tự động chuyển sang chế độ nghỉ khi không có khách đứng trước quầy chụp, giúp máy ảnh và máy tính luôn mát mẻ, tiết kiệm điện năng và vận hành bền bỉ, mượt mà trong suốt sự kiện dài.' }
      ]
    },
    {
      version: 'v1.0.16',
      releaseDate: '16/10/2026',
      isLatest: false,
      tagText: 'Bản trước',
      summary: 'Nâng cấp trải nghiệm vận hành sự kiện thông minh: Tự động kích hoạt sự kiện và tạo thư mục Drive xem ảnh tức thì, tăng cường bảo mật Kiosk bằng mã PIN quản trị với phím tắt tiện lợi, sửa lỗi hiển thị chữ và lớp ảnh trong Thiết kế Khung, đồng thời tối ưu hóa tốc độ xử lý ảnh giúp máy Kiosk luôn mát mẻ và vận hành êm ái.',
      downloadSize: '845.6 MB',
      changes: [
        { category: 'new', label: 'Tự động kích hoạt sự kiện khi chuyển đổi (Smart Event Switch)', text: 'Chỉ cần chọn sự kiện trong danh sách Thư viện Cloud, phần mềm sẽ tự động kích hoạt ngay lập tức mà không cần thêm thao tác xác nhận rườm rà. Thư mục lưu ảnh và mã QR của sự kiện mới cũng được tự động khởi tạo sẵn sàng cho khách chụp quét ảnh.' },
        { category: 'improved', label: 'Bảo mật Cài đặt Kiosk bằng Mã PIN chuyên nghiệp', text: 'Toàn bộ mục Cài đặt được khóa chặt chẽ khi bật tính năng mã PIN quản trị. Phím Esc trên bàn phím máy Kiosk nay sẽ mở ngay hộp thoại nhập mã PIN để vào cài đặt nhanh chóng, tránh việc vô tình tắt phần mềm.' },
        { category: 'fixed', label: 'Sửa lỗi thêm văn bản và lớp hiển thị trong Thiết kế Khung (Frame Designer)', text: 'Khắc phục hoàn toàn lỗi khi thêm chữ trên khung ảnh: văn bản hiển thị tức thì, thao tác mượt mà không bị văng khỏi trang chỉnh sửa, các lớp khung và ô ảnh được sắp xếp chính xác.' },
        { category: 'improved', label: 'Tối ưu hóa hiệu năng xử lý ảnh chụp độ phân giải cao', text: 'Cải tiến bộ nhớ xử lý khi kết hợp vừa làm đẹp da vừa áp bộ lọc màu, giúp ảnh chụp 24MP xuất ra nhanh chóng và sắc nét, tiết kiệm tài nguyên máy tính và ngăn ngừa hiện tượng nóng máy trên các dòng Mini PC.' },
        { category: 'fixed', label: 'Tự động khóa an toàn khi mở phòng chụp', text: 'Khi bấm bắt đầu phiên chụp hoặc khởi chạy Kiosk, hệ thống tự động xóa phiên xác thực cũ để đảm bảo lần vào cài đặt tiếp theo luôn bắt buộc phải nhập lại mã PIN bảo mật.' }
      ]
    },
    {
      version: 'v1.0.15',
      releaseDate: '14/10/2026',
      isLatest: false,
      tagText: 'Bản trước',
      summary: 'Đột phá tối ưu hóa tốc độ Live View với bộ giải mã libjpeg-turbo SIMD AVX2 thuần túy (<1ms, 0 heap allocation), nâng cấp bộ nướng màu Direct 24-bit Flat Pointer LUT (<0.8ms, triệt tiêu banding), GPU Bicubic Scaling sắc nét, cùng hệ thống Chính sách Làm đẹp Chân dung AI mặc định theo sự kiện (Event Beauty Policy) và 10 thanh trượt tinh chỉnh chuyên sâu.',
      downloadSize: '845.6 MB',
      changes: [
        { category: 'improved', label: 'Giải mã Live View siêu tốc với libjpeg-turbo SIMD AVX2/SSE2', text: 'Chuyển đổi toàn diện sang thư viện libjpeg-turbo chuẩn công nghiệp x86/AVX2/SSE2, giải mã trực tiếp JPEG sang con trỏ BGRA32 chỉ tốn ~1.0ms (nhanh gấp 5 lần WIC của Windows), tiết kiệm 80% tải CPU và 0 byte cấp phát rác trên GC Heap.' },
        { category: 'improved', label: 'Bộ nướng màu thời gian thực Direct 24-bit Pointer LUT', text: 'Prebake bảng tra phẳng 16.7 triệu màu bằng thuật toán nội suy trilinear 3D và duyệt con trỏ không rẽ nhánh (branchless 8-way unroll), nướng màu Live View đạt tốc độ kỷ lục <0.8ms (>1000 FPS), loại bỏ 100% hiện tượng Color Banding và Posterization.' },
        { category: 'improved', label: 'GPU Bicubic Filtering khử răng cưa & nén JPEG', text: 'Nâng cấp chế độ hiển thị Live View trên DirectX sang GPU Bicubic (HighQuality), làm mịn các khối nén JPEG và khử răng cưa viền, cho chất lượng ngắm Live View nét căng mịn màng trên màn hình 2K/4K.' },
        { category: 'new', label: 'Chính sách Làm đẹp Chân dung AI theo sự kiện (Event Beauty Policy)', text: 'Cho phép quản trị viên cấu hình chế độ làm đẹp mặc định cho từng sự kiện (Khách tự do chọn, Khóa cố định Studio hoặc Tắt làm đẹp), tinh chỉnh sẵn 10 thông số cho từng mẫu (Tự Nhiên, Mịn Da, Sáng Hồng, AI Glam) và tự động áp dụng ngay khi chụp xong mà không gây nặng luồng Live View.' },
        { category: 'improved', label: '10 Thanh chỉnh sửa chi tiết Làm đẹp tại Kiosk (Fine Adjustment Sliders)', text: 'Hiển thị đầy đủ 10 công cụ làm đẹp chuyên sâu (Mịn da, Sáng da, Thon mặt, Son môi, Má hồng, Sáng mắt, Chân mày, Tông da, Chi tiết, Nét AI) kèm thanh trượt phần trăm độc lập trên màn hình Xem lại & Chỉnh sửa khi bật quyền cho phép khách tự tinh chỉnh.' },
        { category: 'fixed', label: 'Chuẩn hóa Khung căn ảnh Live View (Crop Guide Reset)', text: 'Tự động làm mới trạng thái khung căn ảnh khi bắt đầu phiên chụp mới chưa chọn khung, khắc phục triệt để hiện tượng lưu giữ khung căn của phiên chụp trước.' }
      ]
    },
    {
      version: 'v1.0.14',
      releaseDate: '12/10/2026',
      isLatest: false,
      tagText: 'Bản trước',
      summary: 'Đột phá tối ưu hóa luồng lấy nét và chớp màn trập (Studio AF Capture Pipeline): Lấy nét 4 bước Native EDSDK êm ái, xóa bỏ hoàn toàn hiện tượng khựng giật Live View, cơ chế cứu hộ AF thông minh (Auto AF Fallback) chống lỗi khóa màn trập 65539, và công nghệ xem lại ảnh GPU tức thì không độ trễ.',
      downloadSize: '844.7 MB',
      changes: [
        { category: 'improved', label: 'Chuẩn hóa luồng lấy nét 4 bước chuyên nghiệp (Studio AF Pipeline)', text: 'Thực hiện lấy nét chủ động trước khi chớp màn trập 1 giây với 4 bước chuẩn xác (Press Halfway -> Lắng nghe tín hiệu khóa nét -> Release Halfway -> Chớp màn trập Full Press), giúp ảnh nét căng từng sợi tóc mà không làm giật khựng Live View.' },
        { category: 'fixed', label: 'Cơ chế cứu hộ lấy nét thông minh (AF Fallback EDS_ERR_DEVICE_BUSY 65539)', text: 'Tự động bắt lỗi và fallback an toàn khi máy ảnh gặp môi trường ánh sáng phức tạp hoặc đối tượng di chuyển bất ngờ, ngăn chặn triệt để lỗi treo cứng màn trập 65539 của Canon EDSDK.' },
        { category: 'improved', label: 'Tách biệt luồng Live View 60 FPS và màn trập', text: 'Tách biệt hoàn toàn luồng truyền hình ảnh ngắm Live View và luồng điều khiển lấy nét màn trập, đảm bảo khung hình khách hàng ngắm trên màn hình luôn mượt mà trong suốt quá trình đếm ngược.' },
        { category: 'new', label: 'Công nghệ xem lại ảnh GPU tức thì (Zero-latency Quick Review)', text: 'Tự động nạp trước và hiển thị tức thì ảnh vừa chụp thông qua bộ giải mã phần cứng GPU trong khi background worker âm thầm đồng bộ và lưu trữ file RAW/JPEG gốc.' },
        { category: 'improved', label: 'Thanh thời gian chờ chuyển màn hình chia sẻ (Auto-Transition Timer)', text: 'Cải tiến thanh trượt đếm ngược thông minh tại màn hình xem lại và chia sẻ, khóa chuyển màn hình trong 3 giây đầu để khách hàng ngắm trọn vẹn ảnh thành phẩm trước khi cho phép chuyển về màn hình chính.' }
      ]
    },
    {
      version: 'v1.0.13',
      releaseDate: '11/10/2026',
      isLatest: false,
      tagText: 'Bản trước',
      summary: 'Tối ưu luồng hiển thị Live View mượt mà tự nhiên khử nhiễu khối JPEG, nâng cấp đồng bộ điều khiển từ xa Web Remote 2 chiều cho màn xem lại & chia sẻ, hoàn thiện bộ đếm ngược Native dslrBooth (0ms latency) và công cụ thiết kế khung ảnh thông minh 50MB.',
      downloadSize: '844.3 MB',
      changes: [
        { category: 'improved', label: 'Tối ưu Live View mượt mà & Khử nhiễu khối JPEG (Bilinear GPU)', text: 'Chuyển đổi thuật toán nội suy GPU sang Bilinear Filtering trên toàn hệ thống Native Underlay, triệt tiêu viền khối nén JPEG và làm dịu hạt nhiễu cảm biến, mang lại hình ảnh xem trước trong trẻo và êm mắt.' },
        { category: 'new', label: 'Đồng bộ điều khiển từ xa 2 chiều (Web Remote Control)', text: 'Hỗ trợ điều khiển đầy đủ từ xa trên điện thoại: Bấm chụp, chọn chụp lại từng slot ảnh, lật ảnh, duyệt in và kết thúc phiên ngay trên màn hình Xem lại & Chia sẻ mà không cần chạm Kiosk.' },
        { category: 'improved', label: 'Nâng cấp thiết kế khung ảnh (Frame Creator & Designer)', text: 'Nâng giới hạn dung lượng tải ảnh khung lên 50MB, tự động nhận diện và xếp các ô chụp nằm sau lớp ảnh khung, hỗ trợ click chọn xuyên qua vùng trong suốt, sửa lỗi lưu chuẩn DPI chế độ thủ công và thêm nút [+ Tạo mới] thuận tiện.' },
        { category: 'new', label: 'Bộ đếm ngược Native dslrBooth (0ms Latency)', text: 'Chuyển đổi hoàn toàn cơ chế đếm ngược chụp ảnh sang Native WPF render trực tiếp trên GPU, thiết kế huy hiệu tròn đen mờ tối giản chuẩn dslrBooth, số trắng tinh khôi nảy số nhẹ không giật lag.' },
        { category: 'improved', label: 'Khung căn ảnh Live View siêu nét & trong trẻo', text: 'Loại bỏ hoàn toàn hiệu ứng bóng mờ đen (blur shadow) ở 4 góc và viền thừa, viền trắng thanh lịch sắc sảo giúp khách hàng dễ dàng căn chỉnh góc chụp chuẩn xác.' },
        { category: 'improved', label: 'Tối ưu nút bấm Thao tác Camera (LẬT ẢNH)', text: 'Rút gọn nhãn nút bấm thành [LẬT ẢNH] trực quan, hiển thị trạng thái kích hoạt nổi bật giúp khách hàng và nhân viên vận hành dễ dàng thao tác.' },
        { category: 'improved', label: 'Autofocus chủ động & Đồng bộ màn trập', text: 'Kích hoạt lấy nét trước 1 giây cuối của đếm ngược, đảm bảo bắt trọn khoảnh khắc sắc nét tuyệt đối ngay khi màn trập chớp.' }
      ]
    },
    {
      version: 'v1.0.12',
      releaseDate: '07/10/2026',
      isLatest: false,
      tagText: 'Bản trước',
      summary: 'Đột phá thuật toán AI Face Retouch tự nhiên thế hệ mới: Màu môi đỏ thuần quyến rũ (True Red Lip tint), má hồng ửng tròn tự nhiên hai bên gò má, bảo vệ khối sống mũi 3D và loại bỏ hoàn toàn biến dạng nhọn cằm, tinh chỉnh độ mịn thanh thoát không bị ảo.',
      downloadSize: '835.4 MB',
      changes: [
        { category: 'improved', label: 'Màu môi đỏ thuần tự nhiên (True Red Lip Tint)', text: 'Cân bằng lại sắc tố màu môi đỏ tươi quyến rũ, loại bỏ ánh hồng sen bệt và lem viền, độ mọng nước tự nhiên chuẩn tông son cao cấp.' },
        { category: 'new', label: 'Má hồng ửng tròn tự nhiên (Natural Cheek Blush)', text: 'Thuật toán khuếch tán má hồng tập trung chuẩn xác tại tâm hai gò má, loại bỏ hiện tượng hồng lan cả mặt, tạo vẻ đẹp rạng rỡ tươi tắn.' },
        { category: 'improved', label: 'Bảo vệ khối sống mũi 3D & Chống bẹp khuôn mặt', text: 'Giảm mức độ làm mịn và bù sáng vùng sống mũi để giữ trọn vẹn khối bóng 3D, sống mũi thanh cao sắc nét tự nhiên không bị mờ nhạt.' },
        { category: 'improved', label: 'Loại bỏ biến dạng chóp cằm & Tinh chỉnh độ mịn da', text: 'Triệt tiêu hoàn toàn hiệu ứng kéo nhọn cằm V-line tam giác; điều chỉnh độ mịn da vừa vặn, giữ trọn vẹn lỗ chân lông và vân da thật không bị giả ảo.' },
        { category: 'improved', label: 'Tối ưu hoá các Mẫu AI Beauty Presets', text: 'Cân bằng hoàn hảo các preset Tự Nhiên, Mịn Da, Sáng Hồng, Studio Glam giữa màn hình chụp Live View, chỉnh sửa nhanh và luồng in ấn.' }
      ]
    },
    {
      version: 'v1.0.11',
      releaseDate: '05/10/2026',
      isLatest: false,
      tagText: 'Bản trước',
      summary: 'Tối ưu hoá vượt bậc Live View và Frame Pipeline cho trải nghiệm ngắm chụp mượt mà không độ trễ, bổ sung bộ màu chân dung & da chuẩn Studio Hàn Quốc (Korean Clean Pink, Baby Pink Glow, Nàng Thơ, Porcelain Ivory, Retro Bronze Y2K) dưới định dạng 3D LUT Cube và XML Presets.',
      downloadSize: '835.0 MB',
      changes: [
        { category: 'improved', label: 'Tối ưu Live View Pipeline & Zero-Allocation Buffer', text: 'Cải tiến bộ giải mã khung hình Live View với cơ chế tái sử dụng buffer bộ nhớ đệm, loại bỏ cấp phát GC thừa, tối ưu hóa đa luồng giúp Live View 60 FPS cực kỳ mượt mà, phản hồi tức thì.' },
        { category: 'new', label: 'Bổ sung Preset Màu & 3D LUT Chân Dung Đỉnh Cao', text: 'Tích hợp sẵn các tone màu chân dung thời thượng: Korean Clean Pink (hồng trong veo Hàn Quốc), Skin Baby Pink Glow (trắng hồng mọng nước), Nàng Thơ Trắng Hồng Baby, Porcelain Ivory (trắng sứ sang trọng) và Retro Bronze Y2K.' },
        { category: 'new', label: 'GradeController & Preview Màu Thời Gian Thực', text: 'Hệ thống GradeStore & GradeBaker kết hợp bộ tạo mẫu thumbnail trực quan, cho phép khách hàng xem trước hiệu ứng màu sắc ngay trên màn hình Live View và trước khi in.' },
        { category: 'improved', label: 'Đồng bộ Giao diện Chụp & Điều khiển từ xa', text: 'Tối ưu giao diện SelfBooth Shoot & Select Page, nâng cấp Remote Bridge Hooks và hệ thống điều khiển camera chuyên nghiệp ổn định cao.' }
      ]
    },
    {
      version: 'v1.0.10',
      releaseDate: '30/09/2026',
      isLatest: false,
      tagText: 'Bản trước',
      summary: 'Nâng cấp toàn diện bộ lọc màu chân dung & da mặt, tối ưu hoá luồng chụp Self Photo Booth chuyên nghiệp với mã phiên chụp, gói chụp linh hoạt, quét QR nhận ảnh và bảo vệ tối ưu trải nghiệm khách hàng.',
      downloadSize: '830.0 MB',
      changes: [
        { category: 'improved', label: 'Tối ưu hóa Pipeline Màu Chân Dung (Skin Tone & Lips)', text: 'Cải tiến thuật toán Hermite roll-off bảo toàn chi tiết vùng sáng, giữ trọn sắc tố da hồng hào tự nhiên và màu môi sắc nét, không bị bết màu hay cháy sáng.' },
        { category: 'new', label: 'Quy trình Self Photo Booth Chuyên Nghiệp', text: 'Tích hợp chọn gói chụp theo thời gian/số lượng ảnh, hiển thị mã phiên chụp (Session Code), đếm ngược linh hoạt, tạm dừng và hộp thoại xác nhận khi kết thúc sớm.' },
        { category: 'new', label: 'Thanh toán & Vé QR Nhận Ảnh Tức Thì', text: 'Hỗ trợ cơ chế khóa phiên chụp trước thanh toán (Pay Before Capture), tự động xuất mã QR vé số để khách quét xem trước và chọn ảnh tiện lợi ngay trên điện thoại.' },
        { category: 'improved', label: 'Live View Gương & Xem Lại Ảnh Nhanh (Quick Review)', text: 'Hỗ trợ lật gương Live View thời gian thực, xem lại nhanh ảnh vừa chụp trực quan và giao diện toàn màn hình mượt mà không độ trễ.' }
      ]
    },
    {
      version: 'v1.0.9',
      releaseDate: '25/09/2026',
      isLatest: false,
      tagText: 'Bản trước',
      summary: 'Đột phá AI Retouch & Làm đẹp thông minh: Làm trắng răng tự nhiên khi cười, triệt tiêu vết thâm mụn giữ trọn vân da thật, khử quầng thâm mắt & rãnh lệ, và chuẩn hoá bóp cằm V-line tự nhiên chống biến dạng khuôn mặt.',
      downloadSize: '829.8 MB',
      changes: [
        { category: 'new', label: 'Làm trắng sáng răng tự nhiên (Teeth Whitening)', text: 'Nhận diện chuẩn xác dải răng trong khoang miệng khi cười, khử sắc tố vàng ố và tăng độ sáng trong suốt; tích hợp bộ lọc bảo vệ viền môi chống lem son tuyệt đối.' },
        { category: 'new', label: 'Triệt tiêu thâm mụn & đốm nâu (Blemish Suppression)', text: 'Tự động bóc tách và bù sáng vi mô cho các hố thâm mụn, vết thâm đỏ hoặc tàn nhang; bảo tồn 100% kết cấu lỗ chân lông và vi vân da thật (Pore-preserving).' },
        { category: 'new', label: 'Khử quầng thâm mắt & Rãnh lệ (Dark Circles Concealing)', text: 'Trích xuất dải mặt nạ mí dưới hình trăng khuyết, bù sáng rãnh lệ và triệt tiêu sắc tố thâm tím xanh; tích hợp mượt mà vào thanh điều khiển Sáng mắt.' },
        { category: 'improved', label: 'Bóp cằm V-line tự nhiên & Chống méo mặt', text: 'Tái thiết kế toàn diện trường lực biến dạng quai hàm: neo gốc biến dạng dưới môi dưới, bảo vệ tuyệt đối khóe miệng, cánh mũi, gò má và mắt; mang lại đường nét thon gọn tự nhiên.' },
        { category: 'improved', label: 'Cân bằng các Mẫu làm đẹp nhanh (Beauty Presets)', text: 'Tối ưu hoá các preset Tự Nhiên, Mịn Da, Sáng Hồng, Studio Glam đồng bộ hoàn hảo giữa màn hình chụp Live View, màn hình chỉnh sửa và luồng xuất ảnh in chất lượng cao.' }
      ]
    },
    {
      version: 'v1.0.8',
      releaseDate: '14/09/2026',
      isLatest: false,
      tagText: 'Bản trước',
      summary: 'Phiên bản nâng cấp toàn diện hệ thống in ảnh: Tinh giản giao diện cấu hình máy in, tích hợp bộ công cụ chuẩn đoán hàng đợi & phục hồi Print Spooler an toàn, và theo dõi cuộn giấy in.',
      downloadSize: '860.6 MB',
      changes: [
        { category: 'new', label: 'Chuẩn đoán & Tự phục hồi Print Spooler', text: 'Tích hợp bộ công cụ xử lý sự cố in một chạm: Xóa hàng đợi in kẹt (Clear Print Queue đa tầng với PowerShell fallback) và tự động khởi động lại Print Spooler khi máy in bị ngắt kết nối đột ngột.' },
        { category: 'improved', label: 'Giao diện Cài đặt Máy in trực quan', text: 'Thiết kế lại khu vực cấu hình máy in gọn gàng, gom các công cụ Windows thành 1 hàng duy nhất (Chọn máy in, Cấu hình Driver, Hàng đợi in) và hỗ trợ In trang thử nghiệm trực tiếp.' },
        { category: 'improved', label: 'Theo dõi Cuộn giấy in', text: 'Chuyển tính năng giám sát cuộn giấy in và số lượng ảnh còn lại vào thẻ Chính sách sự kiện để quản lý tập trung và khoa học.' },
        { category: 'improved', label: 'Độ ổn định & Chống đơ giao diện', text: 'Ngăn chặn hiện tượng treo ứng dụng khi thao tác các tác vụ chuẩn đoán in hoặc khi hệ điều hành phản hồi chậm.' }
      ]
    },
    {
      version: 'v1.0.7',
      releaseDate: '12/09/2026',
      isLatest: false,
      tagText: 'Bản trước',
      summary: 'Phiên bản đóng gói Inno Setup chính thức: Tích hợp đầy đủ Canon & Sony SDK plug & play, nâng cấp làm đẹp Studio Glam AI và tối ưu giải phóng RAM triệt để.',
      downloadSize: '861.0 MB',
      changes: [
        { category: 'new', label: 'Sony Alpha SDK & Driver', text: 'Tích hợp toàn diện Sony CrSDK, SonyCameraHost và tùy chọn cài đặt driver signed libusbK cho máy ảnh Sony ngay trong bộ cài.' },
        { category: 'new', label: 'Canon Plug & Play', text: 'Đóng gói toàn diện bộ điều khiển Canon EDSDK và CanonEdSdkBridge native mới nhất, cắm cáp USB nhận ngay không cần cấu hình phức tạp.' },
        { category: 'new', label: 'Studio Glam AI', text: 'Nâng cấp tính năng làm đẹp da chuyên sâu với thuật toán nhận diện khuôn mặt và phục hồi cấu trúc vân da tự nhiên chuẩn Studio.' },
        { category: 'improved', label: 'Dọn dẹp RAM', text: 'Cơ chế giải phóng RAM triệt để ngay sau mỗi session chụp và tự động dọn sạch bộ nhớ đệm khi máy chuyển về màn hình chờ.' },
        { category: 'improved', label: 'Bộ cài đặt Inno Setup', text: 'Đóng gói trình cài đặt trọn gói 861 MB lưu trữ trên Google Drive CDN tốc độ cao, sửa triệt để lỗi file corrupted khi tải mạng yếu.' }
      ]
    },
    {
      version: 'v1.0.6',
      releaseDate: '09/09/2026',
      isLatest: false,
      tagText: 'Bản trước',
      summary: 'Cải thiện kết nối máy ảnh, Live View và trải nghiệm xử lý ảnh.',
      downloadSize: '550.0 MB',
      changes: [
        { category: 'improved', label: 'Máy ảnh', text: 'Cải thiện khả năng kết nối và chuyển đổi giữa các dòng máy ảnh được hỗ trợ.' },
        { category: 'improved', label: 'Live View', text: 'Cải thiện tốc độ hiển thị và độ ổn định trong quá trình chụp.' },
        { category: 'improved', label: 'Ảnh đầu ra', text: 'Tinh chỉnh màu sắc, làm đẹp và lưu ảnh để trải nghiệm sử dụng tự nhiên hơn.' }
      ]
    }
  ];

  faqs: FaqItem[] = [
    {
      question: 'Phần mềm Pica Photobox tương thích với những dòng máy ảnh nào và có cần cài driver không?',
      answer: 'Pica Photobox hỗ trợ hầu hết các dòng máy ảnh Canon EOS DSLR / Mirrorless, Sony Alpha (CrSDK), Nikon và Fujifilm qua kết nối USB. Toàn bộ SDK điều khiển chính hãng đã được đóng gói sẵn trong Pica Photobox (Plug & Play), bạn chỉ cần cắm cáp USB vào máy tính là phần mềm tự động nhận diện. Tuyệt đối không cài đặt hoặc mở phần mềm Canon EOS Utility để tránh chiếm dụng và xung đột cổng USB.',
      isOpen: true
    },
    {
      question: 'Tính năng Điều khiển từ xa (Web Remote) qua điện thoại hoạt động như thế nào?',
      answer: 'Chỉ cần điện thoại hoặc máy tính bảng kết nối chung mạng Wi-Fi/mạng LAN với máy tính Photobooth, nhân viên sự kiện có thể truy cập giao diện Web Remote (được bảo vệ bằng mã PIN) để bấm chụp, chụp lại, đổi chế độ và duyệt xác nhận chuyển khoản ngân hàng 1 chạm từ xa mà không cần thao tác trực tiếp trên màn hình Kiosk.',
      isOpen: false
    },
    {
      question: 'Chức năng Làm đẹp khuôn mặt (AI Beauty) và Bộ lọc màu có gì đặc biệt?',
      answer: 'Pica Photobox ứng dụng AI nhận diện 468 điểm mốc trên khuôn mặt với thuật toán làm mịn da thông minh giữ nguyên vân da tự nhiên (Pore-preserving - không bị bệt da hay giả tạo), xóa mụn thâm, làm trắng răng và làm sáng mắt. Ngoài ra, phần mềm hỗ trợ hàng chục bộ lọc màu điện ảnh 3D LUT (Tone Hàn Quốc, Vintage, Film...) xem trước trực tiếp trên Live View và tính năng chụp ảnh thẻ (ID Photo) với AI tách nền chuẩn studio.',
      isOpen: false
    },
    {
      question: 'Cấu hình máy tính tối thiểu để vận hành mượt mà là gì?',
      answer: 'Cấu hình tối thiểu đề xuất: Hệ điều hành Windows 10/11 64-bit, CPU Intel Core i5 thế hệ 8 trở lên (hoặc AMD Ryzen 5 tương đương), RAM tối thiểu 8GB (khuyến nghị 16GB), ổ cứng SSD trống tối thiểu 20GB và màn hình độ phân giải Full HD (1920x1080) có cảm ứng.',
      isOpen: false
    },
    {
      question: 'Pica Photobox có hỗ trợ in ảnh 2 dải strip (2x6 inch) không?',
      answer: 'Có! Phần mềm tự động chia và nhân đôi layout cho dải ảnh 2x6 inch hoặc ghép in khổ 4x6 inch (10x15cm). Hệ thống tương thích hoàn hảo với các dòng máy in nhiệt sự kiện cao cấp như DNP DS-RX1HS, DNP DS620, Citizen CY-02, Hiti P525L...',
      isOpen: false
    },
    {
      question: 'Nếu sự kiện mất mạng Internet thì khách có thể chụp và in ảnh được không?',
      answer: 'Hoàn toàn được. Pica Photobox hoạt động độc lập không phụ thuộc vào Internet. Ảnh vẫn được chụp, làm đẹp AI, ghép khung và in tự động bình thường. Tất cả dữ liệu sẽ được lưu trong hàng đợi an toàn và tự động đồng bộ lên Cloud Gallery ngay khi có mạng trở lại.',
      isOpen: false
    }
  ];

  ngOnInit(): void {
    void this.loadPublishedRelease();
  }

  async loadPublishedRelease(): Promise<void> {
    await Promise.all(this.editions.map((edition) => this.loadEditionRelease(edition)));
    const versions = this.editions.map((edition) => edition.version());
    this.currentVersion.set(versions.sort(this.compareVersionLabels).pop() ?? DEFAULT_SOFTWARE_VERSION);
    this.installerAvailable.set(true);
  }

  private async loadEditionRelease(edition: EditionDownload): Promise<void> {
    if (edition.skipApiLookup) return;
    try {
      const response = await firstValueFrom(this.http.get<PublicReleaseResponse>(
        `${environment.softwareReleaseApiUrl}/download/latest/metadata`,
        { params: { product: edition.product } },
      ));
      // A Worker that does not know editions yet ignores ?product= and answers with the
      // legacy combined installer. Only trust an answer that names this edition's product.
      if (!response.ok || response.product !== edition.product || !response.release || !response.installer?.available) {
        throw new Error('No published release for ' + edition.product);
      }

      const rawVer = response.release.version;
      edition.version.set(rawVer.startsWith('v') ? rawVer : `v${rawVer}`);
      edition.releaseDate.set(this.formatDate(response.release.publishedAt));
      if (response.installer.size != null && response.installer.size > 0) {
        edition.fileSize.set(this.formatBytes(response.installer.size));
      }
      const resolvedDownloadUrl = response.installer.directUrl || response.installer.downloadUrl;
      if (resolvedDownloadUrl) {
        edition.downloadUrl.set(resolvedDownloadUrl);
      }
    } catch {
      // Keep the built-in fallback (direct GitHub release link) for this edition.
    }
  }

  private compareVersionLabels(a: string, b: string): number {
    const parse = (value: string) => value.replace(/^v/i, '').split('.').map((part) => parseInt(part, 10) || 0);
    const left = parse(a);
    const right = parse(b);
    for (let i = 0; i < Math.max(left.length, right.length); i++) {
      const diff = (left[i] ?? 0) - (right[i] ?? 0);
      if (diff !== 0) return diff;
    }
    return 0;
  }

  triggerDownload(): void {
    this.downloadToastMessage.set('Đang mở trang tải bản mới nhất ở tab mới...');
    setTimeout(() => {
      this.downloadToastMessage.set(null);
    }, 6000);
  }

  private formatDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat('vi-VN').format(date);
  }

  private formatBytes(bytes: number): string {
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  }

  toggleFaq(index: number) {
    this.faqs[index].isOpen = !this.faqs[index].isOpen;
  }


  scrollToSection(sectionId: string) {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }
}
