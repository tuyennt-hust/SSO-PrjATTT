import { useState } from 'react';
import { Records, roleNames, type BusinessView } from '@hust-sso/ui';

type Profile = { fullName:string; studentId:string; birth:string; className:string; cohort:string;
  faculty:string; program:string; education:string; email:string; status:string; semester:string;
  cpa:number; earnedCredits:number; totalCredits:number };
type Grade = { semester:string; titleVi:string; code:string; credits:number; midtermSynthetic:number;
  finalSynthetic?:number; score?:number; letterSynthetic:string; points?:number };
type Slot = { dayIndex:number; day:string; courseCode:string; classCode:string; courseTitle:string;
  timeRange:string; roomSynthetic:string; type:string; lecturer:string; credits:number };

function dateAt(date:Date, days:number) {
  const d=new Date(date);
  d.setDate(d.getDate()+days);
  return d;
}
const dateLabel=(date:Date)=>date.toLocaleDateString('vi-VN');
const now=()=>new Date(new Date().toLocaleString('en-US',{timeZone:'Asia/Ho_Chi_Minh'}));
const inTerm=(date:Date)=>date>=new Date(2026,8,7)&&date<new Date(2027,0,10)&&dateLabel(date)!==dateLabel(new Date(2027,0,1));
const weekdays=['Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy','Chủ nhật'];

function Calendar({slots}:{slots:Slot[]}) {
  const [offset,setOffset]=useState(0);
  const [selected,pick]=useState<Slot>();
  const today=now();
  const start=dateAt(today,offset*7-(today.getDay()+6)%7);
  const move=(n:number)=>{setOffset(n);pick(undefined)};
  return <>
    <div className="tools">
      <button onClick={()=>move(offset-1)}>← Tuần trước</button>
      <button onClick={()=>move(0)}>Tuần này</button>
      <button onClick={()=>move(offset+1)}>Tuần sau →</button>
      <strong aria-live="polite">{dateLabel(start)} – {dateLabel(dateAt(start,6))}</strong>
    </div>
    <p>Học kỳ 2026.1 · 07/09/2026 – 09/01/2027</p>
    <div className="week">{weekdays.map((day,i)=>{
      const date=dateAt(start,i);
      const list=slots.filter(s=>s.dayIndex===i&&inTerm(date));
      const current=dateLabel(date)===dateLabel(today);
      return <div key={day} className={'day'+(current?' today':'')}>
        <strong>{day}</strong><br/>{dateLabel(date)} {current&&'· Hôm nay'}
        {list.length===0&&<p>Không có lớp</p>}
        {list.map(s=><button className={s.type==='Thực hành'?'practice':''} key={s.classCode+s.type}
          onClick={()=>pick(s)}><b>{s.timeRange}</b><br/>{s.courseCode} · {s.courseTitle}<br/>{s.type}<br/>{s.roomSynthetic}</button>)}
      </div>
    })}</div>
    {selected&&<div className="panel" aria-live="polite"><h2>{selected.courseTitle}</h2>
      <p>{selected.courseCode} · Lớp {selected.classCode} · {selected.type} · {selected.credits} tín chỉ</p>
      <p>{selected.day}, {selected.timeRange} · Phòng {selected.roomSynthetic} · {selected.lecturer}</p>
      <button onClick={()=>pick(undefined)}>Đóng chi tiết</button></div>}
  </>;
}

function average(rows:Grade[]) {
  const sum=rows.reduce((n,r)=>n+r.credits,0);
  return sum?(rows.reduce((n,r)=>n+r.credits*(r.points??0),0)/sum).toFixed(2):'—';
}
function Results({rows}:{rows:Grade[]}) {
  const terms=[...new Set(rows.map(r=>r.semester))].sort();
  const complete=rows.filter(r=>r.points!=null);
  const history=terms.filter(t=>complete.some(r=>r.semester===t));
  const [term,choose]=useState(history.at(-1)??terms[0]);
  const cumulative=complete.filter(r=>r.semester<=term);
  const semester=rows.filter(r=>r.semester===term);
  return <>
    <div className="tools"><label>Học kỳ <select value={term} onChange={e=>choose(e.target.value)}>
      {terms.map(t=><option key={t}>{t}</option>)}</select></label></div>
    <div className="metrics"><div>GPA học kỳ<strong>{average(semester.filter(r=>r.points!=null))}</strong></div>
      <div>CPA đến kỳ này<strong>{average(cumulative)}</strong></div>
      <div>Tín chỉ tích lũy<strong>{cumulative.reduce((n,r)=>n+(r.points?r.credits:0),0)}</strong></div></div>
    <div className="panel scroll" role="region" aria-label="Bảng điểm học kỳ" tabIndex={0}><table><thead><tr>{['Mã HP','Học phần','TC','Quá trình','Thi','Tổng','Điểm chữ','Hệ 4'].map(h=><th key={h}>{h}</th>)}</tr></thead>
      <tbody>{semester.map(r=><tr key={r.code}><td>{r.code}</td><td>{r.titleVi}</td><td>{r.credits}</td>
        <td>{r.midtermSynthetic}</td><td>{r.finalSynthetic??'—'}</td><td>{r.score??'—'}</td><td>{r.letterSynthetic}</td><td>{r.points??'—'}</td></tr>)}</tbody></table>
    </div>
    <div className="panel"><h2>Diễn biến GPA</h2>
      {history.map(t=>{const gpa=average(complete.filter(r=>r.semester===t));return <div key={t} className="row">
        <b>{t}</b><progress style={{width:'60%'}} aria-label={t} max="4" value={Number(gpa)}/><strong>{gpa}</strong></div>})}
      <details><summary>Cách tính điểm</summary>
        <p>Điểm tổng = 40% quá trình + 60% thi, làm tròn đến một chữ số thập phân. GPA và CPA là trung bình hệ 4 có trọng số tín chỉ của các môn đã tổng kết trong kỳ và từ đầu khóa. Môn F không tích lũy tín chỉ.</p>
        <p>Ngưỡng điểm tổng → điểm chữ (hệ 4): 9,5 → A+ (4), 8,5 → A (4), 8 → B+ (3,5), 7 → B (3), 6,5 → C+ (2,5), 5,5 → C (2), 5 → D+ (1,5), 4 → D (1), dưới 4 → F (0).</p>
      </details></div>
  </>;
}

