import { Flame, ShieldCheck, Sparkles } from 'lucide-react';
import { PolicyModal, type PolicySectionItem } from './PolicyModal';

interface HostPolicyModalProps {
  open: boolean;
  onClose: () => void;
  onAgree: () => void;
}

const HOST_POLICY_SECTIONS: PolicySectionItem[] = [
  {
    id: 'hygiene',
    title: '1. Tiêu chuẩn vệ sinh & Không gian lưu trú',
    icon: Sparkles,
    accent: 'bg-rose-50 text-[#FF385C]',
    items: [
      'Tổng vệ sinh toàn bộ phòng, thay mới ga giường, vỏ gối và khăn tắm trước mỗi lượt khách nhận phòng.',
      'Đảm bảo khu vực bếp, nhà vệ sinh, điều hòa, Wi-Fi và các tiện nghi đã khai báo hoạt động ổn định.',
      'Hình ảnh, sức chứa tối đa và mô tả phòng phải phản ánh đúng hiện trạng thực tế.',
    ],
  },
  {
    id: 'fire-safety',
    title: '2. Quy định an toàn Phòng cháy chữa cháy (PCCC)',
    icon: Flame,
    accent: 'bg-amber-50 text-amber-600',
    items: [
      'Trang bị bình chữa cháy còn hạn sử dụng tại vị trí dễ thấy và kiểm tra định kỳ hệ thống điện, ổ cắm, bình nóng lạnh.',
      'Giữ lối thoát hiểm, cầu thang và ban công luôn thông thoáng, không khóa cứng hoặc chắn vật cản.',
      'Niêm yết sơ đồ thoát nạn cơ bản cùng các số điện thoại khẩn cấp (114 PCCC, 113 Công an, 115 Cấp cứu) trong phòng.',
    ],
  },
  {
    id: 'hosting-rules',
    title: '3. Nội quy đón tiếp & Phê duyệt Chủ nhà (Host)',
    icon: ShieldCheck,
    accent: 'bg-emerald-50 text-emerald-700',
    items: [
      'Thông tin cá nhân, số CCCD/CMND và tài khoản ngân hàng nhận thanh toán phải chính xác và chính chủ.',
      'Tôn trọng quyền riêng tư của khách: tuyệt đối không lắp camera tại phòng ngủ, phòng tắm hoặc không gian sinh hoạt riêng.',
      'Không tự ý hủy đặt phòng đã xác nhận hoặc yêu cầu khách giao dịch ngoài hệ thống làm mất quyền lợi bảo vệ AirCover.',
      'Hồ sơ đăng ký và phòng mới tạo sẽ ở trạng thái Chờ duyệt cho đến khi Admin kiểm tra và phê duyệt.',
    ],
  },
];

/** Modal displaying hygiene, fire safety (PCCC), and hosting rules for host applicants. */
export function HostPolicyModal({ open, onClose, onAgree }: HostPolicyModalProps) {
  return (
    <PolicyModal
      open={open}
      eyebrow="Quy định dành cho Chủ nhà"
      title="Nội quy, Tiêu chuẩn vệ sinh & An toàn PCCC"
      sections={HOST_POLICY_SECTIONS}
      onClose={onClose}
      onAgree={onAgree}
    />
  );
}
