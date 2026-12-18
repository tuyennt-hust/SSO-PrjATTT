import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight, ArrowUpRight, BookOpen, CheckCircle2, Clock3, GraduationCap, HelpCircle, History,
  KeyRound, LibraryBig, ListChecks, MinusCircle, Radar, RefreshCw,
} from 'lucide-react';
import { Architecture } from './Architecture';
import { Simulation } from './Simulation';
import { APPS, HISTORY_LIMIT, initialObservations, recordObservations, type Observation, type SessionState } from './observations';
import { startPolling } from './polling';

const rpIcons = { 'student-portal': GraduationCap, elearning: BookOpen, 'digital-library': LibraryBig };
const stateLabels: Record<SessionState, string> = {
  active: 'Đang có phiên',
  inactive: 'Chưa đăng nhập',
  unknown: 'Không xác định',
};
const stateIcons = { active: CheckCircle2, inactive: MinusCircle, unknown: HelpCircle };
const expiryLabels = { current: 'Còn hạn', expired: 'Hết hạn', unknown: 'Không xác định' };
const dateFormat = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  hour: '2-digit', minute: '2-digit', second: '2-digit', day: '2-digit', month: '2-digit', hourCycle: 'h23',
});

function Timestamp({ value }: { value: string | null }) {
  return value ? <time dateTime={value}>{dateFormat.format(new Date(value))}</time> : '—';
}

function Status({ state }: { state: SessionState }) {
  const Icon = stateIcons[state];
  return <span className={`status status--${state}`}><Icon aria-hidden="true" />{stateLabels[state]}</span>;
}

function RpCard({ app, observation }: { app: typeof APPS[number]; observation: Observation }) {
  const Icon = rpIcons[app.id];
  const { token, observedAt, attemptedAt, state } = observation;
  return (
    <article className="rp-card panel" aria-labelledby={`${app.id}-title`} data-rp={app.id} data-state={state}>
      <div className="rp-heading">
        <span className="rp-icon"><Icon aria-hidden="true" /></span>
        <h3 id={`${app.id}-title`}>{app.name}</h3>
        <a className="app-link" href={app.origin} target="_blank" rel="noopener noreferrer"
           aria-label={`Mở ${app.name} (tab mới)`}><ArrowUpRight aria-hidden="true" /></a>
      </div>
      <div className="rp-state"><Status state={state} /></div>
      <div className="rp-details">
        {token ? (
          <dl className="metadata">
            <div><dt>Loại token</dt><dd>{token.kind}</dd></div>
            <div><dt>Trạng thái hạn</dt><dd>{expiryLabels[token.expiryState]}</dd></div>
            <div><dt>Hết hạn lúc</dt><dd><Timestamp value={token.expiresAt} /></dd></div>
            <div><dt>Xác minh</dt><dd>{token.verification === 'valid' ? 'Hợp lệ khi nhận' : 'Không xác định'}</dd></div>
            <div><dt>Xác minh lúc</dt><dd><Timestamp value={token.verifiedAt} /></dd></div>
          </dl>
        ) : (
          <p>{state === 'inactive' ? 'Metadata xuất hiện khi RP có phiên.' :
            attemptedAt ? 'Chưa nhận được phản hồi trạng thái hợp lệ.' : 'Đang chờ lần quan sát đầu tiên.'}</p>
        )}
      </div>
      <div className="rp-time">
        <Clock3 aria-hidden="true" />
        <span>{observedAt ? 'Quan sát' : 'Thử đọc'} <Timestamp value={observedAt ?? attemptedAt} /></span>
      </div>
    </article>
  );
}

