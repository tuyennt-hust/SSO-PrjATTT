import { BookOpen, GraduationCap, MonitorPlay } from 'lucide-react';
import { APP_IDENTITIES } from '../../themes/appIdentities';
import { LoginAction } from '../auth/LoginAction';
import '../../styles/public-entry.css';

import { PortalIllustration } from './PortalIllustration';

// Fictional public notices for the local academic lab.
const portals = {
  'student-portal': {
    icon: GraduationCap, label: 'Sinh viên', title: 'Cổng thông tin sinh viên',
    notices: [
      ['18/12/2026', 'Lịch nghỉ Tết Dương lịch', 'Các lớp nghỉ ngày 01/01. Lịch học trở lại bình thường từ 04/01/2027.'],
      ['16/12/2026', 'Đăng ký học phần học kỳ II', 'Đợt đăng ký mở từ 8 giờ ngày 05/01 đến 17 giờ ngày 09/01/2027.'],
      ['14/12/2026', 'Kỳ thi cuối học kỳ I', 'Kỳ thi diễn ra từ 11 đến 23/01/2027. Sinh viên mang theo thẻ khi dự thi.'],
    ],
  },
  elearning: {
    icon: MonitorPlay, label: 'Học trực tuyến', title: 'Hệ thống học tập trực tuyến',
    notices: [
      ['19/12/2026', 'Học liệu ôn tập cuối kỳ', 'Từ 21/12, giảng viên cập nhật đề cương ôn tập trong mục Tài liệu học tập.'],
      ['17/12/2026', 'Tập huấn sử dụng lớp học trực tuyến', 'Buổi hướng dẫn học và nộp bài diễn ra lúc 14 giờ ngày 23/12 tại phòng máy 2.'],
      ['15/12/2026', 'Bảo trì hệ thống học tập', 'Hệ thống tạm ngừng từ 22 giờ đến 23 giờ ngày 26/12. Vui lòng lưu bài trước thời gian này.'],
    ],
  },
  'digital-library': {
    icon: BookOpen, label: 'Thư viện số', title: 'Thư viện số',
    notices: [
      ['18/12/2026', 'Bổ sung bộ sưu tập tài liệu số', 'Giáo trình về khoa học dữ liệu và kỹ thuật môi trường đã có trong danh mục.'],
      ['16/12/2026', 'Giờ mở cửa mùa thi', 'Từ 21/12/2026 đến 23/01/2027, phòng đọc mở cửa 7 giờ 30 đến 21 giờ, thứ Hai đến thứ Bảy.'],
      ['14/12/2026', 'Chuyên đề tìm kiếm tài liệu nghiên cứu', 'Tham dự tại phòng đọc tầng 2 lúc 9 giờ ngày 24/12 để thực hành tra cứu và trích dẫn.'],
    ],
  },
};

type PortalId = keyof typeof portals;
const ids = Object.keys(portals) as PortalId[];

interface PublicEntryProps {
  appId: PortalId;
  pending: boolean;
  onLogin: () => void;
}

export function PublicEntry({ appId, pending, onLogin }: PublicEntryProps) {
  const { title, notices } = portals[appId];

  return (
    <div className="public-entry">
      <nav aria-label="Dịch vụ trực tuyến">
        {ids.map(id => {
          const { icon: Symbol, label } = portals[id];
          const content = <><Symbol size={18} aria-hidden="true" />{label}</>;
          return id === appId
            ? <span key={id} aria-current="page">{content}</span>
            : <a key={id} href={APP_IDENTITIES[id].origin}>{content}</a>;
        })}
      </nav>
      <main>
        <header>
          <div>
            <h1>{title}</h1>
            <LoginAction size="lg" label="Đăng nhập" loading={pending} onLogin={onLogin} />
            <span role="status" className="hust-sr-only">{pending && 'Đang kiểm tra phiên đăng nhập…'}</span>
          </div>
          <PortalIllustration portal={appId} />
        </header>
        <section aria-labelledby="notices">
          <h2 id="notices">Thông báo</h2>
          {notices.map(([date, subject, body]) => (
            <article key={subject}>
              <time dateTime={date.split('/').reverse().join('-')}>{date}</time>
              <div><h3>{subject}</h3><p>{body}</p></div>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}
