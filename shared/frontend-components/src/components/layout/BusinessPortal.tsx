import { useEffect, useState, type ReactNode } from 'react';
import { APP_IDENTITIES, type AppIdentityId } from '../../themes/appIdentities';
import { useBffSession } from '../../bff/useBffSession';
import type { BffUserSummary } from '../../bff/types';
import { BffHttpError, bffGet } from '../../bff/bffClient';
import { AppShell } from './AppShell';
import { PublicEntry } from './PublicEntry';
import { LocalLogoutAction } from '../auth/LocalLogoutAction';
import { SsoLogoutAction } from '../auth/SsoLogoutAction';
import { ConfirmationDialog } from '../feedback/ConfirmationDialog';
import '../../styles/business.css';

export const roleNames = { STUDENT: 'Sinh viên', TEACHER: 'Giảng viên', ADMIN: 'Quản trị viên' };
export interface BusinessView {
  user: BffUserSummary;
  tab: string;
  navigate: (id: string) => void;
  report: (status: number) => void;
}
type App = Exclude<AppIdentityId,'sso-visualizer'>;

export function BusinessPortal({appId, children}: {appId: App; children: (view: BusinessView) => ReactNode}) {
  const {state,session,login,localLogout,ssoLogout,isBusy,refreshSession,reportHttpStatus} = useBffSession();
  const [selected, select] = useState('');
  const [confirm, setConfirm] = useState(false);
  const user = session?.user;
  const navigate = (id: string) => {select(id); window.scrollTo(0,0);};
  if(state === 'loading' || state === 'unauthenticated')
    return <PublicEntry appId={appId} pending={state==='loading'} onLogin={()=>login()}/>;
  if(state !== 'authenticated' || !user) return <main className="biz panel">
    <h1>{state==='expired'?'Phiên đăng nhập đã kết thúc':state==='forbidden'?'Bạn chưa có quyền truy cập':'Dịch vụ tạm thời gián đoạn'}</h1>
    <button onClick={()=>state==='expired'?login():void refreshSession()}>{state==='expired'?'Đăng nhập':'Thử lại'}</button>
  </main>;
  const items=APP_IDENTITIES[appId].defaultNav.filter(i=>
    (appId!=='student-portal'||user.role==='STUDENT'||i.id==='account') &&
    (i.id!=='teacher'||user.role!=='STUDENT'));
  const tab=items.find(i=>i.id===selected)??items[0];
  const email={STUDENT:'sinhvien',TEACHER:'giangvien',ADMIN:'quantri'}[user.role]+'@example.edu';
  return <AppShell appId={appId} navItems={items} activeNavId={tab.id} onSelectNav={navigate}
    headerRight={<div className="hust-user-summary">
      <div className="hust-user-summary-meta"><strong>{user.displayName}</strong><small>{email}</small></div>
      <span className="biz-role">{roleNames[user.role]}</span>
      <div className="hust-auth-actions"><LocalLogoutAction loading={isBusy} onLocalLogout={()=>void localLogout()}/>
        <SsoLogoutAction loading={isBusy} onSsoLogout={()=>setConfirm(true)}/></div>
    </div>}>
    <div className="biz" key={user.username}>
      <h1>{tab.label}</h1>
      {children({user,tab:tab.id,navigate,report:reportHttpStatus})}
    </div>
    <ConfirmationDialog open={confirm} onCancel={()=>setConfirm(false)} onConfirm={()=>{setConfirm(false);void ssoLogout()}}
      title="Đăng xuất toàn hệ thống?" description="Thao tác này kết thúc phiên ở cả ba ứng dụng." confirmLabel="Đăng xuất toàn hệ thống" confirmVariant="danger" loading={isBusy}/>
  </AppShell>;
}

export function Records<T>({path,report,children}:{path:string;report:BusinessView['report'];children:(data:T)=>ReactNode}) {
  const [result,setResult]=useState<{path:string;data?:T;error?:string}>();
  const [attempt,retry]=useState(0);
  useEffect(()=>{
    let live=true;
    setResult(undefined);
    bffGet<T>(path).then(data=>{if(live)setResult({path,data})}).catch(err=>{
      if(!live)return;
      const status=err instanceof BffHttpError?err.status:0;
      if([401,502,503,504].includes(status))report(status);
      setResult({path,error:status===403?'Bạn chưa có quyền xem nội dung này.':'Không tải được dữ liệu.'});
    });
    return ()=>{live=false};
  },[path,report,attempt]);
  if(!result||result.path!==path)return <p role="status">Đang tải…</p>;
  if(result.error)return <p role="alert">{result.error} <button onClick={()=>retry(attempt+1)}>Thử lại</button></p>;
  return result.data==null?<p>Chưa có dữ liệu.</p>:<>{children(result.data)}</>;
}
