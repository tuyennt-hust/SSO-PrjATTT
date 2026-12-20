import { useState } from 'react';
import { Records, type BusinessView } from '@hust-sso/ui';

type Course={code:string;titleVi:string;credits:number;semester:string;classCode:string;
  syntheticInstructor:string;syntheticProgressPct:number;nextDeadlineLabel:string;lessons:string[]};
type Material={id:string;courseCode:string;title:string;kind:string;content:string};
type Task={id:string;courseCode:string;title:string;published:string;dueLabel:string;
  statusLabel:string;requirements:string;feedback:string;mark:string};
type Member={id:string;name:string;status:string;submission:string;progress:number;score:number};
type Teacher={classes:{course:Course;roster:Member[]}[];pendingSubmissions:number};
type Report=BusinessView['report'];
const date=(iso:string)=>iso.split('-').reverse().join('/');
const normalize=(s:string)=>s.toLocaleLowerCase('vi').trim();

function Materials({rows}:{rows:Material[]}) {
  const [query,search]=useState('');
  const [kind,change]=useState('');
  const filtered=rows.filter(m=>(!kind||kind===m.kind)&&normalize(m.title).includes(normalize(query)));
  return <div className="panel"><h2>Tài liệu học tập</h2><div className="tools">
    <input type="search" aria-label="Tên tài liệu" placeholder="Tìm theo tên tài liệu" value={query} onChange={e=>search(e.target.value)}/>
    <select aria-label="Loại tài liệu" value={kind} onChange={e=>change(e.target.value)}><option value="">Mọi loại tài liệu</option>
      {['Bài đọc','Bài thực hành'].map(k=><option key={k}>{k}</option>)}</select></div>
    {!filtered.length&&<p>Không có tài liệu phù hợp.</p>}
    {filtered.map(m=><details key={m.id}><summary>{m.courseCode} · {m.title} · {m.kind}</summary>
      <p>{m.content}</p>
      <a className="download" download={m.id+'.txt'} href={'data:text/plain;charset=utf-8,'+encodeURIComponent(m.title+'\n\n'+m.content)}>Tải tài liệu (.txt)</a>
    </details>)}</div>;
}

function Assignments({rows}:{rows:Task[]}) {
  const [state,change]=useState('');
  const filtered=rows.filter(t=>!state||state===t.statusLabel);
  return <div className="panel"><h2>Bài tập</h2>
    <label>Trạng thái <select value={state} onChange={e=>change(e.target.value)}><option value="">Tất cả</option>
      {['Chưa nộp','Đã nộp','Đã chấm','Quá hạn'].map(s=><option key={s}>{s}</option>)}</select></label>
    {!filtered.length&&<p>Chưa có bài tập.</p>}
    {filtered.map(t=><details key={t.id}><summary>{t.courseCode} · {t.title} <span className="tag">{t.statusLabel}</span></summary>
      <p>Giao ngày {date(t.published)} · Hạn {date(t.dueLabel)} lúc 23:59</p><p>{t.requirements}</p>
      {t.mark&&<p><b>Điểm {t.mark}</b> · {t.feedback}</p>}</details>)}</div>;
}

function Teaching({data}:{data:Teacher}) {
  const [index,select]=useState(0);
  if(!data.classes.length)return <p>Chưa được phân công lớp.</p>;
  const {course,roster}=data.classes[index];
  const submitted=roster.filter(m=>m.submission).length;
  return <>
    <label>Lớp phụ trách <select value={index} onChange={e=>select(Number(e.target.value))}>
      {data.classes.map(({course:c},i)=><option key={c.code} value={i}>{c.classCode} · {c.titleVi}</option>)}</select></label>
    <div className="grid"><div className="panel"><h2>{course.code} · {course.titleVi}</h2>
      <span>Tiến độ trung bình · {Math.round(roster.reduce((s,m)=>s+m.progress,0)/Math.max(1,roster.length))}%</span>
      <span>Đã nộp {submitted}/{roster.length} · {Math.round(100*submitted/Math.max(1,roster.length))}%</span></div>
      <div className="panel"><h2>Bài chờ chấm</h2><strong>{roster.filter(m=>m.status==='Chờ chấm').length} bài trong lớp</strong>
      <span>{data.pendingSubmissions} bài trên {data.classes.length} lớp</span></div></div>
    <div className="panel"><h2>Danh sách lớp · {course.lessons[0].split('|')[0]}</h2>
      {roster.map(m=><details key={course.code+m.id}><summary>{m.id} · {m.name} · {m.progress}% · {m.status}</summary>
        <progress max="100" value={m.progress} aria-label={m.name}/><p>{m.submission||'Chưa có bài nộp.'}</p>
        {m.score>0&&<b>Điểm {m.score}/10</b>}</details>)}</div>
  </>;
}

