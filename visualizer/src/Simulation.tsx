import { useState } from 'react';
import { ArrowLeft, ArrowRight, FlaskConical, RotateCcw } from 'lucide-react';
import { APPS, type AppId } from './observations';

type Step = { via: string; title: string; body: string; active: AppId[]; idp: boolean };
type Scenario = { id: string; name: string; steps: Step[] };
const all = APPS.map(({ id }) => id);

const scenarios: Scenario[] = [
  {
    id: 'code', name: 'Code + PKCE', steps: [
      { via: 'Trình duyệt → Student BFF', title: 'Bắt đầu đăng nhập', body: 'BFF mở giao dịch một lần, lưu state, nonce và verifier. Trình duyệt được chuyển tới Keycloak với challenge S256.', active: [], idp: false },
      { via: 'Trình duyệt ↔ Keycloak', title: 'Xác thực tại Keycloak', body: 'Keycloak xác thực tài khoản theo chính sách IdP và chuyển trình duyệt về callback đã đăng ký với authorization code.', active: [], idp: true },
      { via: 'Student BFF ↔ Keycloak', title: 'Đổi code ở phía máy chủ', body: 'BFF kiểm tra state rồi gửi code và verifier tới token endpoint. Keycloak kiểm tra PKCE trước khi trả token.', active: [], idp: true },
      { via: 'Student BFF → Trình duyệt', title: 'Tạo phiên RP', body: 'BFF xác minh token và nonce, giữ token ở máy chủ. Trình duyệt nhận cookie phiên của Student Portal.', active: ['student-portal'], idp: true },
    ],
  },
  {
    id: 'sso', name: 'SSO', steps: [
      { via: 'Trình duyệt ↔ Student Portal', title: 'Một phiên RP và một phiên IdP', body: 'Student Portal đã đăng nhập. E-Learning và Digital Library chưa có phiên riêng.', active: ['student-portal'], idp: true },
      { via: 'E-Learning → Keycloak', title: 'Tái sử dụng phiên IdP', body: 'Nếu chính sách client cho phép, Keycloak dùng phiên hiện có để cấp code cho E-Learning mà không hỏi lại thông tin đăng nhập.', active: ['student-portal', 'elearning'], idp: true },
      { via: 'Digital Library → Keycloak', title: 'Mỗi RP giữ phiên độc lập', body: 'Digital Library thực hiện lượt OIDC riêng. Mỗi RP tự đổi code và tạo cookie chỉ dành cho origin của mình.', active: all, idp: true },
    ],
  },
  {
    id: 'local', name: 'Local logout', steps: [
      { via: 'Trình duyệt ↔ Ba RP', title: 'Ba phiên song song', body: 'Cả ba RP đã có phiên và Keycloak đang giữ phiên IdP trong kịch bản này.', active: all, idp: true },
      { via: 'Trình duyệt → E-Learning', title: 'Đăng xuất tại E-Learning', body: 'E-Learning kiểm tra yêu cầu logout rồi xóa phiên của mình. Hai RP còn lại và phiên IdP tiếp tục hoạt động.', active: ['student-portal', 'digital-library'], idp: true },
      { via: 'E-Learning ↔ Keycloak', title: 'Đăng nhập lại qua SSO', body: 'Nếu Keycloak còn cho phép tái sử dụng phiên, E-Learning có thể tạo phiên RP mới qua luồng OIDC.', active: all, idp: true },
    ],
  },
  {
    id: 'slo', name: 'Single Logout', steps: [
      { via: 'Trình duyệt ↔ Ba RP', title: 'Ba RP đang có phiên', body: 'Các phiên RP được liên kết với cùng phiên SSO tại Keycloak trong kịch bản này.', active: all, idp: true },
      { via: 'E-Learning → Keycloak', title: 'Kết thúc phiên tại IdP', body: 'E-Learning kết thúc phiên của mình và đưa trình duyệt đến Keycloak để kết thúc phiên SSO.', active: ['student-portal', 'digital-library'], idp: false },
      { via: 'Keycloak → Các BFF', title: 'Back-Channel Logout', body: 'Hai BFF còn lại xác minh thông báo logout và xóa phiên liên quan. Đây là kết quả khi callback đến và được chấp nhận.', active: [], idp: false },
    ],
  },
];

export function Simulation() {
  const [selection, setSelection] = useState({ scenario: scenarios[0], step: 0 });
  const { scenario, step } = selection;
  const current = scenario.steps[step];
  const finished = step === scenario.steps.length - 1;

  function goTo(next: number) {
    setSelection({ scenario, step: next });
  }

  return (
    <section id="simulation" className="simulation panel" aria-labelledby="simulation-title">
      <div className="simulation-heading">
        <h2 id="simulation-title">Mô phỏng luồng</h2>
        <span className="simulation-tag"><FlaskConical aria-hidden="true" /> Dữ liệu mô phỏng</span>
      </div>
      <div className="scenario-group" role="group" aria-label="Chọn kịch bản mô phỏng">
        {scenarios.map((item) => (
          <button
            type="button" key={item.id} aria-pressed={scenario.id === item.id}
            onClick={() => setSelection({ scenario: item, step: 0 })}
          >
            {item.name}
          </button>
        ))}
      </div>
      <div className="step-content" aria-live="polite" aria-atomic="true">
        <div className="step-meta"><span>{current.via}</span><span>Bước {step + 1}/{scenario.steps.length}</span></div>
        <h3>{current.title}</h3>
        <p>{current.body}</p>
        <dl className="sim-sessions">
          {[...APPS.map(({ id, name }) => [name, current.active.includes(id)] as const), ['Keycloak', current.idp] as const]
            .map(([name, enabled]) => (
              <div key={name}><dt>{name}</dt><dd className={enabled ? 'has-session' : undefined}>{enabled ? 'Có phiên' : 'Không có phiên'}</dd></div>
            ))}
        </dl>
      </div>
      <div className="step-controls">
        <button className="button" type="button" disabled={step === 0} onClick={() => goTo(step - 1)}>
          <ArrowLeft aria-hidden="true" /> Trước
        </button>
        <button className="button button-primary" type="button" onClick={() => goTo(finished ? 0 : step + 1)}>
          {finished ? <><RotateCcw aria-hidden="true" /> Chạy lại</> : <>Tiếp theo <ArrowRight aria-hidden="true" /></>}
        </button>
      </div>
    </section>
  );
}