export function App() {
  const [snapshot, setSnapshot] = useState(initialObservations);
  const [loading, setLoading] = useState(false);
  const poller = useRef<ReturnType<typeof startPolling> | null>(null);
  useEffect(() => {
    const running = startPolling((batch) => setSnapshot((previous) => recordObservations(previous, batch)), setLoading);
    poller.current = running;
    return () => {
      running.stop();
      poller.current = null;
    };
  }, []);

  const lastAttempt = Object.values(snapshot.byApp).reduce<string | null>(
    (last, next) => next.attemptedAt && (!last || next.attemptedAt > last) ? next.attemptedAt : last, null,
  );

  return (
    <>
      <a className="skip-link" href="#main">Chuyển tới nội dung chính</a>
      <header className="topbar">
        <div className="shell topbar-inner">
          <a className="site-brand" href="#main"><Radar aria-hidden="true" /> HUST SSO Lab</a>
          <nav aria-label="Điều hướng Visualizer">
            <a href="#live">Phiên ứng dụng</a>
            <a href="#architecture">Kiến trúc</a>
            <a href="#simulation">Mô phỏng</a>
            <a href="#history">Lịch sử</a>
          </nav>
        </div>
      </header>

      <main id="main" className="shell">
        <div className="intro">
          <div>
            <h1>Đài quan sát SSO</h1>
            <p>Theo dõi phiên tại ba ứng dụng và khám phá luồng xác thực tập trung.</p>
          </div>
          <div className="sample-time">
            <span>Lần đọc gần nhất · GMT+7</span>
            <Timestamp value={lastAttempt} />
          </div>
        </div>

        <section id="live" aria-labelledby="live-title">
          <div className="section-heading live-heading">
            <div>
              <h2 id="live-title">Phiên ứng dụng</h2>
              <p>Quan sát trực tiếp từ RP trong trình duyệt này.</p>
            </div>
            <button aria-disabled={loading} className="button refresh-button" type="button" onClick={() => void poller.current?.refresh()}>
              <RefreshCw aria-hidden="true" /> {loading ? 'Đang cập nhật' : 'Cập nhật'}
            </button>
          </div>
          <p className="screen-reader" aria-live="polite">
            {APPS.map(({ id, name }) => `${name}: ${stateLabels[snapshot.byApp[id].state]}`).join('. ')}
          </p>
          <div className="rp-grid">
            {APPS.map((app) => <RpCard key={app.id} app={app} observation={snapshot.byApp[app.id]} />)}
          </div>
        </section>

        <div className="learning-grid">
          <Architecture />
          <Simulation />
        </div>

        <div className="secondary-grid">
          <section id="history" className="panel history-panel" aria-labelledby="history-title">
            <div className="section-heading">
              <div className="heading-with-icon"><History aria-hidden="true" /><h2 id="history-title">Lịch sử quan sát</h2></div>
            </div>
            <p className="section-context">Tối đa {HISTORY_LIMIT} lần chuyển trạng thái, chỉ lưu trong tab hiện tại.</p>
            {snapshot.history.length === 0 ? (
              <p className="empty-history">Chưa ghi nhận thay đổi trạng thái.</p>
            ) : (
              <ol className="history-list">
                {snapshot.history.map((entry) => (
                  <li key={entry.id}>
                    <strong>{APPS.find(({ id }) => id === entry.app)?.name}</strong>
                    <div className="history-change">
                      <Status state={entry.from} /><ArrowRight aria-label="chuyển sang" /><Status state={entry.to} />
                    </div>
                    <Timestamp value={entry.at} />
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className="panel pending-panel" aria-labelledby="idp-title">
            <h2 id="idp-title">Quan sát IdP</h2>
            <div className="pending-row"><KeyRound aria-hidden="true" /><div><h3>Kiểm tra phiên SSO</h3><p>Chờ tích hợp 04B. Trạng thái Keycloak chưa xác định.</p></div></div>
            <div className="pending-row"><ListChecks aria-hidden="true" /><div><h3>Nhật ký xác thực</h3><p>Chờ nguồn sự kiện và quyền đọc (04B).</p></div></div>
          </section>
        </div>
        <footer>Dữ liệu và tài khoản giả lập trong HUST SSO Lab.</footer>
      </main>
    </>
  );
}
