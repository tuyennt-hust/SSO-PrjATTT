import { useEffect, useRef, useState } from 'react';
import { KeyRound, ListChecks } from 'lucide-react';
import { STUDENT_ORIGIN, parseAudit, parseProbeMessage, type AuditEvent, type ProbeObservation } from './idp-data';
import type { Observation } from './observations';

const PROBE_WAIT = 15_000;
const labels = {
  reusable: 'Phiên IdP có thể tái sử dụng',
  login_required: 'IdP yêu cầu đăng nhập',
  unknown: 'Không xác định',
};

const eventLabels = {
  LOGIN: 'Đăng nhập',
  LOGIN_ERROR: 'Đăng nhập lỗi',
  LOGOUT: 'Đăng xuất',
  LOGOUT_ERROR: 'Đăng xuất lỗi',
};

const localTime = (value: string) => new Date(value).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });

function Probe() {
  const active = useRef<{ popup: Window; correlation: string; timeout: number; poll: number } | null>(null);
  const [pending, setPending] = useState(false);
  const [observation, setObservation] = useState<ProbeObservation | null>(null);
  const [failure, setFailure] = useState<{ reason: string; attemptedAt: string } | null>(null);

  function stop() {
    const running = active.current;
    if (!running) return;
    active.current = null;
    window.clearTimeout(running.timeout);
    window.clearInterval(running.poll);
    running.popup.close();
  }

  useEffect(() => {
    function receive(event: MessageEvent) {
      const running = active.current;
      if (!running) return;
      const result = parseProbeMessage(event, running.popup, running.correlation);
      if (!result) return;
      stop();
      setPending(false);
      setObservation(result);
    }
    window.addEventListener('message', receive);
    return () => {
      stop();
      window.removeEventListener('message', receive);
    };
  }, []);

  function start() {
    if (active.current) return;
    const correlation = crypto.randomUUID();
    const attemptedAt = new Date().toISOString();
    const url = new URL('/visualizer/probe/start', STUDENT_ORIGIN);
    url.searchParams.set('correlation', correlation);
    const popup = window.open(url, '_blank', 'popup,width=540,height=560');
    setObservation(null);
    if (!popup) {
      setFailure({ reason: 'Không xác định. Trình duyệt đã chặn cửa sổ.', attemptedAt });
      return;
    }
    setFailure(null);
    setPending(true);
    const timeout = window.setTimeout(() => {
      stop();
      setPending(false);
      setFailure({ reason: 'Không xác định. Hết thời gian chờ IdP.', attemptedAt });
    }, PROBE_WAIT);
    // Allow a just-closed popup's already queued message to reach this window.
    let firstClosed = false;
    const poll = window.setInterval(() => {
      if (!popup.closed) return;
      if (!firstClosed) { firstClosed = true; return; }
      stop();
      setPending(false);
      setFailure({ reason: 'Không xác định. Cửa sổ đã đóng trước khi nhận kết quả.', attemptedAt });
    }, 300);
    active.current = { popup, correlation, timeout, poll };
  }

  return (
    <div className="pending-row">
      <KeyRound aria-hidden="true" />
      <div className="idp-content">
        <h3>Kiểm tra phiên SSO</h3>
        <p>Thử tái sử dụng phiên tại Keycloak ở thời điểm kiểm tra.</p>
        <button className="button" type="button" disabled={pending} onClick={start}>
          {pending ? 'Đang kiểm tra…' : 'Kiểm tra SSO'}
        </button>
        <div aria-live="polite">
          {failure && <p>{failure.reason}{' Lượt thử lúc '}
            <time dateTime={failure.attemptedAt}>{localTime(failure.attemptedAt)}</time>.
          </p>}
          {observation && <p><strong>{labels[observation.result]}</strong>{' · '}
            <time dateTime={observation.observedAt}>{localTime(observation.observedAt)}</time>
          </p>}
        </div>
      </div>
    </div>
  );
}

type AuditView = { status: 'idle' | 'loading' | 'restricted' | 'unavailable' | 'available'; events: AuditEvent[] };

function Audit({ student }: { student: Observation }) {
  const [enabled, setEnabled] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [view, setView] = useState<AuditView>({ status: 'idle', events: [] });
  const active = student.state === 'active';
  useEffect(() => {
    if (!enabled || !active) {
      setView({ status: 'idle', events: [] });
      if (!active) setEnabled(false);
      return;
    }
    const controller = new AbortController();
    let disposed = false;
    setView({ status: 'loading', events: [] });
    function hide() {
      if (!document.hidden) return;
      disposed = true;
      controller.abort();
      setView({ status: 'idle', events: [] });
    }
    document.addEventListener('visibilitychange', hide);
    const limit = window.setTimeout(() => controller.abort(), 4000);
    void (async () => {
      try {
        const response = await fetch(STUDENT_ORIGIN + '/api/visualizer/events', {
          credentials: 'include', cache: 'no-store', redirect: 'error', signal: controller.signal,
        });
        if (disposed) return;
        if (response.status === 401 || response.status === 403) {
          setView({ status: 'restricted', events: [] });
          return;
        }
        const events = response.ok ? parseAudit(await response.json()) : null;
        if (!disposed) setView(events ? { status: 'available', events } : { status: 'unavailable', events: [] });
      } catch {
        if (!disposed) setView({ status: 'unavailable', events: [] });
      } finally {
        window.clearTimeout(limit);
      }
    })();
    return () => {
      disposed = true;
      controller.abort();
      window.clearTimeout(limit);
      document.removeEventListener('visibilitychange', hide);
    };
  }, [active, enabled, attempt, student.attemptedAt]);

  return (
    <div className="pending-row">
      <ListChecks aria-hidden="true" />
      <div className="idp-content">
        <h3>Nhật ký xác thực</h3>
        <p>Yêu cầu phiên ADMIN tại Student Portal.</p>
        {active && <button className="button" type="button" disabled={view.status === 'loading'}
          onClick={() => { setEnabled(true); setAttempt((value) => value + 1); }}>Đọc nhật ký</button>}
        {!active && <a className="button" href={STUDENT_ORIGIN + '/login'} target="_blank" rel="noopener noreferrer">Mở đăng nhập Student</a>}
        {active && <div aria-live="polite" aria-busy={view.status === 'loading'}>
          {view.status === 'restricted' && <p>Phiên hiện tại chưa có quyền đọc.</p>}
          {view.status === 'unavailable' && <p>Nguồn sự kiện chưa khả dụng.</p>}
          {view.status === 'loading' && <p>Đang đọc nhật ký…</p>}
          {view.status === 'available' && (view.events.length === 0 ? <p>Chưa có sự kiện phù hợp.</p> :
            <ol className="idp-event-list">{view.events.map(({ eventType, occurredAt, app, outcome }, index) =>
              <li key={`${occurredAt}-${index}`}><strong>{eventLabels[eventType]}</strong>
                <span>{app ?? 'Keycloak'} · {outcome === 'success' ? 'Thành công' : 'Thất bại'}</span>
                <time dateTime={occurredAt}>{localTime(occurredAt)}</time>
              </li>)}</ol>)}
        </div>}
      </div>
    </div>
  );
}

export function IdpObservation({ student }: { student: Observation }) {
  return (
    <section className="panel pending-panel" aria-labelledby="idp-title">
      <h2 id="idp-title">Quan sát IdP</h2>
      <Probe />
      <Audit student={student} />
    </section>
  );
}