function ProfileView({p}:{p:Profile}) {
  const fields={'Họ và tên':p.fullName,'Mã sinh viên':p.studentId,'Ngày sinh':p.birth,'Khóa':p.cohort,'Lớp':p.className,
    'Chương trình':p.program,'Đơn vị đào tạo':p.faculty,'Hệ đào tạo':p.education,'Trạng thái':p.status,'Email':p.email};
  return <dl className="panel">{Object.entries(fields).map(([label,value])=><div className="row" key={label}>
    <dt>{label}</dt><dd style={{margin:0}}><b>{value}</b></dd></div>)}</dl>;
}

export function Workspace({user,tab,report,navigate}:BusinessView) {
  if(user.role!=='STUDENT')return <Records<{displayName:string}> path="/api/account" report={report}>
    {account=><div className="panel"><h2>{account.displayName}</h2>{roleNames[user.role]} · {user.role==='ADMIN'?'quantri':'giangvien'}@example.edu</div>}</Records>;
  if(tab==='grades')return <Records<Grade[]> path="/api/grades" report={report}>{rows=><Results rows={rows}/>}</Records>;
  if(tab==='schedule')return <Records<Slot[]> path="/api/schedule" report={report}>{slots=><Calendar slots={slots}/>}</Records>;
  return <Records<Profile> path="/api/profile" report={report}>{p=>tab==='account'?<ProfileView p={p}/>:<>
    <div className="row"><h2>{p.fullName} · {p.studentId}</h2><span>{p.className} · {p.cohort} · Học kỳ {p.semester}</span></div>
    <Records<Grade[]> path="/api/grades" report={report}>{rows=>{
      const done=rows.filter(r=>r.points!=null);
      const last=done.map(r=>r.semester).sort().at(-1);
      return <div className="metrics"><div>GPA {last}<strong>{average(done.filter(r=>r.semester===last))}</strong></div>
        <div>CPA<strong>{p.cpa.toFixed(2)}</strong></div><div>Tín chỉ<strong>{p.earnedCredits} / {p.totalCredits}</strong></div>
        <div>Tiến độ<strong>{Math.round(100*p.earnedCredits/p.totalCredits)}%</strong><progress aria-label="Tiến độ" value={p.earnedCredits} max={p.totalCredits}/></div></div>
    }}</Records>
    <Records<Slot[]> path="/api/schedule" report={report}>{slots=>{
      const today=now(), list=slots.filter(s=>s.dayIndex===(today.getDay()+6)%7&&inTerm(today));
      return <><div className="grid"><div className="panel"><h2>Hôm nay · {dateLabel(today)}</h2>
        {!list.length&&<p>Hôm nay không có lớp.</p>}{list.map(s=><p key={s.timeRange}>{s.timeRange} · {s.courseTitle} · {s.roomSynthetic}</p>)}
        <button onClick={()=>navigate('schedule')}>Xem lịch tuần</button></div>
        <div className="panel"><h2>Thông báo học vụ</h2><p>05–09/01/2027 · Đăng ký học phần học kỳ II</p><p>11–23/01/2027 · Thi cuối học kỳ I</p></div></div>
        <div className="panel"><h2>Học phần đang học</h2>{slots.filter(s=>s.type==='Lý thuyết').map(s=><div className="row" key={s.courseCode}>
        <b>{s.courseCode} · {s.courseTitle}</b><span>Lớp {s.classCode} · {s.lecturer} · {s.credits} TC</span></div>)}</div></>
    }}</Records></>}</Records>;
}
