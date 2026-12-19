import { ArrowDown, ArrowDownUp, Database, Globe2, KeyRound, Monitor, Server } from 'lucide-react';
import { APPS } from './observations';

export function Architecture() {
  return (
    <section id="architecture" className="architecture" aria-labelledby="architecture-title">
      <div className="diagram-heading">
        <h2 id="architecture-title">Kiến trúc hệ thống</h2>
        <span className="diagram-tag">Sơ đồ mô phỏng</span>
      </div>
      <figure className="network">
        <div className="network-zone browser-zone">
          <span className="zone-label">Thiết bị người dùng</span>
          <div className="diagram-node"><Monitor aria-hidden="true" /><strong>Trình duyệt</strong></div>
        </div>
        <div className="diagram-link"><ArrowDownUp aria-hidden="true" /> HTTPS</div>
        <div className="diagram-node gateway-node">
          <Globe2 aria-hidden="true" /><strong>Nginx gateway</strong><span>· Visualizer tĩnh</span>
        </div>
        <div className="diagram-link"><ArrowDown aria-hidden="true" /> Theo hostname</div>
        <div className="network-zone edge-zone">
          <span className="zone-label">Mạng Docker edge</span>
          <div className="diagram-rps" aria-label="Ba RP và kho phiên riêng">
              {APPS.map(({ id, name }) => (
                <div className="diagram-node" key={id}><Server aria-hidden="true" /><strong>{name}</strong></div>
              ))}
          </div>
        </div>
        <div className="diagram-link"><ArrowDownUp aria-hidden="true" /> Qua gateway · OIDC, audit và Back-Channel Logout</div>
        <div className="network-zone idp-zone">
          <span className="zone-label">Mạng nội bộ identity-gateway</span>
          <div className="diagram-node"><KeyRound aria-hidden="true" /><strong>Keycloak</strong></div>
        </div>
        <div className="diagram-link"><ArrowDown aria-hidden="true" /> JDBC nội bộ</div>
        <div className="network-zone database-zone">
          <span className="zone-label">Mạng nội bộ identity-data</span>
          <div className="diagram-node"><Database aria-hidden="true" /><strong>PostgreSQL</strong></div>
        </div>
        <figcaption>Trình duyệt đọc trạng thái từng RP qua HTTPS. Token OIDC nằm tại BFF, trong ba kho phiên riêng.</figcaption>
      </figure>
    </section>
  );
}