function Content({code,report,tab}:{code:string;report:Report;tab:string}) {
  return <>{tab!=='assignments'&&<Records<Material[]> path="/api/materials" report={report}>
    {rows=><Materials rows={rows.filter(m=>!code||m.courseCode===code)}/>}</Records>}
    {tab!=='materials'&&<Records<Task[]> path="/api/assignments" report={report}>
    {rows=><Assignments rows={rows.filter(t=>!code||t.courseCode===code)}/>}</Records>}</>;
}

function Courses({rows,tab,report}:{rows:Course[];tab:string;report:Report}) {
  const [code,select]=useState('');
  const chosen=rows.find(c=>c.code===code);
  if(!rows.length)return <p>Chưa có học phần.</p>;
  if(tab!=='courses')return <>
    <div className="tools"><select aria-label="Học phần" value={code} onChange={e=>select(e.target.value)}>
      <option value="">Tất cả học phần</option>{rows.map(c=><option key={c.code} value={c.code}>{c.code} · {c.titleVi}</option>)}</select></div>
    <Content code={code} tab={tab} report={report}/></>;
  if(chosen)return <>
    <div className="tools"><button onClick={()=>{select('');requestAnimationFrame(()=>document.getElementById(chosen.code)?.focus())}}>← Danh sách học phần</button></div>
    <div className="panel"><span className="tag">{chosen.code} · Lớp {chosen.classCode}</span>
      <h2 id="course-title" tabIndex={-1}>{chosen.titleVi}</h2><p>{chosen.syntheticInstructor} · Học kỳ {chosen.semester} · {chosen.credits} tín chỉ</p>
      <p>Nội dung chính: {chosen.lessons.map(x=>x.split('|')[0]).join(', ')}.</p>
      <h3>Thông báo lớp</h3><p>Hoàn thành báo cáo về {chosen.lessons[0].split('|')[0]} trước ngày {date(chosen.nextDeadlineLabel)}. Xem yêu cầu ở mục bài tập.</p>
    </div>
    <div className="panel"><h2>Nội dung theo tuần</h2>{chosen.lessons.map((lesson,i)=>{
      const [title,body]=lesson.split('|');return <details key={title}><summary>Tuần {i+1} · {title}</summary><p>{body}</p></details>
    })}</div><Content code={chosen.code} tab={tab} report={report}/></>;
  return <div className="grid">{rows.map(c=><article key={c.code} className="panel">
    <span className="tag">{c.code} · Lớp {c.classCode}</span><h2>{c.titleVi}</h2>
    <span>{c.syntheticInstructor}</span><small>Học kỳ {c.semester} · {c.credits} tín chỉ</small>
    <label>Tiến độ {c.syntheticProgressPct}%<progress max="100" value={c.syntheticProgressPct}/></label>
    <p>Hạn báo cáo · {date(c.nextDeadlineLabel)}</p>
    <button id={c.code} className="primary" onClick={()=>{select(c.code);window.scrollTo(0,0);requestAnimationFrame(()=>document.getElementById('course-title')?.focus())}}>Mở học phần {c.code}</button>
  </article>)}</div>;
}
export function Workspace({tab,report,user}:BusinessView) {
  if(tab==='teacher'&&user.role!=='STUDENT')return <Records<Teacher> path="/api/teacher" report={report}>{data=><Teaching data={data}/>}</Records>;
  return <Records<Course[]> path="/api/courses" report={report}>{rows=><Courses key={tab} rows={rows} tab={tab} report={report}/>}</Records>;
}
